export type BackendServiceStatus = 'operational' | 'degraded' | 'down' | 'unconfigured'

export type ServiceDisplayStatus = BackendServiceStatus | 'testing'

export type HealthServiceId =
  | 'supabase_db'
  | 'supabase_storage'
  | 'google_gemini'
  | 'tavily_search'
  | 'tripay_gateway'

export interface ServiceHealthItem {
  id: HealthServiceId
  name: string
  provider: string
  category: 'database' | 'storage' | 'ai' | 'search' | 'payment'
  endpoint: string
  status: ServiceDisplayStatus
  latencyMs: number | null
  lastChecked: string | null
  probeMode: string | null
  message: string | null
  description: string
  details?: Record<string, unknown>
}

export interface LatestAiLogTelemetry {
  status: string
  latency_ms: number | null
  provider_id: string | null
  model_name: string | null
  created_at: string
}

export interface Telemetry24h {
  window_hours: number
  total_ai_calls: number
  success_calls: number
  error_calls: number
  rejected_no_face_calls: number
  rejected_no_quota_calls: number
  success_rate: number | null
  avg_latency_ms: number
  latest_ai_log: LatestAiLogTelemetry | null
  paid_invoices_24h: number
  unpaid_invoices_24h: number
  active_models: number
  search_cache_entries: number
}

export interface SystemHealthProbeResponse {
  checked_at: string
  services: ServiceHealthItem[]
  telemetry_24h: Telemetry24h
}

export interface DiagnosticLogEntry {
  id: string
  time: string
  message: string
  type: 'info' | 'success' | 'warn' | 'error'
}

export const EMPTY_TELEMETRY_24H: Telemetry24h = {
  window_hours: 24,
  total_ai_calls: 0,
  success_calls: 0,
  error_calls: 0,
  rejected_no_face_calls: 0,
  rejected_no_quota_calls: 0,
  success_rate: null,
  avg_latency_ms: 0,
  latest_ai_log: null,
  paid_invoices_24h: 0,
  unpaid_invoices_24h: 0,
  active_models: 0,
  search_cache_entries: 0,
}

export const INITIAL_HEALTH_SERVICES: ServiceHealthItem[] = [
  {
    id: 'supabase_db',
    name: 'Supabase PostgreSQL DB',
    provider: 'Supabase Inc.',
    category: 'database',
    endpoint: 'PostgreSQL Connection Pooler',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Basis data relasional utama, kebijakan Row Level Security (RLS), dan Stored Procedures atomik.',
  },
  {
    id: 'supabase_storage',
    name: 'Cloud Storage Buckets',
    provider: 'Supabase Storage',
    category: 'storage',
    endpoint: 'Storage API (getBucket)',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Verifikasi server-side status bucket privat face-images dan ketersediaan bucket app-releases.',
  },
  {
    id: 'google_gemini',
    name: 'Google Gemini Multimodal API',
    provider: 'Google AI Studio',
    category: 'ai',
    endpoint: 'generativelanguage.googleapis.com/v1beta/models',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Model inferensi aktif untuk pemetaan kulit, validasi gambar, dan pemindaian komposisi bahan.',
  },
  {
    id: 'tavily_search',
    name: 'Web Search API (Tavily)',
    provider: 'Tavily Search',
    category: 'search',
    endpoint: 'api.tavily.com/usage',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Mesin pencarian web tepercaya untuk verifikasi referensi bahan skincare & respons Skinsistant AI.',
  },
  {
    id: 'tripay_gateway',
    name: 'Tripay Payment Gateway',
    provider: 'PT Tripay Digital Indonesia',
    category: 'payment',
    endpoint: 'tripay.co.id/api/merchant/payment-channel',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Gerbang pembayaran agregator QRIS, Virtual Account, dan verifikasi faktur otomatis.',
  },
]
