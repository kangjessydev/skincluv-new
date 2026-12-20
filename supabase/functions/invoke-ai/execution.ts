// invoke-ai/execution.ts
// Circuit breaker, AI invocation with rollback & telemetry, and post-processing/background dispatch.

import { callAiProvider, estimateCostUsd, type AiResponse } from '../_shared/aiProviders.ts'
import { resolveChatbotAttachments } from './attachments.ts'
import { extractMemoryWithAi, generateSessionSummary } from './backgroundJobs.ts'
import { mapAiErrorToDto, rollbackDeduction } from './billing.ts'
import { postProcessFaceAnalysis } from './facePostProcess.ts'
import { enrichMissingIngredientsWithGemini } from './ingredientEnrichment.ts'
import { postProcessIngredientScan } from './ingredientPostProcess.ts'
import type { AssembledPromptContext } from './promptBuilder.ts'
import type { FeatureRecord, FeatureSlug, IncomingMessage, ModelConfigRecord, PromptRecord } from './types.ts'
import {
  extractMessageText,
  isRejectedVisualScan,
  jsonAiError,
  jsonError,
  scheduleBackground,
  tryParseAiJson,
} from './validation.ts'

const MAX_ALLOWED_INPUT_CHARS = 60_000
const MISSION_ACTION_MAP: Partial<Record<FeatureSlug, string>> = {
  face_analysis: 'face_scan',
  ingredient_scan: 'ingredient_scan',
  chatbot: 'chatbot',
}

