import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  AI_ROUTER,
  estimateCostUsd,
  getGeminiFallbackChain,
  isBlockedModel,
  resolveSafeModelName,
} from '../supabase/functions/_shared/aiPricing'
import {
  DEFAULT_DAILY_REQUEST_CAP,
  DEFAULT_DAILY_SPEND_CAP_USD,
  evaluateDailyCircuitBreaker,
  getWibDayStartIso,
  parseCircuitBreakerConfig,
} from '../supabase/functions/_shared/circuitBreaker'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Stage 0 & Batch 3 Sintesis Pivot Guards (ADR 005)', () => {
  it('enforces AI_ROUTER blocked models and accurate low-cost token rates', () => {
    expect(AI_ROUTER.DEFAULT_MODEL).toBe('gemini-3.5-flash-lite')
    expect(AI_ROUTER.MULTIMODAL_FALLBACK).toBe('gpt-6-luna')

    for (const blocked of ['gemini-3.6-flash', 'gemini-3.8-flash', 'gpt-5.4-nano', 'gemini-3.1-flash-lite']) {
      expect(isBlockedModel(blocked)).toBe(true)
      expect(resolveSafeModelName(blocked)).toBe('gemini-3.5-flash-lite')
      expect(getGeminiFallbackChain(blocked)).toEqual(['gemini-3.5-flash-lite'])
    }

    expect(estimateCostUsd('gemini-3.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(2.8, 6)
    expect(estimateCostUsd('gemini-2.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(0.5, 6)
    expect(estimateCostUsd('gpt-6-luna', 1_000_000, 1_000_000)).toBeCloseTo(0.6, 6)
  })

  it('evaluates daily global AI circuit breaker accurately ($0.15/day default cap)', () => {
    const cfg = parseCircuitBreakerConfig(undefined, undefined)
    expect(cfg).toEqual({
      dailySpendCapUsd: DEFAULT_DAILY_SPEND_CAP_USD,
      dailyRequestCap: DEFAULT_DAILY_REQUEST_CAP,
    })

    expect(evaluateDailyCircuitBreaker(0.05, 10, cfg).allowed).toBe(true)
    const spendTripped = evaluateDailyCircuitBreaker(0.15, 20, cfg)
    expect(spendTripped.allowed).toBe(false)
    expect(spendTripped.reason).toBe('spend_cap_exceeded')

    const reqTripped = evaluateDailyCircuitBreaker(0.01, 500, cfg)
    expect(reqTripped.allowed).toBe(false)
    expect(reqTripped.reason).toBe('request_cap_exceeded')

    expect(getWibDayStartIso(new Date('2026-12-25T02:00:00.000Z'))).toBe('2026-12-24T17:00:00.000Z')
  })

  it('keeps legacy hosting configs and decommissioned B2C frontend modules permanently removed', () => {
    const mustBeDeleted = [
      'vercel.json',
      'netlify.toml',
      'src/config/featureFlags.ts',
      'src/pages/app/FaceScanPage.tsx',
      'src/pages/app/MissionsPage.tsx',
      'src/pages/app/ChatbotPage.tsx',
      'src/pages/app/IngredientScanPage.tsx',
      'src/pages/app/ScanHistoryPage.tsx',
      'src/pages/profile/ProfileSkinPage.tsx',
      'src/components/ui/CoinConfirmModal.tsx',
      'src/components/layout/ScanQuickPickerSheet.tsx',
      'public/wasm',
      'public/models/face_landmarker.task',
    ]
    for (const rel of mustBeDeleted) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel)), `${rel} wajib terhapus`).toBe(false)
    }

    // Historical DB migrations & constraints remain untouched
    const mig104 = readRepo('supabase/migrations/20240001000104_disable_legacy_bleed_and_age_gate.sql')
    expect(mig104).toContain('confirm_age_verification_18_plus')
    expect(mig104).toContain("'gemini-2.5-flash-lite'")
    expect(mig104).toContain('original_price_idr = NULL')
    expect(mig104).not.toMatch(/DROP\s+CONSTRAINT/i)
  })

  it('redirects decommissioned B2C routes safely without looping logged-in users', () => {
    const router = readRepo('src/routes/ConsumerSubRouter.tsx')
    expect(router).toContain('<Route path="face-scan" element={<Navigate to="/" replace />} />')
    expect(router).toContain('<Route path="ingredient-scan" element={<Navigate to="/" replace />} />')
    expect(router).toContain('<Route path="chatbot" element={<Navigate to="/" replace />} />')
    expect(router).toContain('<Route path="missions" element={<Navigate to="/dashboard" replace />} />')
    expect(router).toContain('<Route path="scan-history" element={<Navigate to="/dashboard" replace />} />')
    expect(router).toContain('<Route path="profile/skin" element={<Navigate to="/profile" replace />} />')

    const landing = readRepo('src/pages/LandingPage.tsx')
    expect(landing).not.toContain('Navigate')
  })
})
