import { describe, expect, it } from 'vitest'
import {
  buildAuthCaptchaOption,
  getTurnstileSiteKey,
  isCaptchaAuthError,
  isTurnstileEnabled,
  isValidTurnstileAction,
  TURNSTILE_ACTIONS,
} from '../src/utils/turnstile'

describe('Cloudflare Turnstile Auth Protection (Fase P1-C)', () => {
  it('mengaktifkan Turnstile hanya jika sitekey non-kosong', () => {
    expect(getTurnstileSiteKey('')).toBe('')
    expect(getTurnstileSiteKey('   ')).toBe('')
    expect(isTurnstileEnabled('')).toBe(false)
    expect(isTurnstileEnabled('   ')).toBe(false)

    expect(getTurnstileSiteKey(' 0x4AAAAAAA_demo_key ')).toBe('0x4AAAAAAA_demo_key')
    expect(isTurnstileEnabled('0x4AAAAAAA_demo_key')).toBe(true)
  })

  it('memvalidasi format action Turnstile sesuai batas 1-32 karakter aman', () => {
    expect(isValidTurnstileAction(TURNSTILE_ACTIONS.SIGNUP)).toBe(true)
    expect(isValidTurnstileAction(TURNSTILE_ACTIONS.LOGIN)).toBe(true)
    expect(isValidTurnstileAction(TURNSTILE_ACTIONS.FORGOT_PASSWORD)).toBe(true)

    expect(isValidTurnstileAction('')).toBe(false)
    expect(isValidTurnstileAction('invalid action!')).toBe(false)
    expect(isValidTurnstileAction('a'.repeat(33))).toBe(false)
  })

  it('menyertakan captchaToken hanya saat token tersedia dan membersihkan spasi', () => {
    expect(buildAuthCaptchaOption(null)).toEqual({})
    expect(buildAuthCaptchaOption(undefined)).toEqual({})
    expect(buildAuthCaptchaOption('')).toEqual({})
    expect(buildAuthCaptchaOption('   ')).toEqual({})

    expect(buildAuthCaptchaOption(' cf-token-123 ')).toEqual({ captchaToken: 'cf-token-123' })
  })

  it('mengenali error verifikasi CAPTCHA Supabase tanpa false-positive ke error kredensial', () => {
    expect(isCaptchaAuthError('captcha verification process failed')).toBe(true)
    expect(isCaptchaAuthError('Turnstile token expired')).toBe(true)

    expect(isCaptchaAuthError('Invalid login credentials')).toBe(false)
    expect(isCaptchaAuthError(null)).toBe(false)
  })
})
