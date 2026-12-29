// src/utils/turnstile.ts
// Pure Cloudflare Turnstile configuration, action validation, and Supabase Auth option builders.

export const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export const TURNSTILE_ACTIONS = {
  SIGNUP: 'signup',
  LOGIN: 'login',
  FORGOT_PASSWORD: 'forgot-password',
  CONTACT: 'contact',
  COMPLIANCE_CHECK: 'compliance-check',
} as const

export type TurnstileAction = (typeof TURNSTILE_ACTIONS)[keyof typeof TURNSTILE_ACTIONS]
export type TurnstileAppearance = 'always' | 'execute' | 'interaction-only'

export const CAPTCHA_REQUIRED_MSG =
  'Tunggu sebentar ya, halaman sedang menyiapkan pengecekan. Coba klik sekali lagi.'
export const CAPTCHA_FAILED_MSG = 'Koneksi sempat terputus. Coba klik sekali lagi ya.'

export function getTurnstileSiteKey(overrideKey?: string): string {
  if (overrideKey !== undefined) return overrideKey.trim()
  const env = (import.meta as { env?: { VITE_TURNSTILE_SITE_KEY?: string } }).env
  return (env?.VITE_TURNSTILE_SITE_KEY ?? '').trim()
}

export function isTurnstileEnabled(overrideKey?: string): boolean {
  return getTurnstileSiteKey(overrideKey).length > 0
}

export function isValidTurnstileAction(action: string): boolean {
  return /^[a-zA-Z0-9_-]{1,32}$/.test(action)
}

export function buildAuthCaptchaOption(
  captchaToken: string | null | undefined
): { captchaToken: string } | Record<string, never> {
  if (typeof captchaToken !== 'string') return {}
  const trimmed = captchaToken.trim()
  return trimmed.length > 0 ? { captchaToken: trimmed } : {}
}

export function isCaptchaAuthError(message: string | undefined | null): boolean {
  if (typeof message !== 'string' || !message.trim()) return false
  return /captcha|turnstile/i.test(message)
}

export function isTurnstileUiError(message: string | null | undefined): boolean {
  if (typeof message !== 'string' || !message.trim()) return false
  return (
    message === CAPTCHA_REQUIRED_MSG ||
    message === CAPTCHA_FAILED_MSG ||
    /koneksi sempat terputus|menyiapkan pengecekan|halaman sempat kedaluwarsa|verifikasi keamanan|verifikasi kedaluwarsa|waktu verifikasi habis/i.test(
      message
    )
  )
}
