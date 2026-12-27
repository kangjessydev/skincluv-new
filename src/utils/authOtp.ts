// src/utils/authOtp.ts
// Pure helpers for adaptive 6-8 digit OTP, email normalization, Google OAuth gating, and honest Auth error mapping.

import { CAPTCHA_FAILED_MSG, isCaptchaAuthError } from '@/utils/turnstile'

export const OTP_MIN_LENGTH = 6
export const OTP_MAX_LENGTH = 8
export const RESEND_COOLDOWN_SECONDS = 60

export const OTP_INBOX_HINT =
  'Periksa folder Inbox, Promosi, atau Spam jika kode belum masuk dalam 1 menit.'

export function sanitizeOtpInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, OTP_MAX_LENGTH)
}

export function isValidOtpCode(code: string): boolean {
  const digitsOnly = code.replace(/\D/g, '')
  return digitsOnly.length >= OTP_MIN_LENGTH && digitsOnly.length <= OTP_MAX_LENGTH
}

export function normalizeAuthEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidAuthEmail(raw: string): boolean {
  const clean = normalizeAuthEmail(raw)
  return clean.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
}

export function isGoogleOAuthEnabled(overrideFlag?: string): boolean {
  if (overrideFlag !== undefined) return overrideFlag === 'true'
  const env = (import.meta as { env?: { VITE_ENABLE_GOOGLE_OAUTH?: string } }).env
  return env?.VITE_ENABLE_GOOGLE_OAUTH === 'true'
}

export function isAlreadyRegisteredError(message: string | undefined | null): boolean {
  const lower = (message ?? '').toLowerCase()
  return (
    lower.includes('already registered') ||
    lower.includes('already exists') ||
    lower.includes('already been registered')
  )
}

export function mapSignupErrorMessage(
  message: string | undefined | null,
  status?: number
): string {
  const raw = (message ?? '').trim()
  const lower = raw.toLowerCase()

  if (isCaptchaAuthError(raw)) {
    return CAPTCHA_FAILED_MSG
  }
  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many') ||
    lower.includes('security purposes') ||
    lower.includes('over_email_send_rate_limit')
  ) {
    return 'Terlalu cepat mengirim permintaan. Tunggu 60 detik lalu coba lagi.'
  }
  if (
    (typeof status === 'number' && status >= 500) ||
    lower.includes('error sending confirmation') ||
    lower.includes('sending email') ||
    lower.includes('smtp') ||
    lower.includes('unexpected_failure') ||
    lower.includes('internal server')
  ) {
    return 'Layanan email verifikasi sedang mengalami gangguan sementara (server 500). Coba lagi beberapa saat nanti atau hubungi tim dukungan.'
  }
  if (lower.includes('weak password') || lower.includes('password should be')) {
    return 'Password terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.'
  }
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) {
    return 'Format alamat email tidak valid. Periksa kembali penulisan email Anda.'
  }
  return raw
    ? `Gagal mendaftar akun: ${raw}`
    : 'Gagal mendaftar akun. Periksa kembali data Anda dan coba lagi.'
}

export function mapOtpSendErrorMessage(
  message: string | undefined | null,
  status: number | undefined,
  allowCreateUser: boolean
): string {
  const raw = (message ?? '').trim()
  const lower = raw.toLowerCase()

  if (isCaptchaAuthError(raw)) {
    return CAPTCHA_FAILED_MSG
  }
  if (!allowCreateUser && lower.includes('signups not allowed')) {
    return 'Email ini belum terdaftar sebagai akun internal Skincluv. Hubungi Super Admin untuk aktivasi akses.'
  }
  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many') ||
    lower.includes('security purposes') ||
    lower.includes('over_email_send_rate_limit')
  ) {
    return 'Terlalu cepat meminta kode. Tunggu 60 detik lalu coba kirim ulang.'
  }
  if (
    (typeof status === 'number' && status >= 500) ||
    lower.includes('error sending') ||
    lower.includes('smtp') ||
    lower.includes('unexpected_failure')
  ) {
    return 'Layanan pengiriman email OTP sedang mengalami gangguan sementara (server 500). Coba lagi beberapa saat nanti.'
  }
  return raw ? `Gagal mengirim kode OTP: ${raw}` : 'Gagal mengirim kode OTP.'
}
