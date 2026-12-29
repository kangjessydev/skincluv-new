// _shared/geminiProvider.ts
// Google Gemini adapter with cost-safe fallback chain, jittered backoff, and header auth.

import { buildGeminiThinkingConfig, getGeminiFallbackChain } from './aiPricing.ts'
import { AiProviderError, type AiRequestOptions, type AiResponse } from './aiTypes.ts'

const MIN_ATTEMPT_TIME_MS = 500
const BASE_DELAY_MS = 300
const MAX_DELAY_MS = 2000

/**
 * Normalizes message parts for Gemini REST Protobuf schema.
 * Strips non-schema `type` keys that trigger HTTP 400 INVALID_ARGUMENT.
 */
export function toGeminiPart(part: unknown): Record<string, unknown> {
  if (typeof part === 'string') return { text: part }
  if (part && typeof part === 'object') {
    const rec = part as Record<string, unknown>
    if ('inlineData' in rec && rec.inlineData) return { inlineData: rec.inlineData }
    if (typeof rec.text === 'string') return { text: rec.text }
    const { type: _omit, ...rest } = rec
    return rest
  }
  return { text: String(part ?? '') }
}

/**
 * Builds Gemini REST `generationConfig` while omitting deprecated sampling
 * parameters (`temperature`, `topP`, `topK`) on Gemini 3.5+ and Gemini 4 models.
 */
export function buildGeminiGenerationConfig(
  modelName: string,
  parameters?: Record<string, unknown>
): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: parameters?.max_tokens ?? 2500,
  }

  const normalizedModel = modelName.trim().toLowerCase()
  const supportsSamplingParams =
    normalizedModel.startsWith('gemini-2.') || normalizedModel.startsWith('gemini-1.')
  if (supportsSamplingParams) {
    generationConfig.temperature = parameters?.temperature ?? 0.2
  }

  const responseMimeType = parameters?.response_mime_type || parameters?.responseMimeType
  if (responseMimeType) {
    generationConfig.responseMimeType = String(responseMimeType)
  }

  const responseSchema = parameters?.response_schema || parameters?.responseSchema
  if (responseSchema) {
    generationConfig.responseSchema = responseSchema
  }

  const thinkingConfig = buildGeminiThinkingConfig(
    modelName,
    parameters?.thinking_budget,
    parameters?.thinking_level
  )
  if (thinkingConfig) {
    generationConfig.thinkingConfig = thinkingConfig
  }

  return generationConfig
}

