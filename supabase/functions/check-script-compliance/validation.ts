// check-script-compliance/validation.ts
// Pure Deno-free payload validation, limits, WIB period keys & DTO types for Vitest.

export const MAX_SCRIPT_CHARS = 5000
export const MAX_INCI_CHARS = 3000
export const MAX_REWRITE_CHARS = 3000
export const MAX_PRODUCT_QUERY_CHARS = 160
export const MAX_CAPTCHA_TOKEN_CHARS = 2048

export const PUBLIC_DAILY_LIMIT = 3
export const PAID_DAILY_CHECK_LIMIT = 100
export const AUTH_CHECK_BURST_PER_MIN = 20
export const SAFE_REWRITE_MONTHLY_LIMIT = 3
export const COMPLY_REWRITE_MONTHLY_LIMIT = 100
export const BRAND_SUITE_REWRITE_MONTHLY_LIMIT = 300
export const MAX_SAFE_REWRITE_MONTHLY_LIMIT = 500
export const SAFE_REWRITE_BURST_PER_MIN = 10

export const COMPLIANCE_DISCLAIMER_ID =
  'Alat bantu pengecekan edukatif berbasis referensi regulasi, bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform.'

export const COMPLIANCE_TURNSTILE_ACTION = 'compliance-check'

export type ComplianceMode = 'check_script' | 'check_inci' | 'rewrite_safe'
export type ComplianceCategory =
  | 'bpom_overclaim'
  | 'bpom_ingredient_limit'
  | 'tiktok_ahr'
  | 'halal_claim'
export type ComplianceSeverity = 'high' | 'medium'

export interface ComplianceFinding {
  rule_id: string
  matched_snippet: string
  category: ComplianceCategory
  severity: ComplianceSeverity
  regulation_ref: string
  reason_id: string
  safe_alternative_id: string
}

export interface QuotaMeta {
  allowed: boolean
  current_count: number
  remaining: number
  limit_value: number
  period: 'daily' | 'monthly'
}

export type ValidatedComplianceRequest =
  | { mode: 'check_script'; text: string; captchaToken: string | null }
  | { mode: 'check_inci'; inciText: string; productQuery: string; captchaToken: string | null }
  | { mode: 'rewrite_safe'; text: string }

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g
const UNSAFE_QUERY_CHARS_RE = /[^a-zA-Z0-9\s\-+./&]/g

export function normalizeComplianceText(raw: string): string {
  return raw.normalize('NFKC').replace(ZERO_WIDTH_RE, '').trim()
}

export function sanitizeProductSearchQuery(raw: string): string {
  return normalizeComplianceText(raw)
    .replace(UNSAFE_QUERY_CHARS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PRODUCT_QUERY_CHARS)
}

export function resolveSafeRewriteMonthlyLimit(
  tierSlug?: string | null,
  tierFeatures?: Record<string, unknown> | null
): number {
  const configured = tierFeatures?.safe_rewrite_monthly_limit
  if (typeof configured === 'number' && Number.isInteger(configured) && configured >= 1) {
    return Math.min(Math.max(configured, SAFE_REWRITE_MONTHLY_LIMIT), MAX_SAFE_REWRITE_MONTHLY_LIMIT)
  }
  const normalized = String(tierSlug ?? '').trim().toLowerCase()
  if (normalized === 'brand_suite_monthly') return BRAND_SUITE_REWRITE_MONTHLY_LIMIT
  if (normalized === 'comply_monthly') return COMPLY_REWRITE_MONTHLY_LIMIT
  return SAFE_REWRITE_MONTHLY_LIMIT
}

export function resolveDailyCheckLimit(tierSlug?: string | null): number {
  const normalized = String(tierSlug ?? '').trim().toLowerCase()
  if (normalized === 'brand_suite_monthly' || normalized === 'comply_monthly') {
    return PAID_DAILY_CHECK_LIMIT
  }
  return PUBLIC_DAILY_LIMIT
}

export function shouldRequireTurnstile(params: {
  isAuthenticated: boolean
  hasTurnstileSecret: boolean
  allowUnprotectedDev: boolean
}): boolean {
  if (params.isAuthenticated) return false
  return params.hasTurnstileSecret || !params.allowUnprotectedDev
}

