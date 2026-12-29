import { AI_ROUTER } from '../_shared/aiPricing.ts'
import {
  PROBE_TIMEOUT_MS,
  classifyHttpFailure,
  isTimeoutError,
  resolveVaultOrEnvSecret,
  type ServiceProbeResult,
  type ServiceStatus,
  type ServiceSupabaseClient,
  type Telemetry24h,
} from './types.ts'

export async function probeGoogleGemini(
  supabaseService: ServiceSupabaseClient,
  telemetry: Telemetry24h
): Promise<ServiceProbeResult> {
  const checkedAt = new Date().toISOString()
  const secretName = 'gemini_api_key'
  const activeModel = AI_ROUTER.DEFAULT_MODEL
  const apiKey = await resolveVaultOrEnvSecret(supabaseService, secretName)
  const base = {
    id: 'google_gemini' as const,
    name: 'Google Gemini API',
    provider: 'Google AI Studio',
    category: 'ai' as const,
    endpoint: `generativelanguage.googleapis.com/v1beta/models/${activeModel}`,
    checked_at: checkedAt,
    probe_mode: 'live_api_model_metadata',
  }

  if (!apiKey) {
    return {
      ...base,
      status: 'unconfigured',
      latency_ms: null,
      message: 'API Key Google Gemini belum tersimpan di Vault.',
      details: { secret_name: secretName, active_model: activeModel },
    }
  }

  const start = performance.now()
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}`,
      {
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      }
    )
    const latency = Math.round(performance.now() - start)
    await res.body?.cancel()

    if (!res.ok) {
      const mapped = classifyHttpFailure(res.status, latency, 'Google Gemini API')
      return {
        ...base,
        status: mapped.status,
        latency_ms: latency,
        message:
          res.status === 404
            ? `Model "${activeModel}" tidak dapat diakses oleh API key ini (HTTP 404).`
            : mapped.message,
        details: { http_status: res.status, active_model: activeModel },
      }
    }

    const highErrorRate =
      telemetry.total_ai_calls >= 5 && telemetry.error_calls / telemetry.total_ai_calls > 0.5
    const status: ServiceStatus = highErrorRate || latency > 2500 ? 'degraded' : 'operational'
    return {
      ...base,
      status,
      latency_ms: latency,
      message: highErrorRate
        ? `API Gemini merespons 200 (${latency} ms), namun error 24 jam > 50%`
        : `Google Gemini API aktif (${latency} ms)`,
      details: {
        http_status: res.status,
        active_model: activeModel,
        error_calls_24h: telemetry.error_calls,
      },
    }
  } catch (err) {
    return {
      ...base,
      status: 'down',
      latency_ms: Math.round(performance.now() - start),
      message: isTimeoutError(err)
        ? 'Koneksi ke Google Gemini timeout (> 8 detik).'
        : 'Gagal menghubungi Google Gemini API.',
      details: { active_model: activeModel },
    }
  }
}

export async function probeTripayGateway(): Promise<ServiceProbeResult> {
  const checkedAt = new Date().toISOString()
  const apiKey = Deno.env.get('TRIPAY_API_KEY')?.trim() ?? ''
  const isSandbox = Deno.env.get('TRIPAY_SANDBOX') !== 'false'
  const mode = isSandbox ? 'sandbox' : 'production'
  const baseUrl = isSandbox ? 'https://tripay.co.id/api-sandbox' : 'https://tripay.co.id/api'
  const base = {
    id: 'tripay_gateway' as const,
    name: 'Tripay Payment Gateway',
    provider: 'PT Tripay Digital Indonesia',
    category: 'payment' as const,
    endpoint: `${baseUrl}/merchant/payment-channel`,
    checked_at: checkedAt,
    probe_mode: 'live_api_channels',
  }

  if (!apiKey) {
    return {
      ...base,
      status: 'unconfigured',
      latency_ms: null,
      message: 'Environment TRIPAY_API_KEY belum terkonfigurasi pada Edge Runtime.',
      details: { mode },
    }
  }

  const start = performance.now()
  try {
    const res = await fetch(`${baseUrl}/merchant/payment-channel`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    const latency = Math.round(performance.now() - start)
    const rawText = await res.text()

    if (!res.ok) {
      const mapped = classifyHttpFailure(res.status, latency, 'Tripay Gateway')
      return {
        ...base,
        status: mapped.status,
        latency_ms: latency,
        message: mapped.message,
        details: { mode, http_status: res.status },
      }
    }

    let channelCount = 0
    let apiSuccess = false
    try {
      const parsed = JSON.parse(rawText) as { success?: boolean; data?: unknown[] }
      apiSuccess = parsed.success === true
      channelCount = Array.isArray(parsed.data) ? parsed.data.length : 0
    } catch {
      apiSuccess = false
    }

    return {
      ...base,
      status: !apiSuccess || latency > 2500 ? 'degraded' : 'operational',
      latency_ms: latency,
      message: apiSuccess
        ? `Tripay (${isSandbox ? 'Sandbox' : 'Production'}) aktif dengan ${channelCount} channel (${latency} ms)`
        : 'Tripay mengembalikan respons JSON tidak valid.',
      details: { mode, channel_count: channelCount },
    }
  } catch (err) {
    return {
      ...base,
      status: 'down',
      latency_ms: Math.round(performance.now() - start),
      message: isTimeoutError(err) ? 'Koneksi ke Tripay timeout (> 8 detik).' : 'Gagal menghubungi Tripay API.',
      details: { mode },
    }
  }
}
