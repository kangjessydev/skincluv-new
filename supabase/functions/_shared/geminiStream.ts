// _shared/geminiStream.ts
// Google Gemini SSE streaming adapter (:streamGenerateContent?alt=sse) & shared SSE block reader.

import { buildGeminiThinkingConfig, GEMINI_ACTIVE_FALLBACKS } from './aiPricing.ts'
import { extractGeminiGrounding, mergeGroundingSources, type GroundingSource } from './geminiGrounding.ts'
import { AiProviderError, type AiResponse, type AiStreamRequestOptions } from './aiTypes.ts'

const MIN_ATTEMPT_TIME_MS = 500
const BASE_DELAY_MS = 300
const MAX_DELAY_MS = 2000
const STREAM_SLA_DEADLINE_MS = 35_000

export async function* iterateSseDataLines(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal
): AsyncGenerator<{ event: string; data: string }> {
  const reader = body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: false })
  let buffer = ''

  const flushBlock = (block: string): { event: string; data: string } | null => {
    let eventName = 'message'
    const dataLines: string[] = []
    for (const rawLine of block.split('\n')) {
      const line = rawLine.trimEnd()
      if (!line || line.startsWith(':')) continue
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart())
      }
    }
    if (dataLines.length === 0) return null
    return { event: eventName, data: dataLines.join('\n') }
  }

  try {
    while (true) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError')
      }
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let sepIdx = buffer.indexOf('\n\n')
      while (sepIdx !== -1) {
        const block = buffer.slice(0, sepIdx)
        buffer = buffer.slice(sepIdx + 2)
        const parsed = flushBlock(block)
        if (parsed) yield parsed
        sepIdx = buffer.indexOf('\n\n')
      }
    }

    buffer += decoder.decode().replace(/\r\n/g, '\n')
    const tail = flushBlock(buffer)
    if (tail) yield tail
  } finally {
    try {
      await reader.cancel()
    } catch {
      // Stream already closed or locked
    }
  }
}

function toGeminiPart(part: unknown): Record<string, unknown> {
  if (typeof part === 'string') return { text: part }
  if (part && typeof part === 'object') {
    const rec = part as Record<string, unknown>
    if ('inlineData' in rec && rec.inlineData) return { inlineData: rec.inlineData }
    if (typeof rec.text === 'string') return { text: rec.text }
    return rec
  }
  return { text: String(part ?? '') }
}

