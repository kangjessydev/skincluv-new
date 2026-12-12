// _shared/cors.ts
// Reusable Origin-allowlisted CORS headers and safe web redirect resolution for Edge Functions.

const DEFAULT_WEB_ORIGIN = (Deno.env.get('APP_BASE_URL') || 'https://skincluv.com').replace(/\/+$/, '')

const BUILTIN_ALLOWED_ORIGINS = [
  'https://skincluv.com',
  'https://www.skincluv.com',
  'https://app.skincluv.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
]

const LOCAL_DEV_WEB_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
])

function buildAllowedOrigins(): Set<string> {
  const extraOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  return new Set([
    ...BUILTIN_ALLOWED_ORIGINS,
    DEFAULT_WEB_ORIGIN,
    ...extraOrigins,
  ])
}

/**
 * @deprecated Use getCorsHeaders(req) — retained temporarily for invoke-ai until Batch 2B modularization.
 */
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

/**
 * Resolve CORS headers dynamically against the configured origin allowlist.
 */
export function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigins = buildAllowedOrigins()
  const reqOrigin = req.headers.get('origin')?.trim().replace(/\/+$/, '') ?? ''
  const allowOrigin = allowedOrigins.has(reqOrigin) ? reqOrigin : DEFAULT_WEB_ORIGIN

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

/**
 * Handle HTTP OPTIONS preflight using allowlisted CORS headers.
 */
export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) })
  }
  return null
}

/**
 * Resolve a safe HTTPS web origin (or localhost web origin in sandbox mode) for payment redirects.
 * Rejects Capacitor custom schemes and untrusted origins to prevent open redirects.
 */
export function resolveSafeWebOrigin(req: Request, allowLocalhost: boolean): string {
  const allowedOrigins = buildAllowedOrigins()
  const reqOrigin = req.headers.get('origin')?.trim().replace(/\/+$/, '') ?? ''

  if (!reqOrigin || !allowedOrigins.has(reqOrigin)) {
    return DEFAULT_WEB_ORIGIN
  }

  if (reqOrigin.startsWith('https://') && reqOrigin !== 'https://localhost') {
    return reqOrigin
  }

  if (allowLocalhost && LOCAL_DEV_WEB_ORIGINS.has(reqOrigin)) {
    return reqOrigin
  }

  return DEFAULT_WEB_ORIGIN
}
