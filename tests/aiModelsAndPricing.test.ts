import { describe, expect, it } from 'vitest'
import {
  buildGeminiThinkingConfig,
  estimateCostUsd,
  GEMINI_ACTIVE_FALLBACKS,
} from '../supabase/functions/_shared/aiPricing'
import {
  GEMINI_FLASH_FALLBACKS,
  RECOMMENDED_MODELS,
  SUPPORTED_PROVIDERS,
} from '@/components/admin/models/types'

describe('AI Models, Pricing & ThinkingConfig Guards (Dec 2026)', () => {
  it('menghitung estimasi biaya token USD akurat sesuai tarif resmi Paid Tier Standard Des 2026', () => {
    expect(estimateCostUsd('gemini-3.1-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(1.75, 6)
    expect(estimateCostUsd('gemini-3.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(2.8, 6)
    expect(estimateCostUsd('gemini-4-hydrogen', 1_000_000, 1_000_000)).toBeCloseTo(9.0, 6)
    expect(estimateCostUsd('gemini-4-neon', 1_000_000, 1_000_000)).toBeCloseTo(18.0, 6)
    expect(estimateCostUsd('gemini-4-carbon', 1_000_000, 1_000_000)).toBeCloseTo(24.0, 6)
    expect(estimateCostUsd('gemini-3.6-flash', 1_000_000, 1_000_000)).toBeCloseTo(9.0, 6)
    expect(estimateCostUsd('gemini-3.8-flash', 1_000_000, 1_000_000)).toBeCloseTo(9.0, 6)
    expect(estimateCostUsd('unknown-future-model', 1_000, 1_000)).toBeCloseTo(0.001, 6)
  })

  it('membangun thinkingConfig aman per keluarga model agar Gemini 4 & 3.8 tidak gagal minimal HTTP 400', () => {
    expect(buildGeminiThinkingConfig('gemini-3.5-flash-lite', 0)).toEqual({
      thinkingLevel: 'minimal',
    })
    expect(buildGeminiThinkingConfig('gemini-3.1-flash-lite', 0)).toEqual({
      thinkingLevel: 'minimal',
    })
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', 0)).toEqual({
      thinkingLevel: 'low',
    })
    expect(buildGeminiThinkingConfig('gemini-3.8-flash', 0)).toEqual({
      thinkingLevel: 'low',
    })
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', undefined)).toBeUndefined()
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', null)).toBeUndefined()
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', 1024)).toEqual({
      thinkingLevel: 'high',
    })
    expect(buildGeminiThinkingConfig('gemini-2.5-flash', 0)).toEqual({
      thinkingBudget: 0,
    })
  })

  it('menjaga paritas daftar fallback & preset Admin Models sesuai AI_ROUTER ADR 005', () => {
    expect([...GEMINI_FLASH_FALLBACKS]).toEqual([...GEMINI_ACTIVE_FALLBACKS])
    expect([...GEMINI_ACTIVE_FALLBACKS]).toEqual(['gemini-2.5-flash-lite'])

    const googleProvider = SUPPORTED_PROVIDERS.find((p) => p.value === 'google')
    expect(googleProvider?.defaultModel).toBe('gemini-2.5-flash-lite')

    const recommendedNames = RECOMMENDED_MODELS.google.map((m) => m.name)
    expect(recommendedNames).toContain('gemini-2.5-flash-lite')
    expect(recommendedNames).not.toContain('gpt-6-luna')
    expect(recommendedNames).not.toContain('gemini-3.6-flash')
    expect(recommendedNames).not.toContain('gemini-3.8-flash')
    expect(recommendedNames).not.toContain('gemini-3.1-flash-lite')
    expect(recommendedNames).not.toContain('gpt-5.4-nano')
    expect(recommendedNames).not.toContain('gemini-3.5-flash')

    const groqNames = RECOMMENDED_MODELS.groq.map((m) => m.name)
    expect(groqNames.some((n) => n.toLowerCase().includes('deepseek'))).toBe(false)
  })
})
