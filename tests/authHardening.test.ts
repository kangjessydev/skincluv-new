import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  isAlreadyRegisteredError,
  isGoogleOAuthEnabled,
  isValidOtpCode,
  mapAuthErrorMessage,
  mapOtpSendErrorMessage,
  mapSignupErrorMessage,
  normalizeAuthEmail,
  OTP_INBOX_HINT,
  OTP_MAX_LENGTH,
  OTP_MIN_LENGTH,
  sanitizeOtpInput,
} from '../src/utils/authOtp'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Auth Hardening & Flow Fix (Adaptive 6-8 OTP, Admin Guard, OAuth Gate)', () => {
  it('menerima panjang OTP adaptif 6 hingga 8 digit tanpa memotong di 6 digit', () => {
    expect(OTP_MIN_LENGTH).toBe(6)
    expect(OTP_MAX_LENGTH).toBe(8)

    expect(sanitizeOtpInput('123456')).toBe('123456')
    expect(sanitizeOtpInput('1234-5678')).toBe('12345678')
    expect(sanitizeOtpInput('1234567890')).toBe('12345678')
    expect(sanitizeOtpInput('ab12 34cd567')).toBe('1234567')

    expect(isValidOtpCode('12345')).toBe(false)
    expect(isValidOtpCode('123456')).toBe(true)
    expect(isValidOtpCode('1234567')).toBe(true)
    expect(isValidOtpCode('12345678')).toBe(true)
    expect(isValidOtpCode('123456789')).toBe(false)
  })

  it('menormalisasi email dengan trim & lowercase serta menyembunyikan Google OAuth secara default', () => {
    expect(normalizeAuthEmail('  SkinCluvCare@GMAIL.com \n')).toBe('skincluvcare@gmail.com')

    expect(isGoogleOAuthEnabled(undefined)).toBe(false)
    expect(isGoogleOAuthEnabled('')).toBe(false)
    expect(isGoogleOAuthEnabled('false')).toBe(false)
    expect(isGoogleOAuthEnabled('TRUE')).toBe(false)
    expect(isGoogleOAuthEnabled('true')).toBe(true)
  })

  it('memetakan error signup, login & OTP 429 / 500 / admin signups-not-allowed ke bahasa ramah tanpa jargon server', () => {
    expect(isAlreadyRegisteredError('User already registered')).toBe(true)
    expect(mapSignupErrorMessage('For security purposes, you can only request this after 23 seconds', 429))
      .toContain('60 detik')
    const err500 = mapSignupErrorMessage('Error sending confirmation email', 500)
    expect(err500).toContain('sibuk sebentar')
    expect(err500).not.toContain('500')
    expect(mapSignupErrorMessage('captcha verification process failed', 400)).toContain('Koneksi sempat terputus')

    expect(mapOtpSendErrorMessage('Signups not allowed for otp', 422, false)).toContain('belum terdaftar')
    expect(mapOtpSendErrorMessage('over_email_send_rate_limit', 429, true)).toContain('60 detik')
    expect(mapOtpSendErrorMessage('SMTP timeout', 500, true)).not.toContain('500')

    expect(mapAuthErrorMessage('Invalid login credentials')).toContain('Email atau kata sandi belum cocok')
    expect(mapAuthErrorMessage('Token has expired or is invalid')).toContain('kedaluwarsa')
    expect(mapAuthErrorMessage('Failed to fetch')).toContain('Koneksi internet')
  })

  it('menjaga kontrak EmailOtpLoginForm: adaptif 6-8 digit, no double Turnstile di step 2, dan allowCreateUser=false di admin', () => {
    const otpForm = readRepo('src/components/auth/EmailOtpLoginForm.tsx')
    expect(otpForm).not.toContain('const OTP_LENGTH = 6')
    expect(otpForm).toContain('minLength={OTP_MIN_LENGTH}')
    expect(otpForm).toContain('maxLength={OTP_MAX_LENGTH}')
    expect(otpForm).toContain('shouldCreateUser: allowCreateUser')
    expect(otpForm).toContain('showResendCaptcha && turnstileEnabled')
    expect(otpForm).toContain('OTP_INBOX_HINT')
    expect(OTP_INBOX_HINT).toContain('Inbox, Promosi, atau Spam')

    const loginPage = readRepo('src/pages/auth/LoginPage.tsx')
    expect(loginPage).toContain('allowCreateUser={!isAdminSurface}')
    expect(loginPage).toContain("isAdminSurface ? 'password' : 'otp'")
    expect(loginPage).toContain('const showGoogleOAuth = isGoogleOAuthEnabled() && !isAdminSurface')
    expect(loginPage).toContain('{showGoogleOAuth && (')
    expect(loginPage).toContain('normalizeAuthEmail(email)')
  })

  it('menjaga kontrak RegisterPage & RegisterOtpVerifyStep: konfirmasi password, inline OTP signup->email fallback, dan Google OAuth tersembunyi default', () => {
    const regPage = readRepo('src/pages/auth/RegisterPage.tsx')
    expect(regPage).toContain('id="register-confirm-password"')
    expect(regPage).toContain('password !== confirmPassword')
    expect(regPage).toContain('normalizeAuthEmail(email)')
    expect(regPage).toContain('<RegisterOtpVerifyStep')
    expect(regPage).toContain('const showGoogleOAuth = isGoogleOAuthEnabled()')
    expect(regPage).toContain('{showGoogleOAuth && (')
    expect(regPage.indexOf('<AgeGateCheckbox')).toBeGreaterThan(regPage.indexOf('id="register-confirm-password"'))
    expect(regPage.indexOf('<AgeGateCheckbox')).toBeLessThan(regPage.indexOf('Buat Akun Baru'))

    const verifyStep = readRepo('src/components/auth/RegisterOtpVerifyStep.tsx')
    expect(verifyStep).toContain("type: 'signup'")
    expect(verifyStep).toContain("type: 'email'")
    expect(verifyStep).toContain('supabase.auth.resend(')
    expect(verifyStep).toContain('RESEND_COOLDOWN_SECONDS')
    expect(verifyStep).toContain('minLength={OTP_MIN_LENGTH}')
    expect(verifyStep).toContain('maxLength={OTP_MAX_LENGTH}')
  })

  it('mensinkronkan project-ref aktif di package.json dan auth.email di supabase/config.toml', () => {
    const pkg = readRepo('package.json')
    expect(pkg).not.toContain('gapctakvmorjafqxaqjk')
    expect(pkg).not.toContain('vxyyediuoyxbozbizswi')
    expect(pkg).toContain('ekzpfjcjycxzubneqfnf')

    const supaCfg = readRepo('supabase/config.toml')
    expect(supaCfg).toContain('enable_confirmations = true')
    expect(supaCfg).toContain('max_frequency = "1m0s"')
    expect(supaCfg).toContain('otp_length = 6')
  })

  it('memastikan Migration 110 memberi GRANT least-privilege untuk authenticated tanpa membuka anon atau write pada tabel uang/role', () => {
    const mig110 = readRepo(
      'supabase/migrations/20240001000110_grant_authenticated_app_and_admin_privileges.sql'
    )
    const sqlOnly = mig110
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')

    for (const tbl of [
      'public.user_roles',
      'public.profiles',
      'public.ai_features',
      'public.coin_balances',
      'public.skin_profiles',
      'public.subscriptions',
      'public.tripay_invoices',
      'public.model_configs',
      'public.prompt_versions',
      'public.provider_deposits',
      'public.products',
    ]) {
      expect(sqlOnly).toContain(tbl)
    }

    expect(sqlOnly).toContain('GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;')
    expect(sqlOnly).toContain("COALESCE(current_setting('role', true), '') = 'service_role'")
    expect(sqlOnly).not.toMatch(/\bTO\s+anon\b/i)
    expect(sqlOnly).not.toContain('public.public_tool_usage')
    expect(sqlOnly).not.toMatch(/GRANT\s+[^;]*(INSERT|UPDATE|DELETE)[^;]*ON\s+TABLE\s+public\.(user_roles|coin_balances|coin_transactions|subscriptions|tripay_invoices|quota_usage|ai_request_logs|admin_audit_logs)\b/i)
  })
})
