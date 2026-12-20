// submit-contact/validation.ts
// Pure payload validation & Cloudflare Turnstile siteverify response verifier (Deno-free for Vitest).

export const ALLOWED_CONTACT_CATEGORIES = new Set([
  'transaksi',
  'refund',
  'kuota',
  'privasi',
  'lainnya',
])

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UNSAFE_HTML_RE = /<\/?[a-z][^>]*>|javascript:/i

export interface ValidatedContactPayload {
  name: string
  email: string
  category: string
  message: string
  captchaToken: string | null
}

export function validateContactPayload(
  raw: unknown,
  options?: { requireCaptcha?: boolean }
): { ok: true; data: ValidatedContactPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Payload formulir tidak valid.' }
  }

  const requireCaptcha = options?.requireCaptcha !== false
  const obj = raw as Record<string, unknown>
  const name = typeof obj.name === 'string' ? obj.name.trim() : ''
  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : ''
  const category = typeof obj.category === 'string' ? obj.category.trim().toLowerCase() : ''
  const message = typeof obj.message === 'string' ? obj.message.trim() : ''
  const hasCaptchaField = obj.captcha_token !== undefined
  const rawToken = typeof obj.captcha_token === 'string' ? obj.captcha_token.trim() : ''

  if (name.length < 1 || name.length > 120) {
    return { ok: false, error: 'Nama panggilan wajib diisi (maksimal 120 karakter).' }
  }
  if (email.length < 3 || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Masukkan alamat email aktif yang valid.' }
  }
  if (!ALLOWED_CONTACT_CATEGORIES.has(category)) {
    return { ok: false, error: 'Kategori topik tidak valid.' }
  }
  if (message.length < 5 || message.length > 4000) {
    return { ok: false, error: 'Isi pesan minimal 5 karakter dan maksimal 4.000 karakter.' }
  }
  if (UNSAFE_HTML_RE.test(name) || UNSAFE_HTML_RE.test(message)) {
    return { ok: false, error: 'Isian formulir tidak boleh mengandung tag HTML atau skrip.' }
  }
  if (requireCaptcha) {
    if (typeof obj.captcha_token !== 'string' || rawToken.length === 0) {
      return { ok: false, error: 'Verifikasi keamanan (CAPTCHA) diperlukan.' }
    }
  } else if (hasCaptchaField && (typeof obj.captcha_token !== 'string' || rawToken.length === 0)) {
    return { ok: false, error: 'Verifikasi keamanan (CAPTCHA) diperlukan.' }
  }
  if (rawToken.length > 2048) {
    return { ok: false, error: 'Token verifikasi keamanan tidak valid.' }
  }

  return {
    ok: true,
    data: {
      name,
      email,
      category,
      message,
      captchaToken: rawToken.length > 0 ? rawToken : null,
    },
  }
}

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
