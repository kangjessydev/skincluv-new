// _shared/turnstile.ts
// Shared Cloudflare Turnstile siteverify & client IP extraction helpers (Deno-free except fetch).

const SITEVERIFY_TIMEOUT_MS = 10_000

export const DEFAULT_ALLOWED_TURNSTILE_HOSTNAMES = [
  'skincluv.com',
  'www.skincluv.com',
  'app.skincluv.com',
]

export function verifyTurnstileSiteverifyPayload(
  result: unknown,
  expectedAction: string,
  allowedHostnames: Set<string>
): boolean {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    return false
  }
  if (allowedHostnames.size === 0) return false
  const rec = result as Record<string, unknown>
  if (rec.success !== true) return false
  if (rec.action !== expectedAction) return false
  if (typeof rec.hostname !== 'string') return false
  return allowedHostnames.has(rec.hostname.trim().toLowerCase())
}

export function parseAllowedTurnstileHostnames(envHostnamesRaw?: string): Set<string> {
  const parsed = (envHostnamesRaw ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
  return new Set(parsed.length > 0 ? parsed : DEFAULT_ALLOWED_TURNSTILE_HOSTNAMES)
}

export function extractClientIp(req: Request): string | null {
  return (
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    null
  )
}

export async function verifyTurnstileToken(params: {
  secret: string
  token: string
  expectedAction: string
  clientIp: string | null
  allowedHostnames: Set<string>
  logPrefix?: string
}): Promise<boolean> {
  const form = new URLSearchParams({
    secret: params.secret,
    response: params.token,
  })
  if (params.clientIp) {
    form.set('remoteip', params.clientIp)
  }

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
    })
    if (!res.ok) return false
    const result = await res.json()
    return verifyTurnstileSiteverifyPayload(result, params.expectedAction, params.allowedHostnames)
  } catch (err) {
    console.warn(`[${params.logPrefix ?? 'turnstile'}] Turnstile siteverify failed:`, err)
    return false
  }
}
