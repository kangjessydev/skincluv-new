// src/utils/authOtp.ts
// Pure helpers for adaptive 6-8 digit email code verification, normalization, OAuth gating, and friendly Indonesian error mapping.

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

export function mapAuthErrorMessage(
  message: string | undefined | null,
  fallback = 'Sedang ada gangguan sebentar. Coba lagi ya.'
): string {
  const raw = (message ?? '').trim()
  const lower = raw.toLowerCase()
  if (!raw) return fallback

  if (isCaptchaAuthError(raw)) return CAPTCHA_FAILED_MSG
  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return 'Email atau kata sandi belum cocok. Periksa lagi ya.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum diverifikasi. Masuk pakai tab Kode Email atau cek kotak masukmu ya.'
  }
  if (
    lower.includes('token has expired') ||
    lower.includes('otp_expired') ||
    lower.includes('expired') ||
    lower.includes('invalid token') ||
    lower.includes('invalid otp')
  ) {
    return 'Kode atau tautan sudah kedaluwarsa atau belum cocok. Coba kirim ulang kode baru ya.'
  }
  if (lower.includes('same password') || lower.includes('different from the old password')) {
    return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya ya.'
  }
  if (lower.includes('weak password') || lower.includes('password should be')) {
    return 'Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka ya.'
  }
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) {
    return 'Format alamat email belum tepat. Coba periksa lagi penulisan emailmu.'
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many') ||
    lower.includes('security purposes') ||
    lower.includes('over_email_send_rate_limit')
  ) {
    return 'Sebentar ya, permintaan terlalu cepat. Tunggu 60 detik lalu coba lagi.'
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('load failed')) {
    return 'Koneksi internet sedang terganggu. Periksa jaringanmu lalu coba lagi ya.'
  }
  if (lower.includes('user not found')) {
    return 'Akun dengan email tersebut belum ditemukan. Coba periksa kembali alamat emailmu.'
  }
  if (
    lower.includes('error sending') ||
    lower.includes('smtp') ||
    lower.includes('unexpected_failure') ||
    lower.includes('internal server')
  ) {
    return 'Pengiriman email sedang sibuk sebentar. Coba lagi dalam beberapa saat ya.'
  }
  return fallback
}

export function mapSignupErrorMessage(
  message: string | undefined | null,
  status?: number
): string {
  const raw = (message ?? '').trim()
  const lower = raw.toLowerCase()

  if (isCaptchaAuthError(raw)) return CAPTCHA_FAILED_MSG
  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many') ||
    lower.includes('security purposes') ||
    lower.includes('over_email_send_rate_limit')
  ) {
    return 'Sebentar ya, permintaan terlalu cepat. Tunggu 60 detik lalu coba lagi.'
  }
  if (typeof status === 'number' && status >= 500) {
    return 'Pengiriman email verifikasi sedang sibuk sebentar. Coba lagi beberapa saat nanti ya.'
  }
  return mapAuthErrorMessage(
    raw,
    'Belum berhasil membuat akun. Periksa kembali data yang diisi lalu coba lagi ya.'
  )
}

export function mapOtpSendErrorMessage(
  message: string | undefined | null,
  status: number | undefined,
  allowCreateUser: boolean
): string {
  const raw = (message ?? '').trim()
  const lower = raw.toLowerCase()

  if (isCaptchaAuthError(raw)) return CAPTCHA_FAILED_MSG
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
    return 'Sebentar ya, permintaan terlalu cepat. Tunggu 60 detik lalu coba kirim ulang.'
  }
  if (typeof status === 'number' && status >= 500) {
    return 'Pengiriman kode ke email sedang sibuk sebentar. Coba lagi beberapa saat nanti ya.'
  }
  return mapAuthErrorMessage(raw, 'Gagal mengirim kode verifikasi ke email. Coba lagi sebentar ya.')
}
