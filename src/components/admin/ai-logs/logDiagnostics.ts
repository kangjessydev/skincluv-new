import type {
  AiTelemetryDiagnostics,
  AiTelemetryLogItem,
  AiTelemetryResponse,
  AiTelemetrySummary,
  BackgroundEnrichmentItem,
  ErrorDiagnostics,
  LogJobTag,
} from './types'

// Kurs referensi tampilan estimasi IDR (nilai USD aktual tetap ditampilkan di sampingnya)
export const ESTIMATED_USD_TO_IDR = 16000

const EMPTY_SUMMARY: AiTelemetrySummary = {
  total_matching: 0,
  success_count: 0,
  error_count: 0,
  avg_latency_ms: 0,
  total_tokens: 0,
  total_input_tokens: 0,
  total_output_tokens: 0,
  total_cost_usd: 0,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  return toNullableNumber(value) ?? fallback
}

function parseEnrichments(raw: unknown): BackgroundEnrichmentItem[] {
  if (!Array.isArray(raw)) return []
  const items: BackgroundEnrichmentItem[] = []
  for (const entry of raw) {
    if (!isRecord(entry)) continue
    items.push({
      name: toNullableString(entry.name) ?? 'Bahan tanpa nama',
      category: toNullableString(entry.category),
      safety_rating: toNullableString(entry.safety_rating),
      tokens_used: toNullableNumber(entry.tokens_used),
      latency_ms: toNullableNumber(entry.latency_ms),
    })
  }
  return items
}

function parseDiagnostics(raw: unknown): AiTelemetryDiagnostics {
  if (!isRecord(raw)) {
    return {
      error_code: null,
      credit_status: null,
      http_status: null,
      provider_code: null,
      model_used: null,
      provider_message: null,
      background_enrichments: [],
    }
  }
  const httpRaw = raw.http_status
  const httpStr =
    typeof httpRaw === 'string'
      ? httpRaw
      : typeof httpRaw === 'number' && Number.isFinite(httpRaw)
        ? String(httpRaw)
        : null
  return {
    error_code: toNullableString(raw.error_code),
    credit_status: toNullableString(raw.credit_status),
    http_status: httpStr,
    provider_code: toNullableString(raw.provider_code),
    model_used: toNullableString(raw.model_used),
    provider_message: toNullableString(raw.provider_message),
    background_enrichments: parseEnrichments(raw.background_enrichments),
  }
}

function parseJobTag(value: unknown): LogJobTag {
  if (value === 'background' || value === 'admin_probe') return value
  return 'user_request'
}

function parseLogItem(raw: unknown): AiTelemetryLogItem | null {
  if (!isRecord(raw)) return null
  const id = toNullableString(raw.id)
  if (!id) return null
  return {
    id,
    feature_id: toNullableString(raw.feature_id),
    feature_slug: toNullableString(raw.feature_slug),
    feature_name: toNullableString(raw.feature_name),
    prompt_version_id: toNullableString(raw.prompt_version_id),
    prompt_version: toNullableNumber(raw.prompt_version),
    model_config_id: toNullableString(raw.model_config_id),
    model_provider: toNullableString(raw.model_provider),
    model_name: toNullableString(raw.model_name),
    provider_id: toNullableString(raw.provider_id),
    tokens_used: toNullableNumber(raw.tokens_used),
    input_tokens: toNullableNumber(raw.input_tokens),
    output_tokens: toNullableNumber(raw.output_tokens),
    latency_ms: toNullableNumber(raw.latency_ms),
    cost_usd: toNullableNumber(raw.cost_usd),
    status: toNullableString(raw.status) ?? 'error',
    feedback: toNullableNumber(raw.feedback),
    is_background_job: Boolean(raw.is_background_job),
    job_tag: parseJobTag(raw.job_tag),
    diagnostics: parseDiagnostics(raw.diagnostics),
    created_at: toNullableString(raw.created_at) ?? '',
  }
}

export function parseTelemetryResponse(raw: unknown): AiTelemetryResponse {
  if (!isRecord(raw)) {
    return { items: [], total_count: 0, limit: 50, offset: 0, summary: EMPTY_SUMMARY }
  }
  const items: AiTelemetryLogItem[] = Array.isArray(raw.items)
    ? raw.items.map(parseLogItem).filter((item): item is AiTelemetryLogItem => item !== null)
    : []
  const sumRaw = isRecord(raw.summary) ? raw.summary : {}
  return {
    items,
    total_count: toFiniteNumber(raw.total_count, 0),
    limit: toFiniteNumber(raw.limit, 50),
    offset: toFiniteNumber(raw.offset, 0),
    summary: {
      total_matching: toFiniteNumber(sumRaw.total_matching, 0),
      success_count: toFiniteNumber(sumRaw.success_count, 0),
      error_count: toFiniteNumber(sumRaw.error_count, 0),
      avg_latency_ms: toFiniteNumber(sumRaw.avg_latency_ms, 0),
      total_tokens: toFiniteNumber(sumRaw.total_tokens, 0),
      total_input_tokens: toFiniteNumber(sumRaw.total_input_tokens, 0),
      total_output_tokens: toFiniteNumber(sumRaw.total_output_tokens, 0),
      total_cost_usd: toFiniteNumber(sumRaw.total_cost_usd, 0),
    },
  }
}

