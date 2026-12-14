export type LogStatusFilter =
  | 'all'
  | 'success'
  | 'error'
  | 'rejected_no_face'
  | 'rejected_no_quota'

export interface BackgroundEnrichmentItem {
  name: string
  category: string | null
  safety_rating: string | null
  tokens_used: number | null
  latency_ms: number | null
}

export interface AiTelemetryDiagnostics {
  error_code: string | null
  credit_status: string | null
  http_status: string | null
  provider_code: string | null
  model_used: string | null
  provider_message: string | null
  background_enrichments: BackgroundEnrichmentItem[]
}

export type LogJobTag = 'user_request' | 'background' | 'admin_probe'

export interface AiTelemetryLogItem {
  id: string
  feature_id: string | null
  feature_slug: string | null
  feature_name: string | null
  prompt_version_id: string | null
  prompt_version: number | null
  model_config_id: string | null
  model_provider: string | null
  model_name: string | null
  provider_id: string | null
  tokens_used: number | null
  input_tokens: number | null
  output_tokens: number | null
  latency_ms: number | null
  cost_usd: number | null
  status: string
  feedback: number | null
  is_background_job: boolean
  job_tag: LogJobTag
  diagnostics: AiTelemetryDiagnostics
  created_at: string
}

export interface AiTelemetrySummary {
  total_matching: number
  success_count: number
  error_count: number
  avg_latency_ms: number
  total_tokens: number
  total_input_tokens: number
  total_output_tokens: number
  total_cost_usd: number
}

export interface AiTelemetryResponse {
  items: AiTelemetryLogItem[]
  total_count: number
  limit: number
  offset: number
  summary: AiTelemetrySummary
}

export interface ErrorDiagnostics {
  code: string
  label: string
  badgeClass: string
  httpStatus: number | string
  modelAttempted: string
  creditStatus: string
  details: string
  recommendation: string
}

export interface LogFeatureOption {
  slug: string
  name: string
}

export interface FetchAiLogsParams {
  limit: number
  offset: number
  status: LogStatusFilter
  featureSlug: string
  search: string
  includeBackground: boolean
}
