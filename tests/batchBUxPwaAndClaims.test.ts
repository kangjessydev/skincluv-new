import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isTurnstileUiError,
} from '@/utils/turnstile'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readFile = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Batch B Adversarial UX, PWA/CSP, Claims & Streak Guards', () => {
  it('mengenali error UI Turnstile agar dibersihkan otomatis saat tantangan baru berhasil (MED-03)', () => {
    expect(isTurnstileUiError(CAPTCHA_REQUIRED_MSG)).toBe(true)
    expect(isTurnstileUiError(CAPTCHA_FAILED_MSG)).toBe(true)
    expect(isTurnstileUiError('Verifikasi kedaluwarsa. Memuat ulang tantangan keamanan...')).toBe(
      true
    )
    expect(isTurnstileUiError('Email atau password salah. Coba lagi.')).toBe(false)
    expect(isTurnstileUiError(null)).toBe(false)
  })

  it('menjaga header HSTS (Cloudflare Pages _headers), redirect admin, konfigurasi PWA Workbox, Auth redirect, Copy Invarian 23, dan Migration 102', () => {
    const cfHeaders = readFile('public/_headers')
    expect(cfHeaders).toContain('Strict-Transport-Security')

    const supaCfg = readFile('supabase/config.toml')
    expect(supaCfg).toContain('https://admin.skincluv.com/auth/callback')
    expect(supaCfg).not.toContain('[functions.invoke-ai]')

    const viteCfg = readFile('vite.config.ts')
    expect(viteCfg).toContain('navigateFallbackDenylist')
    expect(viteCfg).not.toContain('vision-ai')
    expect(viteCfg).not.toContain('@mediapipe')
    expect(viteCfg).toContain("theme_color: '#1f9d97'")
    expect(viteCfg).not.toContain('kesehatan kulit')

    expect(readFile('package.json')).not.toContain('@mediapipe/tasks-vision')
    expect(readFile('package.json')).not.toContain('@capacitor/')
    expect(readFile('src/pages/auth/LoginPage.tsx')).toContain('getDefaultAuthenticatedPath()')
    expect(readFile('src/pages/auth/ResetPasswordPage.tsx')).toContain('getDefaultAuthenticatedPath()')
    expect(readFile('src/components/widget/InChatProductComparisonCard.tsx')).not.toContain('Katalog BPOM')

    const mig102 = readFile(
      'supabase/migrations/20240001000102_batch_b_streak_mission_consistency.sql'
    )
    expect(mig102).toContain('ELSIF v_um_completed IS TRUE THEN')
    expect(mig102).toContain("IF v_mission.type NOT IN ('daily', 'weekly') THEN")
  })
})
