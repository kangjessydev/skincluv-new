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
  const { data: cfg } = await supabaseService
    .from('model_configs')
    .select('api_key_secret, model_name')
    .eq('provider', 'google')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const secretName =
    typeof cfg?.api_key_secret === 'string' && cfg.api_key_secret
      ? cfg.api_key_secret
      : 'gemini_api_key'
  const activeModel =
    typeof cfg?.model_name === 'string' && cfg.model_name ? cfg.model_name : AI_ROUTER.DEFAULT_MODEL
  const apiKey = await resolveVaultOrEnvSecret(supabaseService, secretName)
  const base = {
    id: 'google_gemini' as const,
    name: 'Google Gemini Multimodal API',
    provider: 'Google AI Studio',
    category: 'ai' as const,
    endpoint: 'generativelanguage.googleapis.com/v1beta/models',
    checked_at: checkedAt,
    probe_mode: 'live_api_models',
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
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    const latency = Math.round(performance.now() - start)
    await res.body?.cancel()

    if (!res.ok) {
      const mapped = classifyHttpFailure(res.status, latency, 'Google Gemini API')
      return {
        ...base,
        status: mapped.status,
        latency_ms: latency,
        message: mapped.message,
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

export async function probeTavilySearch(
  supabaseService: ServiceSupabaseClient
): Promise<ServiceProbeResult> {
  const checkedAt = new Date().toISOString()
  const { data: providerData } = await supabaseService
    .from('search_providers')
    .select('name, display_name, api_key_secret, base_url')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .maybeSingle()

  const base = {
    id: 'tavily_search' as const,
    name: String(providerData?.display_name || 'Web Search API (Tavily)'),
    provider: providerData?.name ? String(providerData.name) : 'Tavily Search',
    category: 'search' as const,
    endpoint: 'api.tavily.com/usage',
    checked_at: checkedAt,
    probe_mode: 'live_api_usage',
  }

  if (!providerData) {
    return {
      ...base,
      status: 'unconfigured',
      latency_ms: null,
      message: 'Belum ada search provider aktif di konfigurasi search_providers.',
    }
  }

  const secretName = String(providerData.api_key_secret || 'tavily_api_key')
  const apiKey = await resolveVaultOrEnvSecret(supabaseService, secretName)
  if (!apiKey) {
    return {
      ...base,
      status: 'unconfigured',
      latency_ms: null,
      message: `API Key "${secretName}" belum tersedia di Vault.`,
      details: { secret_name: secretName },
    }
  }

  if (providerData.name !== 'tavily') {
    return {
      ...base,
      endpoint: String(providerData.base_url || ''),
      status: 'operational',
      latency_ms: null,
      probe_mode: 'key_configured',
      message: `Search provider aktif (${providerData.display_name}) terkonfigurasi di Vault.`,
    }
  }

  const start = performance.now()
  try {
    const res = await fetch('https://api.tavily.com/usage', {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    const latency = Math.round(performance.now() - start)
    await res.body?.cancel()

    if (res.status === 429) {
      return {
        ...base,
        status: 'degraded',
        latency_ms: latency,
        message: 'Endpoint /usage Tavily terkena rate limit sementara (10 req / 10 menit).',
        details: { http_status: res.status },
      }
    }

    if (!res.ok) {
      const mapped = classifyHttpFailure(res.status, latency, 'Tavily API')
      return {
        ...base,
        status: mapped.status,
        latency_ms: latency,
        message: mapped.message,
        details: { http_status: res.status },
      }
    }

    return {
      ...base,
      status: latency > 2500 ? 'degraded' : 'operational',
      latency_ms: latency,
      message: `Tavily Search API aktif (${latency} ms)`,
      details: { http_status: res.status },
    }
  } catch (err) {
    return {
      ...base,
      status: 'down',
      latency_ms: Math.round(performance.now() - start),
      message: isTimeoutError(err) ? 'Koneksi ke Tavily timeout (> 8 detik).' : 'Gagal menghubungi Tavily API.',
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
