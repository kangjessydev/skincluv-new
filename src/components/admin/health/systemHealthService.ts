import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  EMPTY_TELEMETRY_24H,
  INITIAL_HEALTH_SERVICES,
  type BackendServiceStatus,
  type HealthServiceId,
  type ServiceHealthItem,
  type SystemHealthProbeResponse,
  type Telemetry24h,
} from './types'

const VALID_SERVICE_IDS = new Set<HealthServiceId>([
  'supabase_db',
  'supabase_storage',
  'google_gemini',
  'tavily_search',
  'tripay_gateway',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function parseBackendStatus(value: unknown): BackendServiceStatus {
  if (
    value === 'operational' ||
    value === 'degraded' ||
    value === 'down' ||
    value === 'unconfigured'
  ) {
    return value
  }
  return 'down'
}

function parseCategory(value: unknown, fallback: ServiceHealthItem['category']) {
  if (
    value === 'database' ||
    value === 'storage' ||
    value === 'ai' ||
    value === 'search' ||
    value === 'payment'
  ) {
    return value
  }
  return fallback
}

function parseServiceResult(raw: unknown): ServiceHealthItem | null {
  if (!isRecord(raw)) return null
  const idRaw = toStringOrNull(raw.id)
  if (!idRaw || !VALID_SERVICE_IDS.has(idRaw as HealthServiceId)) return null
  const id = idRaw as HealthServiceId
  const template = INITIAL_HEALTH_SERVICES.find((item) => item.id === id)
  if (!template) return null

  return {
    id,
    name: toStringOrNull(raw.name) ?? template.name,
    provider: toStringOrNull(raw.provider) ?? template.provider,
    category: parseCategory(raw.category, template.category),
    endpoint: toStringOrNull(raw.endpoint) ?? template.endpoint,
    status: parseBackendStatus(raw.status),
    latencyMs: toNumberOrNull(raw.latency_ms),
    lastChecked: toStringOrNull(raw.checked_at),
    probeMode: toStringOrNull(raw.probe_mode),
    message: toStringOrNull(raw.message),
    description: template.description,
    details: isRecord(raw.details) ? raw.details : undefined,
  }
}

function parseTelemetry24h(raw: unknown): Telemetry24h {
  if (!isRecord(raw)) return EMPTY_TELEMETRY_24H
  const latestRaw = isRecord(raw.latest_ai_log) ? raw.latest_ai_log : null
  return {
    window_hours: toNumber(raw.window_hours, 24),
    total_ai_calls: toNumber(raw.total_ai_calls, 0),
    success_calls: toNumber(raw.success_calls, 0),
    error_calls: toNumber(raw.error_calls, 0),
    rejected_no_face_calls: toNumber(raw.rejected_no_face_calls, 0),
    rejected_no_quota_calls: toNumber(raw.rejected_no_quota_calls, 0),
    success_rate: toNumberOrNull(raw.success_rate),
    avg_latency_ms: toNumber(raw.avg_latency_ms, 0),
    latest_ai_log: latestRaw
      ? {
          status: toStringOrNull(latestRaw.status) ?? 'unknown',
          latency_ms: toNumberOrNull(latestRaw.latency_ms),
          provider_id: toStringOrNull(latestRaw.provider_id),
          model_name: toStringOrNull(latestRaw.model_name),
          created_at: toStringOrNull(latestRaw.created_at) ?? '',
        }
      : null,
    paid_invoices_24h: toNumber(raw.paid_invoices_24h, 0),
    unpaid_invoices_24h: toNumber(raw.unpaid_invoices_24h, 0),
    active_models: toNumber(raw.active_models, 0),
    search_cache_entries: toNumber(raw.search_cache_entries, 0),
  }
}

async function extractInvokeErrorMessage(error: unknown): Promise<string> {
  if (typeof error === 'object' && error !== null && 'context' in error) {
    const ctx = (error as { context?: unknown }).context
    if (ctx instanceof Response) {
      if (ctx.status === 404) {
        return 'Edge Function admin-system-health belum dapat dijangkau (HTTP 404). Pastikan fungsi sudah di-deploy.'
      }
      try {
        const body = (await ctx.clone().json()) as { error?: unknown }
        if (typeof body.error === 'string' && body.error.trim()) {
          return sanitizeAdminError(new Error(body.error), body.error)
        }
      } catch {
        // Fallback to standard error message extraction
      }
    }
  }

  const msg = sanitizeAdminError(error, 'Gagal menghubungi Edge Function admin-system-health.')
  if (/failed to send a request|fetch|network|not found/i.test(msg)) {
    return 'Edge Function admin-system-health belum dapat dijangkau. Pastikan fungsi telah di-deploy ke Supabase.'
  }
  return msg
}

export async function invokeSystemHealthProbe(
  serviceId: 'all' | HealthServiceId
): Promise<SystemHealthProbeResponse> {
  const { data, error } = await supabase.functions.invoke('admin-system-health', {
    body: { service_id: serviceId },
  })

  if (error) {
    throw new Error(await extractInvokeErrorMessage(error))
  }

  if (!isRecord(data) || data.success !== true) {
    const errText = isRecord(data) ? toStringOrNull(data.error) : null
    throw new Error(errText || 'Respons probe admin-system-health tidak valid.')
  }

  const services: ServiceHealthItem[] = Array.isArray(data.services)
    ? data.services.map(parseServiceResult).filter((s): s is ServiceHealthItem => s !== null)
    : []

  return {
    checked_at: toStringOrNull(data.checked_at) ?? new Date().toISOString(),
    services,
    telemetry_24h: parseTelemetry24h(data.telemetry_24h),
  }
}

export function formatServiceDetailsSummary(service: ServiceHealthItem): string[] {
  const d = service.details
  if (!d) return []
  const pills: string[] = []

  if (typeof d.active_model === 'string' && d.active_model) {
    pills.push(`Model: ${d.active_model}`)
  }
  if (typeof d.mode === 'string' && d.mode) {
    pills.push(`Mode: ${d.mode}`)
  }
  if (typeof d.channel_count === 'number') {
    pills.push(`${d.channel_count} channel`)
  }
  if (typeof d.http_status === 'number') {
    pills.push(`HTTP ${d.http_status}`)
  }
  if (typeof d.active_features_count === 'number') {
    pills.push(`${d.active_features_count} fitur DB`)
  }
  if (typeof d.face_images_public === 'boolean') {
    pills.push(d.face_images_public ? 'face-images: PUBLIK!' : 'face-images: privat')
  }
  if (typeof d.app_releases_ready === 'boolean') {
    pills.push(d.app_releases_ready ? 'app-releases: siap' : 'app-releases: belum ada')
  }
  if (typeof d.secret_name === 'string' && d.secret_name) {
    pills.push(`Secret: ${d.secret_name}`)
  }

  return pills
}
