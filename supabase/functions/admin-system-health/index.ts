import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCors } from '../_shared/cors.ts'
import { fetchTelemetry24h, probeSupabaseDb, probeSupabaseStorage } from './infraProbes.ts'
import { probeGoogleGemini, probeTavilySearch, probeTripayGateway } from './externalProbes.ts'
import type { HealthServiceId, ServiceProbeResult } from './types.ts'

const ALLOWED_SERVICE_IDS = new Set<HealthServiceId>([
  'supabase_db',
  'supabase_storage',
  'google_gemini',
  'tavily_search',
  'tripay_gateway',
])

function jsonResponse(req: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    status,
  })
}

function jsonError(req: Request, message: string, status: number): Response {
  return jsonResponse(req, { success: false, error: message }, status)
}

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  if (req.method !== 'POST') {
    return jsonError(req, 'Method not allowed', 405)
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return jsonError(req, 'Unauthorized: missing auth header', 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser()
    if (userErr || !userData?.user) {
      return jsonError(req, 'Unauthorized: invalid session', 401)
    }

    const { data: canProbeSystem, error: roleErr } = await supabaseAuth.rpc('has_role', {
      p_role: 'tech_lead',
    })
    if (roleErr || canProbeSystem !== true) {
      return jsonError(req, 'Forbidden: hanya Tech Lead atau Super Admin yang berhak menjalankan diagnostik sistem', 403)
    }

    let rawServiceId = 'all'
    const rawBody = await req.text()
    if (rawBody.trim()) {
      let parsedBody: Record<string, unknown>
      try {
        parsedBody = JSON.parse(rawBody) as Record<string, unknown>
      } catch {
        return jsonError(req, 'Payload JSON tidak valid', 400)
      }
      if (parsedBody.service_id !== undefined && parsedBody.service_id !== null) {
        if (typeof parsedBody.service_id !== 'string') {
          return jsonError(req, 'service_id harus berupa string yang valid', 400)
        }
        rawServiceId = parsedBody.service_id.trim() || 'all'
      }
    }

    if (rawServiceId !== 'all' && !ALLOWED_SERVICE_IDS.has(rawServiceId as HealthServiceId)) {
      return jsonError(req, `service_id "${rawServiceId}" tidak dikenali`, 400)
    }

    const supabaseService = createClient(supabaseUrl, supabaseServiceKey)
    const telemetry = await fetchTelemetry24h(supabaseService)
    const targets: HealthServiceId[] =
      rawServiceId === 'all'
        ? ['supabase_db', 'supabase_storage', 'google_gemini', 'tavily_search', 'tripay_gateway']
        : [rawServiceId as HealthServiceId]

    const probes: Promise<ServiceProbeResult>[] = targets.map((id) => {
      switch (id) {
        case 'supabase_db':
          return probeSupabaseDb(supabaseService)
        case 'supabase_storage':
          return probeSupabaseStorage(supabaseService)
        case 'google_gemini':
          return probeGoogleGemini(supabaseService, telemetry)
        case 'tavily_search':
          return probeTavilySearch(supabaseService)
        case 'tripay_gateway':
          return probeTripayGateway()
      }
    })

    const services = await Promise.all(probes)

    return jsonResponse(
      req,
      {
        success: true,
        checked_at: new Date().toISOString(),
        services,
        telemetry_24h: telemetry,
      },
      200
    )
  } catch (err) {
    console.error('[admin-system-health] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan internal saat memeriksa kesehatan sistem.', 500)
  }
})
