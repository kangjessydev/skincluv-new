export type BackendServiceStatus = 'operational' | 'degraded' | 'down' | 'unconfigured'

export type ServiceDisplayStatus = BackendServiceStatus | 'testing'

export type HealthServiceId =
  | 'supabase_db'
  | 'google_gemini'
  | 'tripay_gateway'

export interface ServiceHealthItem {
  id: HealthServiceId
  name: string
  provider: string
  category: 'database' | 'ai' | 'payment'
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
  success_rate: number | null
  avg_latency_ms: number
  latest_ai_log: LatestAiLogTelemetry | null
  paid_invoices_24h: number
  unpaid_invoices_24h: number
  active_models: number
}

export interface SystemHealthProbeResponse {
  checked_at: string
  services: ServiceHealthItem[]
  telemetry_24h: Telemetry24h
}

export const EMPTY_TELEMETRY_24H: Telemetry24h = {
  window_hours: 24,
  total_ai_calls: 0,
  success_calls: 0,
  error_calls: 0,
  success_rate: null,
  avg_latency_ms: 0,
  latest_ai_log: null,
  paid_invoices_24h: 0,
  unpaid_invoices_24h: 0,
  active_models: 0,
}

export const INITIAL_HEALTH_SERVICES: ServiceHealthItem[] = [
  {
    id: 'supabase_db',
    name: 'Supabase DB',
    provider: 'Supabase PostgreSQL',
    category: 'database',
    endpoint: 'PostgreSQL Connection Pooler',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Basis data utama aturan kepatuhan, kamus INCI, hosted widget, dan langganan.',
  },
  {
    id: 'google_gemini',
    name: 'Google Gemini',
    provider: 'Google AI Studio',
    category: 'ai',
    endpoint: 'generativelanguage.googleapis.com/v1beta/models',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Mesin inferensi aktif untuk Tulis Ulang Aman (AI) pada naskah pemasaran kosmetik.',
  },
  {
    id: 'tripay_gateway',
    name: 'TriPay Gateway',
    provider: 'PT Tripay Digital Indonesia',
    category: 'payment',
    endpoint: 'tripay.co.id/api/merchant/payment-channel',
    status: 'testing',
    latencyMs: null,
    lastChecked: null,
    probeMode: null,
    message: null,
    description:
      'Gerbang pembayaran QRIS dan e-wallet untuk aktivasi paket prabayar 30 hari.',
  },
]
