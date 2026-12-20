// invoke-ai/chatStreamExecution.ts
// Dual-mode SSE stream executor for Skinsistant chatbot with live stage progress, token streaming & anti-abuse rollback.

import { estimateCostUsd, type AiResponse } from '../_shared/aiProviders.ts'
import { callAiProviderStream } from '../_shared/aiStreamProviders.ts'
import { mergeGroundingSources } from '../_shared/geminiGrounding.ts'
import { getCorsHeaders } from '../_shared/cors.ts'
import { ControlTagStreamFilter } from './attachments.ts'
import { mapAiErrorToDto, rollbackDeduction } from './billing.ts'
import { finalizeOutputsAndBackgroundJobs } from './execution.ts'
import { assemblePromptAndMessages } from './promptBuilder.ts'
import type {
  AIErrorDTO,
  ChatStageEvent,
  FeatureRecord,
  FeatureSlug,
  IncomingMessage,
  ModelConfigRecord,
  PromptRecord,
  SanitizedInputContext,
} from './types.ts'
import { extractMessageText, scheduleBackground } from './validation.ts'

const MAX_ALLOWED_INPUT_CHARS = 60_000

async function releaseDeductionSafe(p: ChatbotStreamParams): Promise<'RELEASED' | 'PENDING'> {
  try {
    await rollbackDeduction(
      p.supabaseService,
      p.userId,
      p.deductedFeatureId,
      p.subscriptionId,
      p.deductMode,
      p.creditCost,
      p.operationRef
    )
    return 'RELEASED'
  } catch {
    return 'PENDING'
  }
}

export interface ChatbotStreamParams {
  req: Request
  supabaseService: any
  supabaseUser: any
  userId: string
  userMetadataName?: string
  feature: FeatureRecord
  featureSlug: FeatureSlug
  prompt: PromptRecord
  model: ModelConfigRecord
  apiKey: string
  trimmedMessages: IncomingMessage[]
  inputContext: SanitizedInputContext
  sessionId?: string
  messageCount: number
  isPro: boolean
  deductedFeatureId: string
  subscriptionId?: string
  deductMode: 'quota' | 'coin' | null
  creditCost: number
  operationRef: string
}

