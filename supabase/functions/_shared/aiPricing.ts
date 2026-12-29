// _shared/aiPricing.ts
// Prompt interpolation and USD token pricing benchmarks for AI telemetry.

export interface TokenRate {
  inputPer1k: number
  outputPer1k: number
}

// Replaces {{variable}} placeholders in prompt templates with values from context safely.
export function interpolatePrompt(template: string, context: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    Object.hasOwn(context, key) && context[key] !== undefined ? context[key] : `{{${key}}}`
  )
}

// Centralized AI Router Policy (ADR 005 — Invariant 2)
export const AI_ROUTER = {
  DEFAULT_MODEL: 'gemini-3.5-flash-lite',
  MULTIMODAL_FALLBACK: 'gpt-6-luna',
  BLOCKED_MODELS: [
    'gemini-3.6-flash',
    'gemini-3.8-flash',
    'gpt-5.4-nano',
    'gemini-3.1-flash-lite',
  ] as const,
} as const

export function isBlockedModel(modelName: string): boolean {
  const normalized = modelName.trim().toLowerCase()
  return (AI_ROUTER.BLOCKED_MODELS as readonly string[]).some(
    (blocked) => normalized === blocked || normalized.startsWith(`${blocked}-`)
  )
}

export function resolveSafeModelName(modelName?: string | null): string {
  const trimmed = typeof modelName === 'string' ? modelName.trim() : ''
  if (!trimmed || isBlockedModel(trimmed)) {
    return AI_ROUTER.DEFAULT_MODEL
  }
  return trimmed
}

// Active fallback pools locked to approved low-cost models (ADR 005)
export const GEMINI_ACTIVE_FALLBACKS = [
  'gemini-3.5-flash-lite',
] as const

export const GEMINI_LIGHTWEIGHT_FALLBACKS = [
  'gemini-3.5-flash-lite',
] as const

/**
 * Selects a cost-safe fallback chain routed strictly through AI_ROUTER.
 * Blocked models are automatically redirected to AI_ROUTER.DEFAULT_MODEL.
 */
export function getGeminiFallbackChain(
  modelName: string,
  parameters?: Record<string, unknown>
): string[] {
  const safePrimary = resolveSafeModelName(modelName)
  const isLightweight =
    safePrimary === AI_ROUTER.DEFAULT_MODEL ||
    (Number(parameters?.thinking_budget) === 0 &&
      Number(parameters?.max_tokens ?? 2500) <= 500)
  const pool = isLightweight ? GEMINI_LIGHTWEIGHT_FALLBACKS : GEMINI_ACTIVE_FALLBACKS
  return [safePrimary, ...pool.filter((f) => f !== safePrimary)]
}

/**
 * Builds the REST `thinkingConfig` object matching each Gemini model family's supported parameter contract.
 * Gemini 4 and Gemini 3.8 reject `thinkingLevel: 'minimal'` (HTTP 400); lowest valid level is `'low'`.
 * Gemini 2.0 rejects `thinkingConfig` altogether.
 */
export function buildGeminiThinkingConfig(
  modelName: string,
  thinkingBudget: unknown,
  thinkingLevel?: unknown
): Record<string, unknown> | undefined {
  if (modelName.startsWith('gemini-2.0')) {
    return undefined
  }

  const supportsMinimal =
    modelName.startsWith('gemini-3.5-flash-lite') ||
    modelName.startsWith('gemini-3.1-flash-lite') ||
    modelName.startsWith('gemini-3.6-flash') ||
    modelName.startsWith('gemini-3-flash')

  if (typeof thinkingLevel === 'string' && thinkingLevel.trim() !== '') {
    const lvl = thinkingLevel.trim().toLowerCase()
    if (lvl === 'minimal' || lvl === 'low' || lvl === 'medium' || lvl === 'high' || lvl === 'xhigh') {
      if (modelName.startsWith('gemini-2.5')) {
        const budgetMap: Record<string, number> = {
          minimal: 0,
          low: 1024,
          medium: 4096,
          high: 8192,
          xhigh: 8192,
        }
        return { thinkingBudget: budgetMap[lvl] }
      }
      let resolved = lvl
      if (resolved === 'minimal' && !supportsMinimal) resolved = 'low'
      if (resolved === 'xhigh' && !modelName.startsWith('gemini-4')) resolved = 'high'
      return { thinkingLevel: resolved }
    }
  }

  if (
    thinkingBudget === undefined ||
    thinkingBudget === null ||
    (typeof thinkingBudget === 'string' && thinkingBudget.trim() === '')
  ) {
    return undefined
  }
  const budgetNum = Number(thinkingBudget)
  if (!Number.isFinite(budgetNum) || budgetNum < 0) return undefined

  if (modelName.startsWith('gemini-2.5')) {
    return { thinkingBudget: budgetNum }
  }

  if (budgetNum === 0) {
    return { thinkingLevel: supportsMinimal ? 'minimal' : 'low' }
  }
  return { thinkingLevel: 'high' }
}