export async function callGemini(opts: AiRequestOptions): Promise<AiResponse> {
  const { apiKey, systemPrompt, messages, parameters } = opts

  const candidateModels = getGeminiFallbackChain(opts.modelName, parameters)

  const contents = messages.map((m) => {
    let parts: unknown[] = []
    if (Array.isArray(m.content)) {
      parts = m.content.map(toGeminiPart)
    } else if (typeof m.content === 'object' && m.content !== null) {
      parts = [toGeminiPart(m.content)]
    } else {
      parts = [{ text: String(m.content ?? '') }]
    }
    return { role: m.role === 'assistant' ? 'model' : 'user', parts }
  })

  const hasImage = messages.some((m) =>
    Array.isArray(m.content) && m.content.some((part: unknown) => Boolean(part && typeof part === 'object' && 'inlineData' in part))
  )
  const isHeavyOutput = (parameters?.max_tokens ?? 2500) > 1000
  const SLA_DEADLINE_MS = (hasImage || isHeavyOutput) ? 35_000 : 18_000
  const startTime = performance.now()

  let lastStatus = 0
  let lastErr = ''
  let lastProviderCode = ''
  let lastModelTried = opts.modelName
  let totalAttempts = 0

  for (const currentModel of candidateModels) {
    lastModelTried = currentModel

    const generationConfig = buildGeminiGenerationConfig(currentModel, parameters)

    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig,
    }

    for (let modelAttempt = 0; modelAttempt < 2; modelAttempt++) {
      const remainingTime = SLA_DEADLINE_MS - (performance.now() - startTime)
      if (remainingTime < MIN_ATTEMPT_TIME_MS) {
        console.warn(`[callGemini] Execution budget exhausted (${Math.round(performance.now() - startTime)}ms), stopping retries.`)
        break
      }

      if (totalAttempts > 0) {
        const rawDelay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, totalAttempts - 1))
        const jitterDelay = Math.floor(Math.random() * rawDelay)
        if (jitterDelay + MIN_ATTEMPT_TIME_MS > remainingTime) {
          console.warn(`[callGemini] Insufficient SLA budget for backoff (${jitterDelay}ms), stopping.`)
          break
        }
        await new Promise((r) => setTimeout(r, jitterDelay))
      }

      totalAttempts++

      const attemptRemaining = SLA_DEADLINE_MS - (performance.now() - startTime)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), Math.max(1000, attemptRemaining))

      try {
        // Send Gemini API key via request header instead of URL query string
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(currentModel)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify(body),
            signal: controller.signal,
          }
        )
        clearTimeout(timeoutId)

        if (!res.ok) {
          lastStatus = res.status
          lastErr = await res.text()
          try {
            const parsedErr = JSON.parse(lastErr)
            lastProviderCode = parsedErr?.error?.status || ''
          } catch {
            // keep raw text fallback
          }

          console.warn(`[callGemini] Model ${currentModel} attempt ${modelAttempt + 1} returned ${res.status}: ${lastErr.slice(0, 150)}`)

          if (res.status === 429 && (lastErr.includes('RESOURCE_EXHAUSTED') || lastErr.includes('PerDay') || lastErr.includes('quota'))) {
            console.warn(`[callGemini] Daily quota exceeded for ${currentModel}, switching model.`)
            break
          }

          if (res.status === 503 || res.status === 429) {
            continue
          }

          throw new AiProviderError(`Gemini error ${res.status}`, {
            provider: 'google',
            httpStatus: res.status,
            providerCode: lastProviderCode || 'CLIENT_ERROR',
            providerMessage: lastErr,
            rawBody: lastErr,
            isTransient: false,
            modelUsed: currentModel,
          })
        }

        const rawText = await res.text()
        let data: {
          candidates?: Array<{ content?: { parts?: Array<{ text?: unknown; thought?: unknown }> } }>
          usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; totalTokenCount?: number }
        }
        try {
          data = JSON.parse(rawText)
        } catch {
          throw new AiProviderError('Gemini returned invalid JSON response', {
            provider: 'google',
            httpStatus: 502,
            providerCode: 'INVALID_JSON',
            providerMessage: rawText.slice(0, 300),
            rawBody: rawText.slice(0, 300),
            isTransient: true,
            modelUsed: currentModel,
          })
        }

        const parts = data.candidates?.[0]?.content?.parts ?? []
        const content = parts
          .filter((p) => typeof p?.text === 'string' && p?.thought !== true)
          .map((p) => String(p.text))
          .join('')

        if (!content) {
          throw new AiProviderError('Gemini returned empty content', {
            provider: 'google',
            httpStatus: 502,
            providerCode: 'EMPTY_CONTENT',
            rawBody: data,
            isTransient: true,
            modelUsed: currentModel,
          })
        }

        const inputTokens = data.usageMetadata?.promptTokenCount ?? 0
        const candidatesTokens = data.usageMetadata?.candidatesTokenCount ?? 0
        const thoughtsTokens = data.usageMetadata?.thoughtsTokenCount ?? 0
        const outputTokens = candidatesTokens + thoughtsTokens
        const tokensUsed = data.usageMetadata?.totalTokenCount ?? (inputTokens + outputTokens)
        console.log(`[callGemini] [TELEMETRY] model=${currentModel} (fallback=${currentModel !== opts.modelName}) inTokens=${inputTokens} outTokens=${outputTokens} (candidates=${candidatesTokens} thoughts=${thoughtsTokens}) total=${tokensUsed}`)

        return { content, tokensUsed, inputTokens, outputTokens, thoughtsTokens, modelUsed: currentModel, rawResponse: data }
      } catch (err: unknown) {
        clearTimeout(timeoutId)
        if (err instanceof AiProviderError && !err.details.isTransient) {
          throw err
        }
        const errName = err instanceof Error ? err.name : ''
        if (errName === 'AbortError' || errName === 'TimeoutError') {
          lastStatus = 504
          lastProviderCode = 'DEADLINE_EXCEEDED'
          lastErr = `Model ${currentModel} timed out under SLA deadline.`
          console.warn(`[callGemini] ${lastErr}`)
        } else if (err instanceof AiProviderError) {
          lastStatus = err.details.httpStatus
          lastProviderCode = err.details.providerCode || 'TRANSIENT_ERROR'
          lastErr = err.details.providerMessage || err.message
        } else {
          lastStatus = lastStatus || 502
          lastProviderCode = lastProviderCode || 'NETWORK_ERROR'
          lastErr = err instanceof Error ? err.message : String(err)
          console.warn(`[callGemini] Network/runtime error on ${currentModel}: ${lastErr}`)
        }
      }
    }
  }

  const isQuotaExhausted = lastStatus === 429 || lastErr.includes('RESOURCE_EXHAUSTED') || lastErr.includes('quota')
  const finalStatus = lastStatus || 503
  throw new AiProviderError(
    isQuotaExhausted
      ? 'Gemini API quota exhausted'
      : finalStatus === 504
      ? 'Gemini API request timed out'
      : 'Gemini API temporarily unavailable',
    {
      provider: 'google',
      httpStatus: finalStatus,
      providerCode: lastProviderCode || (isQuotaExhausted ? 'RESOURCE_EXHAUSTED' : finalStatus === 504 ? 'DEADLINE_EXCEEDED' : 'UNAVAILABLE'),
      providerMessage: lastErr || 'Model overloaded. All retry and fallback attempts failed.',
      rawBody: lastErr,
      isTransient: !isQuotaExhausted,
      modelUsed: lastModelTried,
    }
  )
}
