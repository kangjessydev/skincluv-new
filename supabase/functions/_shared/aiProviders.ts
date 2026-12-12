// _shared/aiProviders.ts
// Unified AI provider router supporting Google Gemini, Anthropic Claude, and Groq.

import {
  AiProviderError,
  type AiMessage,
  type AiRequestOptions,
  type AiResponse,
  type ProviderErrorDetails,
} from './aiTypes.ts'
import { estimateCostUsd, interpolatePrompt, type TokenRate } from './aiPricing.ts'
import { callGemini } from './geminiProvider.ts'

export {
  AiProviderError,
  estimateCostUsd,
  interpolatePrompt,
  type AiMessage,
  type AiRequestOptions,
  type AiResponse,
  type ProviderErrorDetails,
  type TokenRate,
}

const CLAUDE_TIMEOUT_MS = 30_000
const GROQ_TIMEOUT_MS = 25_000

async function callClaude(opts: AiRequestOptions): Promise<AiResponse> {
  const { modelName, apiKey, systemPrompt, messages, parameters } = opts
  const thinkingBudget = typeof parameters?.thinking_budget === 'number'
    ? parameters.thinking_budget
    : undefined
  const useThinking = thinkingBudget !== undefined && thinkingBudget > 0

  const body: Record<string, unknown> = {
    model: modelName,
    max_tokens: parameters?.max_tokens ?? 2000,
    system: systemPrompt,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  }

  if (useThinking) {
    body.temperature = 1
    body.thinking = { type: 'enabled', budget_tokens: thinkingBudget }
  } else {
    body.temperature = parameters?.temperature ?? 0.7
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
  }
  if (useThinking) {
    headers['anthropic-beta'] = 'interleaved-thinking-2025-05-14'
  }

  let res: Response
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(CLAUDE_TIMEOUT_MS),
    })
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError' || err?.name === 'TimeoutError'
    throw new AiProviderError(isTimeout ? 'Claude API request timed out' : 'Claude network error', {
      provider: 'anthropic',
      httpStatus: isTimeout ? 504 : 502,
      providerCode: isTimeout ? 'DEADLINE_EXCEEDED' : 'NETWORK_ERROR',
      providerMessage: String(err?.message || err),
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const rawText = await res.text()
  if (!res.ok) {
    throw new AiProviderError(`Claude error ${res.status}`, {
      provider: 'anthropic',
      httpStatus: res.status,
      providerCode: res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'UNAVAILABLE' : 'CLIENT_ERROR',
      providerMessage: rawText.slice(0, 400),
      rawBody: rawText.slice(0, 400),
      isTransient: res.status === 429 || res.status === 503 || res.status === 529,
      modelUsed: modelName,
    })
  }

  let data: any
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new AiProviderError('Claude returned invalid JSON', {
      provider: 'anthropic',
      httpStatus: 502,
      providerCode: 'INVALID_JSON',
      providerMessage: rawText.slice(0, 300),
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const contentBlocks: any[] = Array.isArray(data.content) ? data.content : []
  const content = contentBlocks
    .filter((b: any) => b.type === 'text' && typeof b.text === 'string')
    .map((b: any) => b.text)
    .join('')

  if (!content) {
    throw new AiProviderError('Claude returned empty content', {
      provider: 'anthropic',
      httpStatus: 502,
      providerCode: 'EMPTY_CONTENT',
      rawBody: data,
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const inputTokens = data.usage?.input_tokens ?? 0
  const outputTokens = data.usage?.output_tokens ?? 0
  return { content, tokensUsed: inputTokens + outputTokens, inputTokens, outputTokens, modelUsed: modelName, rawResponse: data }
}

async function callGroq(opts: AiRequestOptions): Promise<AiResponse> {
  const { modelName, apiKey, systemPrompt, messages, parameters } = opts

  const groqMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => {
      let contentStr = ''
      if (typeof m.content === 'string') {
        contentStr = m.content
      } else if (Array.isArray(m.content)) {
        contentStr = m.content
          .map((part: any) => (typeof part === 'string' ? part : part.text ?? ''))
          .join('\n')
      } else {
        contentStr = String(m.content ?? '')
      }
      return { role: m.role, content: contentStr }
    }),
  ]

  const body = {
    model: modelName,
    messages: groqMessages,
    temperature: parameters?.temperature ?? 0.7,
    max_tokens: Math.min(Number(parameters?.max_tokens ?? 1200), 4096),
  }

  let res: Response
  try {
    res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    })
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError' || err?.name === 'TimeoutError'
    throw new AiProviderError(isTimeout ? 'Groq API request timed out' : 'Groq network error', {
      provider: 'groq',
      httpStatus: isTimeout ? 504 : 502,
      providerCode: isTimeout ? 'DEADLINE_EXCEEDED' : 'NETWORK_ERROR',
      providerMessage: String(err?.message || err),
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const rawText = await res.text()
  if (!res.ok) {
    throw new AiProviderError(`Groq error ${res.status}`, {
      provider: 'groq',
      httpStatus: res.status,
      providerCode: res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'UNAVAILABLE' : 'CLIENT_ERROR',
      providerMessage: rawText.slice(0, 400),
      rawBody: rawText.slice(0, 400),
      isTransient: res.status === 429 || res.status === 503,
      modelUsed: modelName,
    })
  }

  let data: any
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new AiProviderError('Groq returned invalid JSON', {
      provider: 'groq',
      httpStatus: 502,
      providerCode: 'INVALID_JSON',
      providerMessage: rawText.slice(0, 300),
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const content = data.choices?.[0]?.message?.content ?? ''
  if (!content) {
    throw new AiProviderError('Groq returned empty content', {
      provider: 'groq',
      httpStatus: 502,
      providerCode: 'EMPTY_CONTENT',
      rawBody: data,
      isTransient: true,
      modelUsed: modelName,
    })
  }

  const inputTokens = data.usage?.prompt_tokens ?? 0
  const outputTokens = data.usage?.completion_tokens ?? 0
  const tokensUsed = data.usage?.total_tokens ?? (inputTokens + outputTokens)
  return { content, tokensUsed, inputTokens, outputTokens, modelUsed: modelName, rawResponse: data }
}

export async function callAiProvider(opts: AiRequestOptions): Promise<AiResponse> {
  switch (opts.provider) {
    case 'google':
      return callGemini(opts)
    case 'anthropic':
      return callClaude(opts)
    case 'groq':
      return callGroq(opts)
    default:
      throw new AiProviderError(`Unsupported AI provider: ${opts.provider}`, {
        provider: opts.provider,
        httpStatus: 400,
        providerCode: 'UNSUPPORTED_PROVIDER',
        providerMessage: `Provider "${opts.provider}" belum diaktifkan pada adapter backend.`,
        isTransient: false,
        modelUsed: opts.modelName,
      })
  }
}