const MODEL_TOKEN_RATES: Record<string, TokenRate> = {
  // Active Google Gemini Paid Tier Standard rates (verified 2026-12-15)
  'gemini-3.1-flash-lite':         { inputPer1k: 0.00025,  outputPer1k: 0.0015 },
  'gemini-3.5-flash-lite':         { inputPer1k: 0.0003,   outputPer1k: 0.0025 },
  'gemini-4-hydrogen':             { inputPer1k: 0.0015,   outputPer1k: 0.0075 },
  'gemini-4-neon':                 { inputPer1k: 0.003,    outputPer1k: 0.015 },
  'gemini-4-carbon':               { inputPer1k: 0.004,    outputPer1k: 0.020 },
  'gemini-3.8-flash':              { inputPer1k: 0.0015,   outputPer1k: 0.0075 },
  'gemini-3.6-flash':              { inputPer1k: 0.0015,   outputPer1k: 0.0075 },
  // Deprecated/legacy aliases kept solely for accurate telemetry attribution on historical rows
  'gemini-3.5-flash':              { inputPer1k: 0.0015,   outputPer1k: 0.0075 },
  'gemini-2.5-flash':              { inputPer1k: 0.0003,   outputPer1k: 0.0025 },
  'gemini-2.5-flash-lite':         { inputPer1k: 0.0001,   outputPer1k: 0.0004 },
  'gpt-6-luna':                    { inputPer1k: 0.0001,   outputPer1k: 0.0005 },
  'gemini-2.0-flash':              { inputPer1k: 0.0001,   outputPer1k: 0.0004 },
  'claude-sonnet-4-6':             { inputPer1k: 0.003,    outputPer1k: 0.015 },
  'claude-sonnet-4-5':             { inputPer1k: 0.003,    outputPer1k: 0.015 },
  'claude-sonnet-4-5-20250514':    { inputPer1k: 0.003,    outputPer1k: 0.015 },
  'claude-3-5-sonnet-20241022':    { inputPer1k: 0.003,    outputPer1k: 0.015 },
  'claude-haiku-3-5':              { inputPer1k: 0.0008,   outputPer1k: 0.004 },
  'claude-3-5-haiku-20241022':     { inputPer1k: 0.0008,   outputPer1k: 0.004 },
  'gpt-4o-mini':                   { inputPer1k: 0.00015,  outputPer1k: 0.0006 },
  'gpt-4o':                        { inputPer1k: 0.0025,   outputPer1k: 0.010 },
  'llama-3.3-70b-versatile':       { inputPer1k: 0.00059,  outputPer1k: 0.00079 },
  'llama-3.1-8b-instant':          { inputPer1k: 0.00005,  outputPer1k: 0.00008 },
  'deepseek-r1-distill-llama-70b': { inputPer1k: 0.00075,  outputPer1k: 0.00099 },
  'mixtral-8x7b-32768':            { inputPer1k: 0.00024,  outputPer1k: 0.00024 },
  'qwen/qwen3.8-27b':              { inputPer1k: 0.00020,  outputPer1k: 0.00020 },
}

const BLENDED_FALLBACK_PER_1K: Record<string, number> = {
  'gemini-3.1-flash-lite':         0.000875,
  'gemini-3.5-flash-lite':         0.0014,
  'gemini-4-hydrogen':             0.0045,
  'gemini-4-neon':                 0.009,
  'gemini-4-carbon':               0.012,
  'gemini-3.8-flash':              0.0045,
  'gemini-3.6-flash':              0.0045,
  'gemini-3.5-flash':              0.0045,
  'gemini-2.5-flash':              0.0014,
  'gemini-2.5-flash-lite':         0.00025,
  'gpt-6-luna':                    0.0003,
  'gemini-2.0-flash':              0.00025,
  'claude-sonnet-4-6':             0.009,
  'claude-sonnet-4-5':             0.009,
  'claude-sonnet-4-5-20250514':    0.009,
  'claude-3-5-sonnet-20241022':    0.009,
  'claude-haiku-3-5':              0.0024,
  'claude-3-5-haiku-20241022':     0.0024,
  'gpt-4o-mini':                   0.000375,
  'gpt-4o':                        0.00625,
  'llama-3.3-70b-versatile':       0.00069,
  'llama-3.1-8b-instant':          0.000065,
  'deepseek-r1-distill-llama-70b': 0.00087,
  'mixtral-8x7b-32768':            0.00024,
  'qwen/qwen3.8-27b':              0.0002,
}

export function estimateCostUsd(
  modelName: string,
  inputTokens: number,
  outputTokens: number,
  totalTokensFallback?: number
): number {
  const rate = MODEL_TOKEN_RATES[modelName]
  if (rate) {
    if (inputTokens === 0 && outputTokens === 0 && (totalTokensFallback ?? 0) > 0) {
      const blendedRate = BLENDED_FALLBACK_PER_1K[modelName] ?? 0.0005
      return ((totalTokensFallback ?? 0) / 1000) * blendedRate
    }
    return (inputTokens / 1000) * rate.inputPer1k + (outputTokens / 1000) * rate.outputPer1k
  }
  const blendedRate = BLENDED_FALLBACK_PER_1K[modelName] ?? 0.0005
  const total = totalTokensFallback ?? (inputTokens + outputTokens)
  return (total / 1000) * blendedRate
}
