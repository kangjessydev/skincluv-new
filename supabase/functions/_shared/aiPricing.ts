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

// Pricing benchmark rates per 1,000 tokens (USD) — Google AI Studio Paid Tier 1 & partner models.
const MODEL_TOKEN_RATES: Record<string, TokenRate> = {
  'gemini-3.6-flash':              { inputPer1k: 0.0003,   outputPer1k: 0.0025 },
  'gemini-3.5-flash':              { inputPer1k: 0.0003,   outputPer1k: 0.0025 },
  'gemini-2.5-flash':              { inputPer1k: 0.0003,   outputPer1k: 0.0025 },
  'gemini-3.5-flash-lite':         { inputPer1k: 0.0001,   outputPer1k: 0.0004 },
  'gemini-2.5-flash-lite':         { inputPer1k: 0.0001,   outputPer1k: 0.0004 },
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
  'gemini-3.6-flash':              0.0014,
  'gemini-3.5-flash':              0.0014,
  'gemini-2.5-flash':              0.0014,
  'gemini-3.5-flash-lite':         0.00025,
  'gemini-2.5-flash-lite':         0.00025,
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
    return (inputTokens / 1000) * rate.inputPer1k + (outputTokens / 1000) * rate.outputPer1k
  }
  const blendedRate = BLENDED_FALLBACK_PER_1K[modelName] ?? 0.0005
  const total = totalTokensFallback ?? (inputTokens + outputTokens)
  return (total / 1000) * blendedRate
}