export function createChatbotSseResponse(params: ChatbotStreamParams): Response {
  const { req, supabaseService, userId, feature, prompt, model, trimmedMessages, operationRef } = params

  const encoder = new TextEncoder()
  const upstreamController = new AbortController()
  let clientAborted = false
  let streamClosed = false
  let hasEmittedDelta = false

  const abortFromClient = () => {
    clientAborted = true
    upstreamController.abort()
  }
  req.signal?.addEventListener('abort', abortFromClient)

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: string, payload: unknown) => {
        if (streamClosed || clientAborted) return
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`))
        } catch {
          streamClosed = true
        }
      }

      const emitStage = (stage: ChatStageEvent) => emit('stage', stage)

      const finishStream = () => {
        req.signal?.removeEventListener('abort', abortFromClient)
        if (!streamClosed) {
          streamClosed = true
          try {
            controller.close()
          } catch {
            // Stream already closed
          }
        }
      }

      try {
        const assembled = await assemblePromptAndMessages({ ...params, modelProvider: model.provider, signal: upstreamController.signal, onStage: emitStage })

        const estimatedInputChars =
          assembled.systemPrompt.length +
          assembled.finalMessages.reduce(
            (acc, m) => acc + (typeof m.content === 'string' ? m.content.length : 1000),
            0
          )

        if (estimatedInputChars > MAX_ALLOWED_INPUT_CHARS) {
          const creditStatus = await releaseDeductionSafe(params)
          const overflowDto: AIErrorDTO = {
            ok: false,
            success: false,
            error: {
              error_code: 'AI_INVALID_REQUEST',
              is_transient: false,
              retry_after_seconds: null,
              credit_status: creditStatus,
              message:
                'Input konteks atau riwayat chat terlalu panjang (melebihi batas aman 15.000 token). Silakan mulai sesi chat baru.',
              operation_id: operationRef,
            },
          }
          emit('error', overflowDto)
          finishStream()
          return
        }

        emitStage({ step: 'generating', status: 'running', label: 'Menyusun jawaban untukmu...' })

        const tagFilter = new ControlTagStreamFilter()
        const aiStartTime = Date.now()
        const safeInputSummary = extractMessageText(trimmedMessages.at(-1)?.content).slice(0, 200)

        let groundingEmitted = false
        const aiResult: AiResponse = await callAiProviderStream({
          provider: model.provider as 'google' | 'anthropic' | 'openai' | 'groq',
          modelName: model.model_name,
          apiKey: params.apiKey,
          systemPrompt: assembled.systemPrompt,
          messages: assembled.finalMessages as any[],
          enableGoogleSearch: assembled.useNativeGoogleSearch,
          parameters: model.parameters ?? {},
          signal: upstreamController.signal,
          onGrounding: ({ queries, sources }) => {
            groundingEmitted = true
            emitStage({
              step: 'web_search',
              status: 'done',
              label: sources.length > 0 ? `Menemukan ${sources.length} referensi web terverifikasi` : 'Pencarian referensi web selesai',
              detail: queries[0] || assembled.searchQueryHint || undefined,
            })
          },
          onDelta: (chunk) => {
            const visible = tagFilter.push(chunk)
            if (visible) {
              hasEmittedDelta = true
              emit('delta', { text: visible })
            }
          },
        })

        const remainingTail = tagFilter.flush()
        if (remainingTail) {
          hasEmittedDelta = true
          emit('delta', { text: remainingTail })
        }

        if (assembled.useNativeGoogleSearch && !groundingEmitted) {
          emitStage({
            step: 'web_search',
            status: 'done',
            label: 'Referensi internal & web selesai diperiksa',
            detail: assembled.searchQueryHint || undefined,
          })
        }

        emitStage({ step: 'generating', status: 'done', label: 'Jawaban selesai disusun' })
        const mergedSources = mergeGroundingSources(assembled.searchSources, aiResult.groundingSources ?? [], 6)

        const latencyMs = Date.now() - aiStartTime
        const actualModelUsed = aiResult.modelUsed || model.model_name
        const { data: insertedMainLog } = await supabaseService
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

        const attachmentRes = await finalizeOutputsAndBackgroundJobs({
          ...params,
          aiContent: aiResult.content,
          mainLogId: insertedMainLog?.id,
          assembled,
        })

        emit('done', {
          success: true,
          content: attachmentRes.cleanFinalContent,
          action: attachmentRes.detectedActions[0] || null,
          actions: attachmentRes.detectedActions,
          metadata: { schema_version: 1, attachments: attachmentRes.detectedAttachments },
          sources: mergedSources,
          deduct_mode: params.deductMode,
          log_id: insertedMainLog?.id ?? null,
          tokens_used: aiResult.tokensUsed,
          model_used: actualModelUsed,
        })
      } catch (err: any) {
        if (clientAborted || upstreamController.signal.aborted) {
          // Anti-abuse policy: only rollback user-cancelled requests if no visible answer token was emitted yet
          if (!hasEmittedDelta) {
            scheduleBackground(
              rollbackDeduction(
                supabaseService,
                userId,
                params.deductedFeatureId,
                params.subscriptionId,
                params.deductMode,
                params.creditCost,
                operationRef
              ).catch(() => {})
            )
          }
          finishStream()
          return
        }

        const aiErr = err instanceof Error ? err : new Error(String(err))
        const creditStatus = await releaseDeductionSafe(params)

        const mapped = mapAiErrorToDto(aiErr, creditStatus, operationRef)
        const providerDetails = (aiErr as any)?.details
        scheduleBackground(
          supabaseService.from('ai_request_logs').insert({
            user_id: userId,
            feature_id: feature.id,
            prompt_version_id: prompt.id,
            model_config_id: model.id,
            provider_id: model.provider,
            input_summary: extractMessageText(trimmedMessages.at(-1)?.content).slice(0, 200),
            output_summary: `[${providerDetails?.httpStatus || 500} ${mapped.errorCode}] ${String(providerDetails?.providerCode || aiErr.message).slice(0, 150)}`,
            raw_output: {
              error_code: mapped.errorCode,
              credit_status: creditStatus,
              provider_details: providerDetails || { message: aiErr.message },
            },
            status: 'error',
          })
        )
        emit('error', mapped.dto)
      } finally {
        finishStream()
      }
    },
    cancel() {
      abortFromClient()
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
