import type { ServiceProbeResult, ServiceStatus, ServiceSupabaseClient, Telemetry24h } from './types.ts'

export async function fetchTelemetry24h(
  supabaseService: ServiceSupabaseClient
): Promise<Telemetry24h> {
  const { data, error } = await supabaseService.rpc('admin_get_health_telemetry_24h')
  if (!error && data && typeof data === 'object') {
    return data as Telemetry24h
  }

  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [logsRes, paidRes, unpaidRes] = await Promise.all([
    supabaseService
      .from('ai_request_logs')
      .select('status, latency_ms, provider_id, created_at')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(1000),
    supabaseService
      .from('tripay_invoices')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PAID')
      .gte('updated_at', sinceIso),
    supabaseService
      .from('tripay_invoices')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'UNPAID')
      .gte('created_at', sinceIso),
  ])

  const rows = Array.isArray(logsRes.data) ? logsRes.data : []
  let successCalls = 0
  let errorCalls = 0
  let noFaceCalls = 0
  let noQuotaCalls = 0
  let latencySum = 0
  let latencyCount = 0

  for (const row of rows) {
    if (row.status === 'success') {
      successCalls++
      if (typeof row.latency_ms === 'number' && row.latency_ms > 0) {
        latencySum += row.latency_ms
        latencyCount++
      }
    } else if (row.status === 'error') {
      errorCalls++
    } else if (row.status === 'rejected_no_face') {
      noFaceCalls++
    } else if (row.status === 'rejected_no_quota') {
      noQuotaCalls++
    }
  }

  const totalCalls = rows.length
  const latest = rows[0]

  return {
    window_hours: 24,
    total_ai_calls: totalCalls,
    success_calls: successCalls,
    error_calls: errorCalls,
    rejected_no_face_calls: noFaceCalls,
    rejected_no_quota_calls: noQuotaCalls,
    success_rate: totalCalls > 0 ? Math.round((successCalls / totalCalls) * 1000) / 10 : null,
    avg_latency_ms: latencyCount > 0 ? Math.round(latencySum / latencyCount) : 0,
    latest_ai_log: latest
      ? {
          status: String(latest.status),
          latency_ms: typeof latest.latency_ms === 'number' ? latest.latency_ms : null,
          provider_id: typeof latest.provider_id === 'string' ? latest.provider_id : null,
          model_name: null,
          created_at: String(latest.created_at),
        }
      : null,
    paid_invoices_24h: paidRes.count ?? 0,
    unpaid_invoices_24h: unpaidRes.count ?? 0,
    active_models: 0,
    search_cache_entries: 0,
  }
}

export async function probeSupabaseDb(
  supabaseService: ServiceSupabaseClient
): Promise<ServiceProbeResult> {
  const start = performance.now()
  const checkedAt = new Date().toISOString()
  const { count, error } = await supabaseService
    .from('ai_features')
    .select('id', { count: 'exact', head: true })
  const latency = Math.round(performance.now() - start)

  if (error) {
    return {
      id: 'supabase_db',
      name: 'Supabase PostgreSQL DB',
      provider: 'Supabase Inc.',
      category: 'database',
      endpoint: 'PostgreSQL Connection Pooler',
      status: 'down',
      latency_ms: latency,
      checked_at: checkedAt,
      probe_mode: 'db_head_query',
      message: 'Gagal memverifikasi konektivitas basis data utama.',
    }
  }

  const status: ServiceStatus = latency > 1000 ? 'degraded' : 'operational'
  return {
    id: 'supabase_db',
    name: 'Supabase PostgreSQL DB',
    provider: 'Supabase Inc.',
    category: 'database',
    endpoint: 'PostgreSQL Connection Pooler',
    status,
    latency_ms: latency,
    checked_at: checkedAt,
    probe_mode: 'db_head_query',
    message: `PostgreSQL merespons dalam ${latency} ms`,
    details: { active_features_count: count ?? 0 },
  }
}

export async function probeSupabaseStorage(
  supabaseService: ServiceSupabaseClient
): Promise<ServiceProbeResult> {
  const start = performance.now()
  const checkedAt = new Date().toISOString()
  const [faceRes, releasesRes] = await Promise.all([
    supabaseService.storage.getBucket('face-images'),
    supabaseService.storage.getBucket('app-releases'),
  ])
  const latency = Math.round(performance.now() - start)

  if (faceRes.error || !faceRes.data) {
    return {
      id: 'supabase_storage',
      name: 'Cloud Storage Buckets',
      provider: 'Supabase Storage',
      category: 'storage',
      endpoint: 'Storage API (getBucket)',
      status: 'down',
      latency_ms: latency,
      checked_at: checkedAt,
      probe_mode: 'storage_get_bucket',
      message: 'Bucket face-images tidak ditemukan atau tidak dapat diakses.',
    }
  }

  const facePublic = Boolean(faceRes.data.public)
  const releasesReady = !releasesRes.error && Boolean(releasesRes.data)
  let status: ServiceStatus = latency > 1500 ? 'degraded' : 'operational'
  let message = `Storage buckets terverifikasi (${latency} ms)`

  if (facePublic) {
    status = 'degraded'
    message = 'Peringatan isolasi privasi: bucket face-images bertanda public'
  } else if (!releasesReady) {
    status = 'degraded'
    message = 'Bucket face-images privat siap; bucket app-releases belum tersedia'
  }

  return {
    id: 'supabase_storage',
    name: 'Cloud Storage Buckets',
    provider: 'Supabase Storage',
    category: 'storage',
    endpoint: 'Storage API (getBucket)',
    status,
    latency_ms: latency,
    checked_at: checkedAt,
    probe_mode: 'storage_get_bucket',
    message,
    details: { face_images_public: facePublic, app_releases_ready: releasesReady },
  }
}
