// _shared/aiStreamProviders.ts
// Unified SSE streaming router across Gemini, Claude (filtering out thinking_delta), and Groq.

import { AiProviderError, type AiResponse, type AiStreamRequestOptions } from './aiTypes.ts'
import { callGeminiStream, iterateSseDataLines } from './geminiStream.ts'

const CLAUDE_TIMEOUT_MS = 35_000
const GROQ_TIMEOUT_MS = 30_000

function createLinkedController(timeoutMs: number, externalSignal?: AbortSignal): {
  controller: AbortController
  cleanup: () => void
} {
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  externalSignal?.addEventListener('abort', onAbort)
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  return {
    controller,
    cleanup: () => {
      clearTimeout(timeoutId)
      externalSignal?.removeEventListener('abort', onAbort)
    },
  }
}

async function callClaudeStream(opts: AiStreamRequestOptions): Promise<AiResponse> {
  const { modelName, apiKey, systemPrompt, messages, parameters, onDelta, signal } = opts
  const thinkingBudget =
    typeof parameters?.thinking_budget === 'number' ? parameters.thinking_budget : undefined
  const useThinking = thinkingBudget !== undefined && thinkingBudget > 0

  const body: Record<string, unknown> = {
    model: modelName,
    max_tokens: parameters?.max_tokens ?? 2000,
    system: systemPrompt,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    stream: true,
    temperature: useThinking ? 1 : (parameters?.temperature ?? 0.7),
    ...(useThinking ? { thinking: { type: 'enabled', budget_tokens: thinkingBudget } } : {}),
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    ...(useThinking ? { 'anthropic-beta': 'interleaved-thinking-2025-05-14' } : {}),
  }

  const { controller, cleanup } = createLinkedController(CLAUDE_TIMEOUT_MS, signal)
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) {
      const rawErr = await res.text()
      throw new AiProviderError(`Claude stream error ${res.status}`, {
        provider: 'anthropic',
        httpStatus: res.status,
        providerCode: res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'UNAVAILABLE' : 'CLIENT_ERROR',
        providerMessage: rawErr.slice(0, 400),
        rawBody: rawErr.slice(0, 400),
        isTransient: res.status === 429 || res.status === 503 || res.status === 529,
        modelUsed: modelName,
      })
    }
    if (!res.body) {
      throw new AiProviderError('Claude stream missing body', {
        provider: 'anthropic',
        httpStatus: 502,
        providerCode: 'EMPTY_STREAM',
        isTransient: true,
        modelUsed: modelName,
      })
    }

    let content = ''
    let inputTokens = 0
    let outputTokens = 0

    for await (const frame of iterateSseDataLines(res.body, controller.signal)) {
      if (!frame.data) continue
      let data: any
      try {
        data = JSON.parse(frame.data)
      } catch {
        continue
      }
      if (data.type === 'message_start' && data.message?.usage) {
        inputTokens = data.message.usage.input_tokens ?? inputTokens
      } else if (data.type === 'content_block_delta') {
        if (data.delta?.type === 'text_delta' && typeof data.delta.text === 'string' && data.delta.text) {
          content += data.delta.text
          onDelta(data.delta.text)
        }
      } else if (data.type === 'message_delta' && data.usage) {
        outputTokens = data.usage.output_tokens ?? outputTokens
      } else if (data.type === 'error') {
        throw new AiProviderError(data.error?.message || 'Claude stream error event', {
          provider: 'anthropic',
          httpStatus: 502,
          providerCode: data.error?.type || 'STREAM_ERROR',
          isTransient: true,
          modelUsed: modelName,
        })
      }
    }

    if (!content) {
      throw new AiProviderError('Claude returned empty streamed content', {
        provider: 'anthropic',
        httpStatus: 502,
        providerCode: 'EMPTY_CONTENT',
        isTransient: true,
        modelUsed: modelName,
      })
    }
    return { content, tokensUsed: inputTokens + outputTokens, inputTokens, outputTokens, modelUsed: modelName, rawResponse: { streamed: true } }
  } catch (err: any) {
    if (err instanceof AiProviderError) throw err
    if (signal?.aborted) throw err
    const isTimeout = err?.name === 'AbortError' || err?.name === 'TimeoutError'
    throw new AiProviderError(isTimeout ? 'Claude stream timed out' : 'Claude network error', {
      provider: 'anthropic',
      httpStatus: isTimeout ? 504 : 502,
      providerCode: isTimeout ? 'DEADLINE_EXCEEDED' : 'NETWORK_ERROR',
      providerMessage: String(err?.message || err),
      isTransient: true,
      modelUsed: modelName,
    })
  } finally {
    cleanup()
  }
}