function buildGeminiBody(opts: AiStreamRequestOptions, currentModel: string): Record<string, unknown> {
  const contents = opts.messages.map((m) => {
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

  const generationConfig: Record<string, unknown> = {
    temperature: opts.parameters?.temperature ?? 0.2,
    maxOutputTokens: opts.parameters?.max_tokens ?? 2500,
  }

  const thinkingConfig = buildGeminiThinkingConfig(currentModel, opts.parameters?.thinking_budget)
  if (thinkingConfig) {
    generationConfig.thinkingConfig = thinkingConfig
  }

  return {
    systemInstruction: { parts: [{ text: opts.systemPrompt }] },
    contents,
    generationConfig,
    ...(opts.enableGoogleSearch ? { tools: [{ googleSearch: {} }] } : {}),
  }
}

export async function callGeminiStream(opts: AiStreamRequestOptions): Promise<AiResponse> {
  const { apiKey, modelName, onDelta, signal } = opts
  const candidateModels = [modelName, ...GEMINI_ACTIVE_FALLBACKS.filter((f) => f !== modelName)]
  const startTime = performance.now()

  let lastStatus = 0
  let lastErr = ''
  let lastProviderCode = ''
  let lastModelTried = modelName
  let totalAttempts = 0

  for (const currentModel of candidateModels) {
    lastModelTried = currentModel
    const body = buildGeminiBody(opts, currentModel)

    for (let modelAttempt = 0; modelAttempt < 2; modelAttempt++) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

      const remainingTime = STREAM_SLA_DEADLINE_MS - (performance.now() - startTime)
      if (remainingTime < MIN_ATTEMPT_TIME_MS) break

      if (totalAttempts > 0) {
        const rawDelay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, totalAttempts - 1))
        const jitterDelay = Math.floor(Math.random() * rawDelay)
        if (jitterDelay + MIN_ATTEMPT_TIME_MS > remainingTime) break
        await new Promise((r) => setTimeout(r, jitterDelay))
      }

      totalAttempts++
      const attemptRemaining = STREAM_SLA_DEADLINE_MS - (performance.now() - startTime)
      const controller = new AbortController()
      const onExternalAbort = () => controller.abort()
      signal?.addEventListener('abort', onExternalAbort)
      const timeoutId = setTimeout(() => controller.abort(), Math.max(1000, attemptRemaining))
      let hasEmittedDelta = false

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(currentModel)}:streamGenerateContent?alt=sse`,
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

        if (!res.ok) {
          lastStatus = res.status
          lastErr = await res.text()
          try {
            lastProviderCode = JSON.parse(lastErr)?.error?.status || ''
          } catch {
            // Ignore non-JSON error body
          }

          if (res.status === 429 && (lastErr.includes('RESOURCE_EXHAUSTED') || lastErr.includes('PerDay') || lastErr.includes('quota'))) {
            break
          }
          if (res.status === 503 || res.status === 429) continue

          throw new AiProviderError(`Gemini stream error ${res.status}`, {
            provider: 'google',
            httpStatus: res.status,
            providerCode: lastProviderCode || 'CLIENT_ERROR',
            providerMessage: lastErr,
            rawBody: lastErr,
            isTransient: false,
            modelUsed: currentModel,
          })
        }

        if (!res.body) {
          throw new AiProviderError('Gemini stream response missing body', {
            provider: 'google',
            httpStatus: 502,
            providerCode: 'EMPTY_STREAM',
            isTransient: true,
            modelUsed: currentModel,
          })
        }

        let content = ''
        let inputTokens = 0
        let candidatesTokens = 0
        let thoughtsTokens = 0
        let totalTokenCount = 0
        let lastChunk: unknown = null
        const groundingQueries: string[] = []
        let groundingSources: GroundingSource[] = []

        for await (const frame of iterateSseDataLines(res.body, controller.signal)) {
          if (!frame.data || frame.data === '[DONE]') continue
          let chunk: any
          try {
            chunk = JSON.parse(frame.data)
          } catch {
            continue
          }
          lastChunk = chunk
          const candidate = chunk.candidates?.[0]
          const parts: any[] = candidate?.content?.parts ?? []
          for (const part of parts) {
            if (part?.thought === true) continue
            if (typeof part?.text === 'string' && part.text.length > 0) {
              hasEmittedDelta = true
              content += part.text
              onDelta(part.text)
            }
          }
          if (candidate?.groundingMetadata) {
            const extracted = extractGeminiGrounding(candidate.groundingMetadata)
            const prevLen = groundingQueries.length + groundingSources.length
            for (const q of extracted.queries) {
              if (!groundingQueries.includes(q) && groundingQueries.length < 5) groundingQueries.push(q)
            }
            groundingSources = mergeGroundingSources(groundingSources, extracted.sources, 6)
            if (groundingQueries.length + groundingSources.length > prevLen) {
              opts.onGrounding?.({ queries: [...groundingQueries], sources: groundingSources })
            }
          }
          if (chunk.usageMetadata) {
            inputTokens = chunk.usageMetadata.promptTokenCount ?? inputTokens
            candidatesTokens = chunk.usageMetadata.candidatesTokenCount ?? candidatesTokens
            thoughtsTokens = chunk.usageMetadata.thoughtsTokenCount ?? thoughtsTokens
            totalTokenCount = chunk.usageMetadata.totalTokenCount ?? totalTokenCount
          }
        }

        if (!content) {
          throw new AiProviderError('Gemini returned empty streamed content', {
            provider: 'google',
            httpStatus: 502,
            providerCode: 'EMPTY_CONTENT',
            rawBody: lastChunk,
            isTransient: true,
            modelUsed: currentModel,
          })
        }

        const outputTokens = candidatesTokens + thoughtsTokens
        const tokensUsed = totalTokenCount || inputTokens + outputTokens
        return {
          content, tokensUsed, inputTokens, outputTokens, thoughtsTokens, modelUsed: currentModel,
          ...(groundingSources.length > 0 ? { groundingSources } : {}),
          ...(groundingQueries.length > 0 ? { groundingQueries } : {}),
          rawResponse: lastChunk,
        }
      } catch (err: any) {
        if (signal?.aborted) throw err
        if (hasEmittedDelta || (err instanceof AiProviderError && !err.details.isTransient)) throw err
        if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
          lastStatus = 504
          lastProviderCode = 'DEADLINE_EXCEEDED'
          lastErr = `Model ${currentModel} stream timed out under SLA deadline.`
        } else if (err instanceof AiProviderError) {
          lastStatus = err.details.httpStatus
          lastProviderCode = err.details.providerCode || 'TRANSIENT_ERROR'
          lastErr = err.details.providerMessage || err.message
        } else {
          lastStatus = lastStatus || 502
          lastProviderCode = lastProviderCode || 'NETWORK_ERROR'
          lastErr = String(err?.message || err)
        }
      } finally {
        clearTimeout(timeoutId)
        signal?.removeEventListener('abort', onExternalAbort)
      }
    }
  }

  const isQuota = lastStatus === 429 || lastErr.includes('RESOURCE_EXHAUSTED') || lastErr.includes('quota')
  const finalStatus = lastStatus || 503
  throw new AiProviderError(
    isQuota ? 'Gemini API quota exhausted' : finalStatus === 504 ? 'Gemini API request timed out' : 'Gemini API temporarily unavailable',
    {
      provider: 'google',
      httpStatus: finalStatus,
      providerCode: lastProviderCode || (isQuota ? 'RESOURCE_EXHAUSTED' : finalStatus === 504 ? 'DEADLINE_EXCEEDED' : 'UNAVAILABLE'),
      providerMessage: lastErr || 'All stream attempts failed.',
      rawBody: lastErr,
      isTransient: !isQuota,
      modelUsed: lastModelTried,
    }
  )
}
