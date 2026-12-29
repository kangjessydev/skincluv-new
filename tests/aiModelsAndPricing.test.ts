import { describe, expect, it } from 'vitest'
import {
  buildGeminiThinkingConfig,
  estimateCostUsd,
  GEMINI_ACTIVE_FALLBACKS,
} from '../supabase/functions/_shared/aiPricing'
import {
  GEMINI_VAULT_SECRET_NAME,
  SINTESIS_RUNTIME_MODEL,
} from '@/components/admin/operations/aiCostHelpers'
import {
  SINTESIS_TIER_SLUGS,
  extractTierQuotas,
  isSintesisTier,
} from '@/components/admin/pricing/types'

describe('AI Runtime, Pricing & ThinkingConfig Guards (Sintesis ADR 005)', () => {
  it('menghitung estimasi biaya token USD akurat sesuai tarif resmi', () => {
    expect(estimateCostUsd('gemini-2.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(0.5, 6)
    expect(estimateCostUsd('gemini-3.1-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(1.75, 6)
    expect(estimateCostUsd('gemini-3.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(2.8, 6)
    expect(estimateCostUsd('gemini-4-hydrogen', 1_000_000, 1_000_000)).toBeCloseTo(9.0, 6)
    expect(estimateCostUsd('unknown-future-model', 1_000, 1_000)).toBeCloseTo(0.001, 6)
  })

  it('membangun thinkingConfig aman per keluarga model', () => {
    expect(buildGeminiThinkingConfig('gemini-3.5-flash-lite', 0)).toEqual({
      thinkingLevel: 'minimal',
    })
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', 0)).toEqual({
      thinkingLevel: 'low',
    })
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', undefined)).toBeUndefined()
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', 1024)).toEqual({
      thinkingLevel: 'high',
    })
    expect(buildGeminiThinkingConfig('gemini-2.5-flash', 0)).toEqual({
      thinkingBudget: 0,
    })
  })

  it('menjaga paritas model code-first Admin System Vault dan kuota paket Sintesis', () => {
    expect([...GEMINI_ACTIVE_FALLBACKS]).toEqual(['gemini-3.5-flash-lite'])
    expect(SINTESIS_RUNTIME_MODEL).toBe('gemini-3.5-flash-lite')
    expect(GEMINI_VAULT_SECRET_NAME).toBe('gemini_api_key')

    expect([...SINTESIS_TIER_SLUGS]).toEqual(['free', 'comply_monthly', 'brand_suite_monthly'])
    expect(isSintesisTier('comply_monthly')).toBe(true)
    expect(isSintesisTier('brand_suite_monthly')).toBe(true)
    expect(isSintesisTier('free')).toBe(true)
    expect(isSintesisTier('glow')).toBe(false)
    expect(isSintesisTier('premium')).toBe(false)

    expect(
      extractTierQuotas({
        slug: 'comply_monthly',
        features: { safe_rewrite_monthly_limit: 120, max_widget_skus: 0 },
      })
    ).toEqual({
      safeRewriteMonthlyLimit: 120,
      maxWidgetSkus: 0,
      hostedWidgetEnabled: false,
    })

    expect(
      extractTierQuotas({
        slug: 'brand_suite_monthly',
        features: { safe_rewrite_monthly_limit: 300, max_widget_skus: 30, hosted_widget: true },
      })
    ).toEqual({
      safeRewriteMonthlyLimit: 300,
      maxWidgetSkus: 30,
      hostedWidgetEnabled: true,
    })
  })
})
