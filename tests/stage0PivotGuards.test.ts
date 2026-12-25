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
import { ENABLE_FACE_SCAN, ENABLE_MISSIONS } from '@/config/featureFlags'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Stage 0 Pivot Guards (ADR 005 — T0.1 to T0.5)', () => {
  it('enforces AI_ROUTER blocked models and accurate low-cost token rates', () => {
    expect(AI_ROUTER.DEFAULT_MODEL).toBe('gemini-2.5-flash-lite')
    expect(AI_ROUTER.MULTIMODAL_FALLBACK).toBe('gpt-6-luna')

    for (const blocked of ['gemini-3.6-flash', 'gemini-3.8-flash', 'gpt-5.4-nano', 'gemini-3.1-flash-lite']) {
      expect(isBlockedModel(blocked)).toBe(true)
      expect(resolveSafeModelName(blocked)).toBe('gemini-2.5-flash-lite')
      expect(getGeminiFallbackChain(blocked)).toEqual(['gemini-2.5-flash-lite'])
    }

    // gemini-2.5-flash-lite: $0.10 input / $0.40 output per 1M tokens
    expect(estimateCostUsd('gemini-2.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(0.5, 6)
    // gpt-6-luna: $0.10 input / $0.50 output per 1M tokens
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

    // 2026-12-25 02:00 UTC is 2026-12-25 09:00 WIB -> day start is 2026-12-24 17:00:00.000Z
    expect(getWibDayStartIso(new Date('2026-12-25T02:00:00.000Z'))).toBe('2026-12-24T17:00:00.000Z')
  })

  it('keeps Search Grounding OFF by default and wires circuit breaker before deduction', () => {
    const promptBuilder = readRepo('supabase/functions/invoke-ai/promptBuilder.ts')
    expect(promptBuilder).toContain("Deno.env.get('ENABLE_WEB_SEARCH_GROUNDING') === 'true'")

    const invokeIndex = readRepo('supabase/functions/invoke-ai/index.ts')
    const breakerIdx = invokeIndex.indexOf('checkDailyCircuitBreaker(')
    const deductIdx = invokeIndex.indexOf('deductUsage(')
    expect(breakerIdx).toBeGreaterThan(-1)
    expect(deductIdx).toBeGreaterThan(breakerIdx)
  })

  it('keeps legacy hosting configs removed and feature flags frozen to false', () => {
    expect(fs.existsSync(path.join(ROOT_DIR, 'vercel.json'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'netlify.toml'))).toBe(false)
    expect(ENABLE_FACE_SCAN).toBe(false)
    expect(ENABLE_MISSIONS).toBe(false)

    // Historical code and constraints preserved
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/pages/app/FaceScanPage.tsx'))).toBe(true)
    const mig104 = readRepo('supabase/migrations/20240001000104_disable_legacy_bleed_and_age_gate.sql')
    expect(mig104).toContain('confirm_age_verification_18_plus')
    expect(mig104).toContain("'gemini-2.5-flash-lite'")
    expect(mig104).toContain('original_price_idr = NULL')
    expect(mig104).not.toMatch(/DROP\s+CONSTRAINT/i)
  })

  it('guards /face-scan to / and /missions to /dashboard without looping logged-in users', () => {
    const router = readRepo('src/routes/ConsumerSubRouter.tsx')
    expect(router).toContain("ENABLE_FACE_SCAN ? <FaceScanPage /> : <Navigate to=\"/\" replace />")
    expect(router).toContain("ENABLE_MISSIONS ? <MissionsPage /> : <Navigate to=\"/dashboard\" replace />")

    const landing = readRepo('src/pages/LandingPage.tsx')
    expect(landing).not.toContain('Navigate')
  })
})
