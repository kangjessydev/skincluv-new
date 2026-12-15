// _shared/aiTypes.ts
// Shared TypeScript interfaces and typed provider errors for Skincluv AI adapters.

export interface AiMessage {
  role: 'user' | 'assistant'
  content: string | Array<{ type: string; [key: string]: unknown }>
}

export interface GroundingSourceItem {
  title: string
  url: string
  snippet: string
}

export interface AiRequestOptions {
  provider: 'google' | 'anthropic' | 'openai' | 'groq'
  modelName: string
  apiKey: string
  systemPrompt: string
  messages: AiMessage[]
  enableGoogleSearch?: boolean
  parameters?: {
    temperature?: number
    max_tokens?: number
    [key: string]: unknown
  }
}

export interface AiStreamRequestOptions extends AiRequestOptions {
  onDelta: (chunk: string) => void
  onGrounding?: (info: { queries: string[]; sources: GroundingSourceItem[] }) => void
  signal?: AbortSignal
}

export interface AiResponse {
  content: string
  tokensUsed: number
  inputTokens: number
  outputTokens: number
  thoughtsTokens?: number
  modelUsed?: string
  groundingSources?: GroundingSourceItem[]
  groundingQueries?: string[]
  rawResponse: unknown
}

export interface ProviderErrorDetails {
  provider: 'google' | 'anthropic' | 'openai' | 'groq'
  httpStatus: number
  providerCode?: string
  providerMessage?: string
  rawBody?: unknown
  isTransient: boolean
  modelUsed?: string
}

export class AiProviderError extends Error {
  readonly details: ProviderErrorDetails

  constructor(message: string, details: ProviderErrorDetails) {
    super(message)
    this.name = 'AiProviderError'
    this.details = details
  }
}
