// supabase/functions/invoke-ai/index.ts
// Thin HTTP orchestrator for Skincluv AI features (face_validation, face_analysis, ingredient_scan, chatbot).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { resolveSafeModelName } from '../_shared/aiPricing.ts'
import { checkDailyCircuitBreaker } from '../_shared/circuitBreaker.ts'
import { handleCors } from '../_shared/cors.ts'
import { mergeGroundingSources } from '../_shared/geminiGrounding.ts'
import {
  checkAndRecordRateLimit,
  deductUsage,
  resolveCreditCost,
  resolveVaultApiKey,
  rollbackDeduction,
} from './billing.ts'
import { createChatbotSseResponse } from './chatStreamExecution.ts'
import { finalizeOutputsAndBackgroundJobs, runAiWithTelemetryAndRollback } from './execution.ts'
import { ANALYSIS_VERSION, resolveExactFaceCacheHit } from './faceCache.ts'
import { resolveFormulaSemanticCacheHit } from './formulaCache.ts'
import { assemblePromptAndMessages } from './promptBuilder.ts'
import type { FeatureRecord, ModelConfigRecord, PromptRecord, SubscriptionRecord } from './types.ts'
import { extractMessageText, jsonError, jsonResponse, parseAndValidateRequest } from './validation.ts'

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse
  if (req.method !== 'POST') return jsonError(req, 'Method not allowed', 405)

  try {
    // 1. Auth Guard
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return jsonError(req, 'Unauthorized', 401)

    const supabaseService = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const supabaseUser = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser()
    if (authError || !user) return jsonError(req, 'Unauthorized', 401)

    // 2. Payload Validation ([SEC-E04])
    const parsedReq = await parseAndValidateRequest(req)
    if (!parsedReq.ok) return parsedReq.response
    const {
      feature_slug,
      messages,
      input_context,
      use_coins,
      session_id,
      message_count,
      operationRef,
      force_reanalysis,
      stream,
    } = parsedReq.data

    // 3. Load feature, subscription, active prompt, & active model
    const [featureRes, subscriptionRes] = await Promise.all([
      supabaseService.from('ai_features').select('id, slug, is_active, credit_cost').eq('slug', feature_slug).maybeSingle(),
      supabaseService
        .from('active_subscriptions')
        .select('id, tier_id, quota_reset_at, tier_slug, tier_name')
        .eq('user_id', user.id)
        .maybeSingle(),
    ])
    if (featureRes.error || !featureRes.data?.is_active) return jsonError(req, 'Feature not found or inactive', 404)

    const feature = featureRes.data as FeatureRecord
    const subscription = subscriptionRes.data as SubscriptionRecord | null
    const tierSlug = String(subscription?.tier_slug || (subscription as any)?.subscription_tiers?.slug || '').toLowerCase()
    const tierName = String(subscription?.tier_name || (subscription as any)?.subscription_tiers?.name || '').toLowerCase()
    const isPro = tierSlug === 'premium' || tierSlug === 'pro' || tierName === 'premium' || tierName === 'pro'
    const historyLimit = isPro && feature_slug === 'chatbot' ? 20 : (feature_slug === 'chatbot' ? 14 : 6)
    const trimmedMessages = messages.slice(-historyLimit)

    const [promptRes, modelRes] = await Promise.all([
      supabaseService
        .from('prompt_versions')
        .select('id, system_prompt, user_prompt')
        .eq('feature_id', feature.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseService
        .from('model_configs')
        .select('id, provider, model_name, api_key_secret, parameters')
        .eq('feature_id', feature.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])
    if (promptRes.error || !promptRes.data) return jsonError(req, 'No active prompt configured for this feature', 503)
    if (modelRes.error || !modelRes.data) return jsonError(req, 'No active model configured for this feature', 503)

    const prompt = promptRes.data as PromptRecord
    const rawModel = modelRes.data as ModelConfigRecord
    const model: ModelConfigRecord = {
      ...rawModel,
      model_name: resolveSafeModelName(rawModel.model_name),
    }

    // 4. Atomic Rate Limit, Daily Spend Circuit Breaker & RFC 011 Exact Image Cache
    const withinLimit = await checkAndRecordRateLimit(supabaseService, user.id, feature_slug)
    if (!withinLimit) return jsonError(req, 'Rate limit exceeded. Please wait before trying again.', 429)

    const breaker = await checkDailyCircuitBreaker(supabaseService)
    if (!breaker.allowed) {
      console.warn(`[invoke-ai] Circuit breaker tripped: ${breaker.reason} (spent=$${breaker.spentUsdToday.toFixed(4)}, count=${breaker.requestCountToday})`)
      return jsonError(
        req,
        'Batas kuota harian AI global sedang tercapai. Silakan coba kembali besok atau gunakan pemeriksaan aturan instan.',
        503
      )
    }

    let imageContentHash: string | null = null
    if (feature_slug === 'face_analysis') {
      const cacheRes = await resolveExactFaceCacheHit({
        req,
        supabaseService,
        userId: user.id,
        feature,
        prompt,
        model,
        imageBase64: input_context.image_base64,
        forceReanalysis: force_reanalysis,
        operationRef,
      })
      imageContentHash = cacheRes.imageContentHash
      if (cacheRes.cachedResponse) return cacheRes.cachedResponse
    }
    if (feature_slug === 'ingredient_scan') {
      const formulaCacheRes = await resolveFormulaSemanticCacheHit({
        req, supabaseService, userId: user.id, feature, prompt, model,
        inputContext: input_context, forceReanalysis: force_reanalysis, operationRef,
      })
      if (formulaCacheRes.cachedResponse) return formulaCacheRes.cachedResponse
    }

    // 5. Usage Deduction & Vault Secret Lookup
    const creditCost = resolveCreditCost(feature_slug, feature.credit_cost)
    const deductRes = await deductUsage(supabaseService, req, {
      userId: user.id,
      featureId: feature.id,
      featureSlug: feature_slug,
      creditCost,
      subscriptionId: subscription?.id,
      useCoins: use_coins,
      operationRef,
    })
    if (!deductRes.ok) return deductRes.response
    const { deductMode, deductedFeatureId } = deductRes

    const apiKey = await resolveVaultApiKey(supabaseService, model.api_key_secret)
    if (!apiKey) {
      await rollbackDeduction(supabaseService, user.id, deductedFeatureId, subscription?.id, deductMode, creditCost, operationRef).catch(() => {})
      return jsonError(req, 'AI provider API key not configured.', 503)
    }

    if (feature_slug === 'chatbot' && stream) {
      return createChatbotSseResponse({
        req,
        supabaseService,
        supabaseUser,
        userId: user.id,
        userMetadataName: user.user_metadata?.full_name,
        feature,
        featureSlug: feature_slug,
        prompt,
        model,
        apiKey,
        trimmedMessages,
        inputContext: input_context,
        sessionId: session_id,
        messageCount: message_count,
        isPro,
        deductedFeatureId,
        subscriptionId: subscription?.id,
        deductMode,
        creditCost,
        operationRef,
      })
    }

    // 6. Assemble Context, Call AI Provider, & Finalize Post-Processing
    const assembled = await assemblePromptAndMessages({
      supabaseService,
      supabaseUser,
      userId: user.id,
      userMetadataName: user.user_metadata?.full_name,
      featureSlug: feature_slug,
      prompt,
      modelProvider: model.provider,
      apiKey,
      trimmedMessages,
      inputContext: input_context,
      sessionId: session_id,
      isPro,
    })

    const safeInputSummary = extractMessageText(messages.at(-1)?.content).slice(0, 200)
    const aiRun = await runAiWithTelemetryAndRollback({
      req,
      supabaseService,
      userId: user.id,
      feature,
      featureSlug: feature_slug,
      prompt,
      model,
      apiKey,
      assembled,
      safeInputSummary,
      deductedFeatureId,
      subscriptionId: subscription?.id,
      deductMode,
      creditCost,
      operationRef,
    })
    if (!aiRun.ok) return aiRun.response

    const attachmentRes = await finalizeOutputsAndBackgroundJobs({
      supabaseService,
      supabaseUser,
      userId: user.id,
      feature,
      featureSlug: feature_slug,
      prompt,
      model,
      apiKey,
      trimmedMessages,
      sessionId: session_id,
      messageCount: message_count,
      operationRef,
      aiContent: aiRun.aiResult.content,
      mainLogId: aiRun.mainLogId,
      assembled,
    })

    let creditRefunded = false
    if (attachmentRes.visualRejected && deductMode) {
      try {
        await rollbackDeduction(
          supabaseService,
          user.id,
          deductedFeatureId,
          subscription?.id,
          deductMode,
          creditCost,
          operationRef
        )
        creditRefunded = true
      } catch (refundErr) {
        console.error('[invoke-ai] Visual rejection rollback warning:', refundErr)
      }
    }

    return jsonResponse(
      req,
      {
        success: true,
        content: attachmentRes.cleanFinalContent,
        action: attachmentRes.detectedActions[0] || null,
        actions: attachmentRes.detectedActions,
        metadata: { schema_version: 1, attachments: attachmentRes.detectedAttachments },
        sources: mergeGroundingSources(assembled.searchSources, aiRun.aiResult.groundingSources ?? [], 6),
        deduct_mode: creditRefunded ? null : deductMode,
        credit_refunded: creditRefunded,
        log_id: aiRun.mainLogId ?? null,
        tokens_used: aiRun.aiResult.tokensUsed,
        image_content_hash: imageContentHash,
        analysis_version: ANALYSIS_VERSION,
      },
      200
    )
  } catch (err) {
    console.error('[invoke-ai] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan internal saat memproses permintaan AI.', 500)
  }
})