async function callGroqStream(opts: AiStreamRequestOptions): Promise<AiResponse> {
  const { modelName, apiKey, systemPrompt, messages, parameters, onDelta, signal } = opts
  const groqMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => {
      let text = ''
      if (typeof m.content === 'string') text = m.content
      else if (Array.isArray(m.content)) {
        text = m.content.map((p: any) => (typeof p === 'string' ? p : p.text ?? '')).join('\n')
      } else {
        text = String(m.content ?? '')
      }
      return { role: m.role, content: text }
    }),
  ]

  const body = {
    model: modelName,
    messages: groqMessages,
    temperature: parameters?.temperature ?? 0.7,
    max_tokens: Math.min(Number(parameters?.max_tokens ?? 1200), 4096),
    stream: true,
    stream_options: { include_usage: true },
  }

  const { controller, cleanup } = createLinkedController(GROQ_TIMEOUT_MS, signal)
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) {
      const rawErr = await res.text()
      throw new AiProviderError(`Groq stream error ${res.status}`, {
        provider: 'groq',
        httpStatus: res.status,
        providerCode: res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'UNAVAILABLE' : 'CLIENT_ERROR',
        providerMessage: rawErr.slice(0, 400),
        rawBody: rawErr.slice(0, 400),
        isTransient: res.status === 429 || res.status === 503,
        modelUsed: modelName,
      })
    }
    if (!res.body) {
      throw new AiProviderError('Groq stream missing body', {
        provider: 'groq',
        httpStatus: 502,
        providerCode: 'EMPTY_STREAM',
        isTransient: true,
        modelUsed: modelName,
      })
    }

    let content = ''
    let inputTokens = 0
    let outputTokens = 0
    let tokensUsed = 0

    for await (const frame of iterateSseDataLines(res.body, controller.signal)) {
      if (!frame.data) continue
      if (frame.data === '[DONE]') break
      let parsed: any
      try {
        parsed = JSON.parse(frame.data)
      } catch {
        continue
      }
      const deltaText = parsed.choices?.[0]?.delta?.content
      if (typeof deltaText === 'string' && deltaText.length > 0) {
        content += deltaText
        onDelta(deltaText)
      }
      if (parsed.usage) {
        inputTokens = parsed.usage.prompt_tokens ?? inputTokens
        outputTokens = parsed.usage.completion_tokens ?? outputTokens
        tokensUsed = parsed.usage.total_tokens ?? inputTokens + outputTokens
      }
    }

    if (!content) {
      throw new AiProviderError('Groq returned empty streamed content', {
        provider: 'groq',
        httpStatus: 502,
        providerCode: 'EMPTY_CONTENT',
        isTransient: true,
        modelUsed: modelName,
      })
    }
    return {
      content,
      tokensUsed: tokensUsed || inputTokens + outputTokens,
      inputTokens,
      outputTokens,
      modelUsed: modelName,
      rawResponse: { streamed: true },
    }
  } catch (err: any) {
    if (err instanceof AiProviderError) throw err
    if (signal?.aborted) throw err
    const isTimeout = err?.name === 'AbortError' || err?.name === 'TimeoutError'
    throw new AiProviderError(isTimeout ? 'Groq stream timed out' : 'Groq network error', {
      provider: 'groq',
      httpStatus: isTimeout ? 504 : 502,
      providerCode: isTimeout ? 'DEADLINE_EXCEEDED' : 'NETWORK_ERROR',
      providerMessage: String(err?.message || err),
      isTransient: true,
      modelUsed: modelName,
    })
  } finally {
    cleanup()
  }
}

export async function callAiProviderStream(opts: AiStreamRequestOptions): Promise<AiResponse> {
  switch (opts.provider) {
    case 'google':
      return callGeminiStream(opts)
    case 'anthropic':
      return callClaudeStream(opts)
    case 'groq':
      return callGroqStream(opts)
    default:
      throw new AiProviderError(`Unsupported streaming AI provider: ${opts.provider}`, {
        provider: opts.provider,
        httpStatus: 400,
        providerCode: 'UNSUPPORTED_PROVIDER',
        providerMessage: `Provider "${opts.provider}" belum mendukung mode streaming.`,
        isTransient: false,
        modelUsed: opts.modelName,
      })
  }
}
