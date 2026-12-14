import type { Json } from '@/types/database.types'
import {
  isSupportedProvider,
  SUPPORTED_PROVIDERS,
  type ModelConfigRecord,
  type ModelFeatureItem,
  type ModelFormState,
  type ModelParameters,
  type SupportedModelProvider,
} from './types'

export const FEATURE_PARAM_PRESETS: Record<string, ModelParameters> = {
  face_analysis: {
    temperature: 0,
    top_p: 1,
    seed: 42,
    max_tokens: 8192,
    response_mime_type: 'application/json',
  },
  face_validation: {
    temperature: 0.1,
    max_tokens: 250,
    thinking_budget: 0,
  },
  ingredient_scan: {
    temperature: 0.3,
    max_tokens: 8192,
    thinking_budget: 0,
    response_mime_type: 'application/json',
  },
  chatbot: {
    temperature: 0.7,
    max_tokens: 1200,
    thinking_budget: 0,
  },
}

export function isZeroThinkingLockedFeature(slug: string): boolean {
  return slug === 'face_validation' || slug === 'ingredient_scan'
}

function isJsonValue(v: unknown): v is Json {
  if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return true
  }
  if (Array.isArray(v)) return v.every(isJsonValue)
  if (typeof v === 'object') {
    return Object.values(v as Record<string, unknown>).every(isJsonValue)
  }
  return false
}

export function parseModelParameters(raw: unknown): ModelParameters | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out: ModelParameters = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (isJsonValue(v)) out[k] = v
  }
  return out
}

export function resolveFeatureBaseParams(
  slug: string,
  activeConfig?: ModelConfigRecord | null
): ModelParameters {
  const preset = FEATURE_PARAM_PRESETS[slug] ?? { temperature: 0.3, max_tokens: 4096 }
  const merged: ModelParameters = { ...preset, ...(activeConfig?.parameters ?? {}) }
  if (isZeroThinkingLockedFeature(slug)) merged.thinking_budget = 0
  return merged
}

export function buildModelFormFromFeature(
  feature: ModelFeatureItem,
  configs: ModelConfigRecord[]
): { form: ModelFormState; baseParams: ModelParameters } {
  const active = configs.find((c) => c.feature_id === feature.id && c.is_active) || null
  const baseParams = resolveFeatureBaseParams(feature.slug, active)
  const rawProv = active?.provider ?? 'google'
  const provider: SupportedModelProvider = isSupportedProvider(rawProv) ? rawProv : 'google'
  const provMeta = SUPPORTED_PROVIDERS.find((p) => p.value === provider) ?? SUPPORTED_PROVIDERS[0]

  const lockedZero = isZeroThinkingLockedFeature(feature.slug)
  const thinkingBudget =
    provider !== 'google'
      ? ''
      : lockedZero
        ? '0'
        : baseParams.thinking_budget !== undefined
          ? String(baseParams.thinking_budget)
          : ''

  return {
    baseParams,
    form: {
      featureId: feature.id,
      provider,
      modelName: active?.model_name || provMeta.defaultModel,
      secretName: active?.api_key_secret || provMeta.defaultSecret,
      secretValue: '',
      thinkingBudget,
      temperature: String(baseParams.temperature ?? 0.3),
      maxTokens: String(baseParams.max_tokens ?? 8192),
    },
  }
}

export function buildModelParametersPayload(
  provider: SupportedModelProvider,
  featureSlug: string,
  form: ModelFormState,
  baseParams: ModelParameters
): { ok: true; parameters: Record<string, Json> } | { ok: false; errorMessage: string } {
  const temp = Number.parseFloat(form.temperature)
  if (!Number.isFinite(temp) || temp < 0 || temp > 2) {
    return { ok: false, errorMessage: 'Temperature harus berada di rentang 0.0 sampai 2.0.' }
  }

  const maxTokens = Number.parseInt(form.maxTokens, 10)
  if (!Number.isInteger(maxTokens) || maxTokens < 64 || maxTokens > 65536) {
    return { ok: false, errorMessage: 'Max Tokens harus bilangan bulat antara 64 dan 65536.' }
  }

  const next: Record<string, Json> = {}
  for (const [k, v] of Object.entries(baseParams)) {
    if (v !== undefined) next[k] = v
  }
  next.temperature = Number(temp.toFixed(2))
  next.max_tokens = maxTokens

  if (provider === 'google') {
    if (isZeroThinkingLockedFeature(featureSlug)) {
      next.thinking_budget = 0
    } else if (form.thinkingBudget.trim() === '') {
      delete next.thinking_budget
    } else {
      const budget = Number.parseInt(form.thinkingBudget.trim(), 10)
      if (!Number.isInteger(budget) || budget < 0 || budget > 24576) {
        return { ok: false, errorMessage: 'Thinking Budget harus bilangan bulat 0–24576.' }
      }
      next.thinking_budget = budget
    }
  } else {
    delete next.thinking_budget
  }

  return { ok: true, parameters: next }
}
