import type { Json } from '@/types/database.types'

export type SupportedModelProvider = 'google' | 'anthropic' | 'groq'
export type ModelProviderValue = SupportedModelProvider | 'openai' | string

export interface ModelFeatureItem {
  id: string
  slug: string
  name: string
}

export interface ModelParameters {
  temperature?: number
  max_tokens?: number
  thinking_budget?: number
  thinking_level?: string
  top_p?: number
  seed?: number
  response_mime_type?: string
  [key: string]: Json | undefined
}

export interface ModelConfigRecord {
  id: string
  feature_id: string
  provider: ModelProviderValue
  model_name: string
  api_key_secret: string
  parameters: ModelParameters | null
  is_active: boolean
  created_at: string
}

export interface ModelTestResult {
  success: boolean
  latency_ms?: number
  output?: string
  tokens_used?: number
  provider?: string
  model_name?: string
  error?: string
}

export interface ModelFormState {
  featureId: string
  provider: SupportedModelProvider
  modelName: string
  secretName: string
  secretValue: string
  thinkingBudget: string
  temperature: string
  maxTokens: string
}

export interface ModelsFeedback {
  type: 'success' | 'error'
  message: string
}

export const SUPPORTED_PROVIDERS: ReadonlyArray<{
  value: SupportedModelProvider
  label: string
  defaultSecret: string
  defaultModel: string
}> = [
  {
    value: 'google',
    label: 'Google (Gemini)',
    defaultSecret: 'gemini_api_key',
    defaultModel: 'gemini-3.5-flash-lite',
  },
  {
    value: 'groq',
    label: 'Groq (Ultra-Fast LPU)',
    defaultSecret: 'groq_api_key',
    defaultModel: 'llama-3.3-70b-versatile',
  },
  {
    value: 'anthropic',
    label: 'Anthropic (Claude)',
    defaultSecret: 'anthropic_api_key',
    defaultModel: 'claude-3-5-sonnet-20241022',
  },
]

export const ALLOWED_MODEL_SECRET_NAMES = [
  'gemini_api_key',
  'google_api_key',
  'anthropic_api_key',
  'claude_api_key',
  'groq_api_key',
] as const

export const GEMINI_FLASH_FALLBACKS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const

export const RECOMMENDED_MODELS: Record<
  SupportedModelProvider,
  ReadonlyArray<{ name: string; desc: string }>
> = {
  google: [
    { name: 'gemini-3.5-flash-lite', desc: 'Rekomendasi Utama MVP (Multimodal Cepat & Hemat $0.30/$2.50)' },
    { name: 'gemini-3.1-flash-lite', desc: 'Gatekeeper Ultra-Hemat (Face Validation $0.25/$1.50)' },
    { name: 'gemini-4-hydrogen', desc: 'Akurasi Tinggi & Anti-Halusinasi (Face Analysis Pro $1.50/$7.50)' },
    { name: 'gemini-3.8-flash', desc: 'Alternatif Reasoning Flash ($1.50/$7.50)' },
  ],
  groq: [
    { name: 'llama-3.3-70b-versatile', desc: 'Rekomendasi Utama (70B, Cepat & Konsisten)' },
    { name: 'qwen/qwen3.8-27b', desc: 'Skinsistant AI & Edukasi Skincare Hemat' },
    { name: 'llama-3.1-8b-instant', desc: 'Ultra Cepat & Hemat' },
    { name: 'deepseek-r1-distill-llama-70b', desc: 'Reasoning Model' },
  ],
  anthropic: [
    { name: 'claude-3-5-sonnet-20241022', desc: 'Analisis Terstruktur & Penalaran Tinggi' },
    { name: 'claude-3-5-haiku-20241022', desc: 'Cepat & Ringan' },
  ],
}

export function isSupportedProvider(provider: string): provider is SupportedModelProvider {
  return provider === 'google' || provider === 'anthropic' || provider === 'groq'
}