export function validateComplianceRequest(
  raw: unknown,
  options?: { requireCaptchaForPublic?: boolean }
): { ok: true; data: ValidatedComplianceRequest } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Format permintaan tidak dapat dibaca. Muat ulang halaman lalu coba lagi ya.' }
  }

  const requireCaptcha = options?.requireCaptchaForPublic !== false
  const obj = raw as Record<string, unknown>
  const mode = typeof obj.mode === 'string' ? obj.mode.trim() : ''

  if (mode === 'rewrite_safe') {
    const rawText = typeof obj.text === 'string' ? normalizeComplianceText(obj.text) : ''
    if (!rawText) {
      return { ok: false, error: 'Tempel naskah dulu ya sebelum ditulis ulang.' }
    }
    if (rawText.length > MAX_REWRITE_CHARS) {
      return {
        ok: false,
        error: `Panjang naskah untuk Tulis Ulang Aman maksimal ${MAX_REWRITE_CHARS.toLocaleString('id-ID')} karakter.`,
      }
    }
    return { ok: true, data: { mode: 'rewrite_safe', text: rawText } }
  }

  if (mode !== 'check_script' && mode !== 'check_inci') {
    return { ok: false, error: 'Pilihan pemeriksaan tidak dikenali. Muat ulang halaman lalu coba lagi ya.' }
  }

  const hasCaptchaField = obj.captcha_token !== undefined
  const rawToken = typeof obj.captcha_token === 'string' ? obj.captcha_token.trim() : ''
  if (requireCaptcha) {
    if (typeof obj.captcha_token !== 'string' || rawToken.length === 0) {
      return { ok: false, error: 'Koneksi sempat terputus. Coba klik sekali lagi ya.' }
    }
  } else if (hasCaptchaField && (typeof obj.captcha_token !== 'string' || rawToken.length === 0)) {
    return { ok: false, error: 'Koneksi sempat terputus. Coba klik sekali lagi ya.' }
  }
  if (rawToken.length > MAX_CAPTCHA_TOKEN_CHARS) {
    return { ok: false, error: 'Verifikasi halaman belum terbaca. Coba klik sekali lagi ya.' }
  }

  const captchaToken = rawToken.length > 0 ? rawToken : null

  if (mode === 'check_script') {
    const text = typeof obj.text === 'string' ? normalizeComplianceText(obj.text) : ''
    if (!text) {
      return { ok: false, error: 'Tempel skrip LIVE, caption, atau deskripsi produk dulu ya.' }
    }
    if (text.length > MAX_SCRIPT_CHARS) {
      return {
        ok: false,
        error: `Panjang naskah maksimal ${MAX_SCRIPT_CHARS.toLocaleString('id-ID')} karakter.`,
      }
    }
    return { ok: true, data: { mode: 'check_script', text, captchaToken } }
  }

  const inciRaw = typeof obj.inci_text === 'string' ? normalizeComplianceText(obj.inci_text) : ''
  if (inciRaw.length > MAX_INCI_CHARS) {
    return {
      ok: false,
      error: `Daftar bahan terlalu panjang (maksimal ${MAX_INCI_CHARS.toLocaleString('id-ID')} karakter).`,
    }
  }

  const productQuery =
    typeof obj.product_query === 'string' ? sanitizeProductSearchQuery(obj.product_query) : ''

  if (!inciRaw && productQuery.length < 2) {
    return { ok: false, error: 'Ketik nama produk (min. 2 huruf) atau tempel daftar bahan skincare dulu ya.' }
  }

  return { ok: true, data: { mode: 'check_inci', inciText: inciRaw, productQuery, captchaToken } }
}

const WIB_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function getWibDateKey(now: Date = new Date()): string {
  const parts = WIB_FORMATTER.formatToParts(now)
  const map: Record<string, string> = {}
  for (const p of parts) {
    if (p.type === 'year' || p.type === 'month' || p.type === 'day') map[p.type] = p.value
  }
  return `${map.year ?? '1970'}-${map.month ?? '01'}-${map.day ?? '01'}`
}

export function getWibMonthKey(now: Date = new Date()): string {
  return getWibDateKey(now).slice(0, 7)
}

export function buildPublicClientHashSource(
  clientIp: string | null,
  userAgent: string | null,
  wibDateKey: string
): string {
  const safeIp = (clientIp ?? 'unknown').trim().toLowerCase()
  const safeUa = (userAgent ?? 'unknown').trim().slice(0, 200)
  return `${safeIp}|${safeUa}|${wibDateKey}`
}

export function buildDailyUserQuotaKey(userId: string, wibDateKey: string): string {
  return `user:${userId.trim().toLowerCase()}:${wibDateKey}`
}

export function buildMonthlyUserQuotaKey(userId: string, wibMonthKey: string): string {
  return `user:${userId.trim().toLowerCase()}:${wibMonthKey}`
}

export function summarizeFindings(findings: ComplianceFinding[]): {
  high_count: number
  medium_count: number
  total_findings: number
} {
  let highCount = 0
  let mediumCount = 0
  for (const f of findings) {
    if (f.severity === 'high') highCount += 1
    else mediumCount += 1
  }
  return { high_count: highCount, medium_count: mediumCount, total_findings: findings.length }
}
