import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { buildModelParametersPayload, parseModelParameters } from './modelPresets'
import {
  ALLOWED_MODEL_SECRET_NAMES,
  isSupportedProvider,
  type ModelConfigRecord,
  type ModelFeatureItem,
  type ModelFormState,
  type ModelParameters,
  type ModelTestResult,
} from './types'

async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === 'object') {
    const errRec = error as { message?: unknown; context?: unknown }
    const ctx = errRec.context
    if (ctx && typeof ctx === 'object' && typeof (ctx as Response).json === 'function') {
      try {
        const ctxJson = (await (ctx as Response).json()) as { error?: unknown }
        if (typeof ctxJson?.error === 'string' && ctxJson.error.trim()) {
          return ctxJson.error
        }
      } catch {
        // Abaikan jika body error bukan JSON
      }
    }
    if (typeof errRec.message === 'string' && errRec.message.trim()) {
      return errRec.message
    }
  }
  return fallback
}

function isAllowedSecretName(secretName: string): boolean {
  return (ALLOWED_MODEL_SECRET_NAMES as ReadonlyArray<string>).includes(secretName)
}

export async function fetchModelsData(): Promise<{
  features: ModelFeatureItem[]
  configs: ModelConfigRecord[]
}> {
  const [featuresRes, configsRes] = await Promise.all([
    supabase.from('ai_features').select('id, slug, name').order('slug', { ascending: true }).limit(100),
    supabase
      .from('model_configs')
      .select('id, feature_id, provider, model_name, api_key_secret, parameters, is_active, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  if (featuresRes.error) throw featuresRes.error
  if (configsRes.error) throw configsRes.error

  const features: ModelFeatureItem[] = (featuresRes.data ?? []).map((f) => ({
    id: f.id,
    slug: f.slug,
    name: f.name,
  }))

  const configs: ModelConfigRecord[] = (configsRes.data ?? []).map((c) => ({
    id: c.id,
    feature_id: c.feature_id,
    provider: c.provider,
    model_name: c.model_name,
    api_key_secret: c.api_key_secret,
    parameters: parseModelParameters(c.parameters),
    is_active: c.is_active,
    created_at: c.created_at,
  }))

  return { features, configs }
}

export async function testModelConnection(params: {
  provider: string
  modelName: string
  secretName: string
  secretValue?: string
}): Promise<ModelTestResult> {
  const cleanProvider = params.provider.trim().toLowerCase()
  const cleanModel = params.modelName.trim()
  const cleanSecretName = params.secretName.trim()

  if (!isSupportedProvider(cleanProvider)) {
    return {
      success: false,
      error: `Provider "${params.provider}" tidak didukung runtime aktif (Invarian DB). Gunakan Google, Groq, atau Anthropic.`,
    }
  }
  if (!isAllowedSecretName(cleanSecretName)) {
    return {
      success: false,
      error: `Nama secret "${cleanSecretName}" tidak termasuk allowlist Vault AI.`,
    }
  }
  if (cleanModel.length < 2 || cleanModel.length > 100) {
    return { success: false, error: 'Nama model harus antara 2 hingga 100 karakter.' }
  }

  try {
    const { data, error } = await supabase.functions.invoke('admin-set-api-key', {
      body: {
        action: 'test_connection',
        provider: cleanProvider,
        model_name: cleanModel,
        secret_name: cleanSecretName,
        secret_value: params.secretValue?.trim() || undefined,
      },
    })

    if (error) {
      const msg = await extractFunctionErrorMessage(error, 'Gagal menghubungi model AI.')
      throw new Error(msg)
    }

    const res = data as {
      success?: boolean
      error?: string
      latency_ms?: number
      output?: string
      tokens_used?: number
      provider?: string
      model_name?: string
    } | null

    if (!res?.success) {
      throw new Error(res?.error || 'Gagal menghubungi model AI.')
    }

    return {
      success: true,
      latency_ms: res.latency_ms,
      output: res.output,
      tokens_used: res.tokens_used,
      provider: res.provider,
      model_name: res.model_name,
    }
  } catch (err) {
    console.error('[modelsService] testModelConnection error:', err)
    return {
      success: false,
      error: sanitizeAdminError(err, 'Gagal menghubungi model AI.'),
    }
  }
}

export async function activateModelConfig(
  config: ModelConfigRecord
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!isSupportedProvider(config.provider)) {
    return {
      ok: false,
      errorMessage: `Provider "${config.provider}" diblokir constraint DB dan tidak boleh diaktifkan kembali.`,
    }
  }

  try {
    const { error } = await supabase
      .from('model_configs')
      .update({ is_active: true })
      .eq('id', config.id)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[modelsService] activateModelConfig error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal mengaktifkan konfigurasi model.'),
    }
  }
}

export async function saveModelConfigAndVault(
  form: ModelFormState,
  featureSlug: string,
  baseParams: ModelParameters
): Promise<{ ok: boolean; errorMessage?: string; vaultSaved?: boolean }> {
  const cleanModel = form.modelName.trim()
  const cleanSecretName = form.secretName.trim()
  const cleanSecretValue = form.secretValue.trim()

  if (!form.featureId || featureSlug === 'universal_ai') {
    return { ok: false, errorMessage: 'Pilih fitur AI yang valid (selain universal_ai).' }
  }
  if (!isSupportedProvider(form.provider)) {
    return { ok: false, errorMessage: 'Provider AI yang dipilih tidak didukung.' }
  }
  if (cleanModel.length < 2 || cleanModel.length > 100) {
    return { ok: false, errorMessage: 'Nama model harus 2 hingga 100 karakter.' }
  }
  if (!isAllowedSecretName(cleanSecretName)) {
    return {
      ok: false,
      errorMessage: `Nama secret Vault wajib salah satu dari: ${ALLOWED_MODEL_SECRET_NAMES.join(', ')}.`,
    }
  }
  if (cleanSecretValue && (cleanSecretValue.length < 8 || cleanSecretValue.length > 512)) {
    return { ok: false, errorMessage: 'Nilai API Key harus antara 8 hingga 512 karakter.' }
  }

  const builtParams = buildModelParametersPayload(form.provider, featureSlug, form, baseParams)
  if (!builtParams.ok) {
    return { ok: false, errorMessage: builtParams.errorMessage }
  }

  let vaultSaved = false
  try {
    if (cleanSecretValue) {
      const { data, error } = await supabase.functions.invoke('admin-set-api-key', {
        body: { secret_name: cleanSecretName, secret_value: cleanSecretValue },
      })
      if (error) {
        const msg = await extractFunctionErrorMessage(error, 'Gagal menyimpan secret ke Vault.')
        throw new Error(msg)
      }
      if (!(data as { success?: boolean; error?: string } | null)?.success) {
        throw new Error((data as { error?: string } | null)?.error || 'Gagal menulis Vault.')
      }
      vaultSaved = true
    }

    const { error: insertErr } = await supabase.from('model_configs').insert({
      feature_id: form.featureId,
      provider: form.provider,
      model_name: cleanModel,
      api_key_secret: cleanSecretName,
      parameters: builtParams.parameters,
      is_active: true,
    })

    if (insertErr) throw insertErr
    return { ok: true, vaultSaved }
  } catch (err) {
    console.error('[modelsService] saveModelConfigAndVault error:', err)
    const msg = sanitizeAdminError(err, 'Gagal menyimpan konfigurasi model.')
    return {
      ok: false,
      vaultSaved,
      errorMessage: vaultSaved
        ? `API key "${cleanSecretName}" telah terenkripsi di Vault, namun penyimpanan ke model_configs gagal (${msg}). Kosongkan input API Key lalu klik Simpan ulang.`
        : msg,
    }
  }
}
