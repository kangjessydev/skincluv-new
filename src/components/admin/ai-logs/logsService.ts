import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { parseTelemetryResponse } from './logDiagnostics'
import type { AiTelemetryResponse, FetchAiLogsParams, LogFeatureOption } from './types'

export async function fetchAiTelemetryLogs(
  params: FetchAiLogsParams
): Promise<AiTelemetryResponse> {
  const { data, error } = await supabase.rpc('admin_get_ai_request_logs', {
    p_limit: params.limit,
    p_offset: params.offset,
    p_status: params.status,
    p_feature_slug: params.featureSlug,
    p_search: params.search.trim() || null,
    p_include_background: params.includeBackground,
  })

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat log telemetri AI dari server.'))
  }

  return parseTelemetryResponse(data)
}

export async function fetchLogFilterFeatures(): Promise<LogFeatureOption[]> {
  const { data, error } = await supabase
    .from('ai_features')
    .select('slug, name')
    .neq('slug', 'universal_ai')
    .order('slug', { ascending: true })
    .limit(50)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat daftar fitur filter AI.'))
  }

  return (data ?? []).map((row) => ({
    slug: row.slug,
    name: row.name,
  }))
}
