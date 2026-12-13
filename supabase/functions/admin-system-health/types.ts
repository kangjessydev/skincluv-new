import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export type ServiceStatus = 'operational' | 'degraded' | 'down' | 'unconfigured'
export type HealthServiceId =
  | 'supabase_db'
  | 'supabase_storage'
  | 'google_gemini'
  | 'tavily_search'
  | 'tripay_gateway'

export interface Telemetry24h {
  window_hours: number
  total_ai_calls: number
  success_calls: number
  error_calls: number
  rejected_no_face_calls: number
  rejected_no_quota_calls: number
  success_rate: number | null
  avg_latency_ms: number
  latest_ai_log: {
    status: string
    latency_ms: number | null
    provider_id: string | null
    model_name: string | null
    created_at: string
  } | null
  paid_invoices_24h: number
  unpaid_invoices_24h: number
  active_models: number
  search_cache_entries: number
}

export interface ServiceProbeResult {
  id: HealthServiceId
  name: string
  provider: string
  category: 'database' | 'storage' | 'ai' | 'search' | 'payment'
  endpoint: string
  status: ServiceStatus
  latency_ms: number | null
  checked_at: string
  probe_mode: string
  message: string
  details?: Record<string, unknown>
}

export type ServiceSupabaseClient = ReturnType<typeof createClient>

export const PROBE_TIMEOUT_MS = 8_000

export async function resolveVaultOrEnvSecret(
  supabaseService: ServiceSupabaseClient,
  secretName: string
): Promise<string> {
  try {
    const { data, error } = await supabaseService.rpc('get_decrypted_secret', {
      secret_name: secretName,
    })
    if (!error && typeof data === 'string' && data.trim()) {
      return data.trim()
    }
  } catch {
    // Fallback to environment variable
  }
  const envVal =
    Deno.env.get(`AI_KEY_${secretName.toUpperCase()}`) ?? Deno.env.get(secretName.toUpperCase())
  return envVal ? envVal.trim() : ''
}

export function classifyHttpFailure(
  status: number,
  latency: number,
  serviceLabel: string
): { status: ServiceStatus; message: string } {
  if (status === 429 || status === 503) {
    return {
      status: 'degraded',
      message: `${serviceLabel} membatasi antrean sementara (HTTP ${status}, ${latency} ms)`,
    }
  }
  return {
    status: 'down',
    message: `${serviceLabel} mengembalikan HTTP ${status} (${latency} ms)`,
  }
}

export function isTimeoutError(err: unknown): boolean {
  return err instanceof Error && err.name === 'TimeoutError'
}