export async function runAiWithTelemetryAndRollback(params: {
  req: Request
  supabaseService: any
  userId: string
  feature: FeatureRecord
  featureSlug: FeatureSlug
  prompt: PromptRecord
  model: ModelConfigRecord
  apiKey: string
  assembled: AssembledPromptContext
  safeInputSummary: string
  deductedFeatureId: string
  subscriptionId?: string
  deductMode: 'quota' | 'coin' | null
  creditCost: number
  operationRef: string
}): Promise<{ ok: true; aiResult: AiResponse; mainLogId?: string } | { ok: false; response: Response }> {
  const {
    req,
    supabaseService,
    userId,
    feature,
    featureSlug,
    prompt,
    model,
    apiKey,
    assembled,
    safeInputSummary,
    deductedFeatureId,
    subscriptionId,
    deductMode,
    creditCost,
    operationRef,
  } = params
  const estimatedInputChars =
    assembled.systemPrompt.length +
    assembled.finalMessages.reduce((acc, m) => acc + (typeof m.content === 'string' ? m.content.length : 1000), 0)
  if (estimatedInputChars > MAX_ALLOWED_INPUT_CHARS) {
    await rollbackDeduction(supabaseService, userId, deductedFeatureId, subscriptionId, deductMode, creditCost, operationRef).catch(() => {})
    return {
      ok: false,
      response: jsonError(
        req,
        'Input konteks atau riwayat chat terlalu panjang (melebihi batas aman 15.000 token). Silakan mulai sesi chat baru.',
        400
      ),
    }
  }

  const startTime = Date.now()
  const isJsonFeature = ['ingredient_scan', 'face_analysis', 'face_validation'].includes(featureSlug)
  const effectiveParameters = {
    ...(model.parameters ?? {}),
    ...(isJsonFeature && model.provider === 'google' ? { response_mime_type: 'application/json' } : {}),
  }

  let aiResult: AiResponse | undefined
  let aiError: Error | null = null
  try {
    aiResult = await callAiProvider({
      provider: model.provider as 'google' | 'anthropic' | 'openai' | 'groq',
      modelName: model.model_name, apiKey, systemPrompt: assembled.systemPrompt,
      messages: assembled.finalMessages as any[], enableGoogleSearch: assembled.useNativeGoogleSearch,
      parameters: effectiveParameters,
    })
  } catch (err) {
    aiError = err instanceof Error ? err : new Error(String(err))
  }
  const latencyMs = Date.now() - startTime

  if (aiError || !aiResult) {
    let creditStatus: 'RELEASED' | 'PENDING' = 'PENDING'
    try {
      await rollbackDeduction(supabaseService, userId, deductedFeatureId, subscriptionId, deductMode, creditCost, operationRef)
      creditStatus = 'RELEASED'
    } catch {
      creditStatus = 'PENDING'
    }

    const mapped = mapAiErrorToDto(aiError ?? new Error('AI call failed'), creditStatus, operationRef)
    const providerDetails = (aiError as any)?.details
    const { error: errLogErr } = await supabaseService.from('ai_request_logs').insert({
      user_id: userId,
      feature_id: feature.id,
      prompt_version_id: prompt.id,
      model_config_id: model.id,
      provider_id: model.provider,
      input_summary: safeInputSummary,
      output_summary: `[${providerDetails?.httpStatus || 500} ${mapped.errorCode}] ${String(providerDetails?.providerCode || aiError?.message || 'Service error').slice(0, 150)}`,
      raw_output: {
        error_code: mapped.errorCode,
        credit_status: creditStatus,
        provider_details: providerDetails || { message: aiError?.message },
      },
      latency_ms: latencyMs,
      status: 'error',
    })
    if (errLogErr) console.warn('[invoke-ai] Error telemetry insert warning:', errLogErr)
    return { ok: false, response: jsonAiError(req, mapped.dto, mapped.httpResponseStatus) }
  }

  const actualModelUsed = aiResult.modelUsed || model.model_name
  const { data: insertedMainLog, error: mainLogErr } = await supabaseService
    .from('ai_request_logs')
    .insert({
      user_id: userId,
      feature_id: feature.id,
      prompt_version_id: prompt.id,
      model_config_id: model.id,
      provider_id: model.provider,
      input_summary: safeInputSummary,
      output_summary: aiResult.content.slice(0, 300),
      raw_output: aiResult.rawResponse,
      tokens_used: aiResult.tokensUsed,
      input_tokens: aiResult.inputTokens,
      output_tokens: aiResult.outputTokens,
      latency_ms: latencyMs,
      cost_usd: estimateCostUsd(actualModelUsed, aiResult.inputTokens, aiResult.outputTokens, aiResult.tokensUsed),
      status: 'success',
    })
    .select('id')
    .maybeSingle()

  if (mainLogErr) console.warn('[invoke-ai] Success telemetry insert warning:', mainLogErr)
  return { ok: true, aiResult, mainLogId: insertedMainLog?.id }
}