export function getLogStatusMeta(status: string): { label: string; badgeClass: string } {
  switch (status) {
    case 'success':
      return { label: 'Sukses', badgeClass: 'is-success' }
    case 'error':
      return { label: 'Error', badgeClass: 'is-danger' }
    case 'rejected_no_face':
      return { label: 'Bukan Wajah', badgeClass: 'is-warning' }
    case 'rejected_no_quota':
      return { label: 'Kuota / Credits', badgeClass: 'is-neutral' }
    default:
      return { label: status, badgeClass: 'is-neutral' }
  }
}

export function parseLogDiagnostics(log: AiTelemetryLogItem): ErrorDiagnostics | null {
  if (log.status !== 'error') return null
  const diag = log.diagnostics
  const errorCode = diag.error_code ?? 'AI_SERVICE_ERROR'
  const parsedHttp = diag.http_status ? Number(diag.http_status) : NaN
  const httpStatus = Number.isFinite(parsedHttp)
    ? parsedHttp
    : errorCode === 'AI_REQUEST_TIMEOUT'
      ? 504
      : 500
  const creditStatus = diag.credit_status ?? 'RELEASED'
  const modelAttempted =
    diag.model_used || log.model_name || log.provider_id || 'Gemini Flash'

  let label = '500 Gangguan Layanan'
  let badgeClass = 'is-danger'
  let recommendation = 'Periksa kuota API key, konfigurasi model di /admin/models, dan status server penyedia AI.'

  if (httpStatus === 503 || diag.provider_code === 'UNAVAILABLE' || errorCode === 'AI_TEMPORARILY_UNAVAILABLE') {
    label = '503 Antrean Padat (High Demand)'
    badgeClass = 'is-warning'
    recommendation =
      'Penyedia AI mengalami lonjakan trafik antrean sementara. Pastikan konfigurasi failover atau API key berbayar aktif di /admin/models.'
  } else if (httpStatus === 429 || diag.provider_code === 'RESOURCE_EXHAUSTED' || errorCode === 'AI_RATE_LIMITED') {
    label = '429 Batas Limit (Rate Limit RPM)'
    badgeClass = 'is-warning'
    recommendation =
      'Permintaan per menit (RPM) telah melampaui limit kuota API. Gunakan API key berbayar atau tinjau konfigurasi rate limit.'
  } else if (
    httpStatus === 504 ||
    errorCode === 'AI_REQUEST_TIMEOUT' ||
    (log.latency_ms !== null && log.latency_ms > 8500 && log.tokens_used === null)
  ) {
    label = '504 Timeout Pemrosesan'
    badgeClass = 'is-warning'
    recommendation =
      'Model membutuhkan waktu melebihi batas tunggu gateway saat memproses payload. Periksa ukuran input atau konfigurasi thinking_budget.'
  } else if (httpStatus === 400 || errorCode === 'AI_INVALID_REQUEST') {
    label = '400 Format Data Tidak Valid'
    badgeClass = 'is-danger'
    recommendation =
      'Input foto atau teks dari pengguna tidak valid atau gagal diparsing oleh penyedia AI.'
  } else if (errorCode === 'INSUFFICIENT_CREDITS') {
    label = '402 Credits Tidak Cukup'
    badgeClass = 'is-neutral'
    recommendation = 'Pengguna mencoba memanggil fitur AI tanpa saldo AI Credits / kuota yang mencukupi.'
  }

  let cleanedMsg = diag.provider_message ?? ''
  if (cleanedMsg.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(cleanedMsg) as { error?: { message?: unknown } }
      if (typeof parsed.error?.message === 'string' && parsed.error.message.trim()) {
        cleanedMsg = parsed.error.message
      }
    } catch {
      // Keep original truncated provider_message string
    }
  }

  return {
    code: errorCode,
    label,
    badgeClass,
    httpStatus,
    modelAttempted,
    creditStatus,
    details: cleanedMsg || 'Pesan error detail disembunyikan atau tidak dikirim penyedia.',
    recommendation,
  }
}