export async function finalizeOutputsAndBackgroundJobs(params: {
  supabaseService: any
  supabaseUser: any
  userId: string
  feature: FeatureRecord
  featureSlug: FeatureSlug
  prompt: PromptRecord
  model: ModelConfigRecord
  apiKey: string
  trimmedMessages: IncomingMessage[]
  sessionId?: string
  messageCount: number
  operationRef: string
  aiContent: string
  mainLogId?: string
  assembled: AssembledPromptContext
}) {
  const {
    supabaseService,
    supabaseUser,
    userId,
    feature,
    featureSlug,
    prompt,
    model,
    apiKey,
    trimmedMessages,
    sessionId,
    messageCount,
    operationRef,
    aiContent,
    mainLogId,
    assembled,
  } = params
  const lastUserText = extractMessageText(trimmedMessages.filter((m) => m.role === 'user').at(-1)?.content)
  const visualRejected = isRejectedVisualScan(featureSlug, aiContent)
  const missionAction = MISSION_ACTION_MAP[featureSlug]
  if (missionAction && !visualRejected) {
    const msgText = lastUserText.trim()
    const eligible = featureSlug !== 'chatbot' || (msgText.length >= 12 && msgText.split(/\s+/).length >= 2)
    if (eligible) {
      scheduleBackground(
        Promise.resolve(
          supabaseService.rpc('record_mission_progress', {
            p_user_id: userId,
            p_action: missionAction,
            p_count: 1,
            p_reference_id: operationRef,
          })
        ).then(({ error: mErr }) => {
          if (mErr) console.error('[invoke-ai] Mission progress error:', mErr)
        })
      )
    }
  }

  let finalContent = aiContent
  if (featureSlug === 'face_analysis') {
    finalContent = await postProcessFaceAnalysis({
      supabaseService,
      rawContent: finalContent,
      memories: assembled.memories,
      hasMemoryConsent: assembled.hasMemoryConsent,
    })
  } else if (featureSlug === 'ingredient_scan') {
    const ingRes = await postProcessIngredientScan({
      supabaseService,
      rawContent: finalContent,
      verifiedInteractions: assembled.verifiedInteractions,
      interactionsLoaded: assembled.interactionsLoaded,
    })
    finalContent = ingRes.finalContent
    const parsedIng = ingRes.parsedScan ?? tryParseAiJson(finalContent)
    if (parsedIng && parsedIng.is_valid_skincare !== false && Array.isArray(parsedIng.ingredients_breakdown)) {
      const prodName = String(parsedIng.product_name || 'Produk Skincare')
      const breakdown = parsedIng.ingredients_breakdown
      const formulaHash =
        breakdown
          .map((i: any) => String(i.name || '').toLowerCase().trim())
          .filter(Boolean)
          .sort()
          .slice(0, 30)
          .join('|') || `${prodName.toLowerCase()}_${Date.now()}`

      scheduleBackground(
        supabaseService.rpc('ingest_ingredient_scan_knowledge', {
          p_product_name: prodName,
          p_brand: parsedIng.brand || null,
          p_formula_hash: formulaHash,
          p_ingredients: breakdown,
          p_safety_score: parsedIng.safety_score ?? 85,
        })
      )

      const candidates = breakdown.map((i: any) => String(i.name || '').trim()).filter(Boolean)
      scheduleBackground(
        enrichMissingIngredientsWithGemini(supabaseService, candidates, {
          parentLogId: mainLogId,
          userId,
          featureId: feature.id,
          promptVersionId: prompt.id,
          modelConfigId: model.id,
        }).catch((e) => console.warn('[invoke-ai] Enrichment warning:', e))
      )
    }
  }

  if (featureSlug === 'chatbot' && assembled.hasMemoryConsent && lastUserText.trim()) {
    scheduleBackground(
      extractMemoryWithAi(supabaseService, userId, lastUserText, finalContent, model, apiKey, {
        featureId: feature.id,
        promptVersionId: prompt.id,
        modelConfigId: model.id,
      }).catch((e) => console.warn('[invoke-ai] Memory warning:', e))
    )
    if (sessionId && messageCount >= 4) {
      scheduleBackground(
        generateSessionSummary(supabaseService, sessionId, userId, model, apiKey, {
          featureId: feature.id,
          promptVersionId: prompt.id,
          modelConfigId: model.id,
        }).catch((e) => console.warn('[invoke-ai] Summary warning:', e))
      )
    }
  }

  const attachmentResult =
    featureSlug === 'chatbot'
      ? await resolveChatbotAttachments({
          supabaseUser,
          supabaseService,
          finalContent,
          cachedChatbotScanContext: assembled.chatbotState?.cachedChatbotScanContext ?? null,
          historicalScanContext: assembled.chatbotState?.historicalScanContext ?? null,
          requestedDatePeriod: assembled.chatbotState?.requestedDatePeriod ?? null,
          verifiedInteractions: assembled.verifiedInteractions,
          userText: lastUserText,
          skinType: assembled.skinType,
        })
      : { cleanFinalContent: finalContent, detectedActions: [], detectedAttachments: [] }
  return { ...attachmentResult, visualRejected }
}
