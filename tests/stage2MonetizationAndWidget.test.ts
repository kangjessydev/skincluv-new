import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildPublicWidgetUrl,
  MAX_SKU_INCI_ITEMS,
  MAX_WIDGET_SKUS,
  parseInciCsvList,
  RESERVED_BRAND_SLUGS,
  toStrictHttpsUrl,
  validateBrandSlug,
  validateBrandWidgetSkuInput,
} from '@/utils/brandWidgetValidation'
import {
  evaluateBrandWidgetCatalog,
  type WidgetReferenceData,
} from '@/utils/brandWidgetEngine'
import { buildQrSvgMarkup, sanitizeQrFilename } from '@/utils/qrCodeGenerator'
import {
  evaluateTierPromoStatus,
  formatTierDisplayName,
} from '@/utils/tierPromoHelpers'
import {
  getEligiblePaymentChannels,
  isChannelAllowedForAmount,
  resolveCheckoutPlanParam,
  resolveInvoicePlan,
} from '@/utils/tripayHelpers'
import {
  canManageBrandWidget,
  getSubscriptionTier,
  hasPaidAiQuota,
} from '@/utils/subscriptionHelpers'
import {
  BRAND_SUITE_REWRITE_MONTHLY_LIMIT,
  COMPLY_REWRITE_MONTHLY_LIMIT,
  MAX_SAFE_REWRITE_MONTHLY_LIMIT,
  resolveSafeRewriteMonthlyLimit,
  SAFE_REWRITE_MONTHLY_LIMIT,
} from '../supabase/functions/check-script-compliance/validation'
import type { BrandWidgetProduct } from '@/types/database'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

const SAMPLE_REFS: WidgetReferenceData = {
  interactions: [
    {
      ingredient_a: 'Retinoid',
      ingredient_b: 'AHA',
      severity: 'fatal',
      risk_title: 'Risiko Iritasi Barrier Berat',
      clinical_action: 'Pisahkan malam penggunaan.',
      bpom_warning: 'Hindari kombinasi eksfoliasi konsentrasi tinggi.',
    },
  ],
  conditionRules: [
    {
      condition_flag: 'sensitive_reactive',
      ingredient_category: 'Exfoliant-AHA',
      severity: 'caution',
      risk_title: 'Kulit Sensitif vs AHA',
      clinical_rationale: 'Asam eksfoliasi dapat memicu perih pada kulit reaktif.',
      safe_alternative: 'Gunakan Polyhydroxy Acid atau Ceramide.',
    },
  ],
  ingredients: [
    {
      canonical_name: 'Retinol',
      pregnancy_safe: false,
      photosensitizing: true,
      usage_time: 'pm',
    },
  ],
}

const SAMPLE_SKUS: BrandWidgetProduct[] = [
  {
    id: 'sku-1',
    product_name: 'Calm Gel Cleanser',
    bpom_nie: 'NA18251200001',
    category: 'Cleanser',
    inci_list: ['Aqua', 'Glycerin', 'Panthenol'],
    skin_types: ['normal', 'oily', 'sensitive', 'combination'],
    buy_url: 'https://shopee.co.id/demo-cleanser',
    price_idr: 69000,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'sku-2',
    product_name: 'Pure Retinol 0.3% Serum',
    bpom_nie: 'NA18250100003',
    category: 'Serum',
    inci_list: ['Aqua', 'Retinol', 'Squalane'],
    skin_types: ['normal', 'oily', 'combination'],
    buy_url: 'https://shopee.co.id/demo-retinol',
    price_idr: 149000,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'sku-3',
    product_name: '5% Mandelic AHA Serum',
    bpom_nie: 'NA18250100004',
    category: 'Serum',
    inci_list: ['Aqua', 'Mandelic Acid', 'Niacinamide'],
    skin_types: ['oily', 'combination'],
    buy_url: 'javascript:alert(1)', // Must be stripped by engine
    price_idr: 129000,
    is_active: true,
    sort_order: 3,
  },
]

describe('Stage 2 (T2.1–T2.3) — Hosted Widget Validation & Deterministic Engine', () => {
  it('validates brand_slug regex, edge/double hyphens, and reserved slugs', () => {
    expect(validateBrandSlug('demo-glowlab')).toEqual({ ok: true, slug: 'demo-glowlab' })
    expect(validateBrandSlug('  My-Brand-2026  ')).toEqual({ ok: true, slug: 'my-brand-2026' })

    expect(validateBrandSlug('ab').ok).toBe(false)
    expect(validateBrandSlug('a'.repeat(41)).ok).toBe(false)
    expect(validateBrandSlug('-glow').ok).toBe(false)
    expect(validateBrandSlug('glow-').ok).toBe(false)
    expect(validateBrandSlug('glow--lab').ok).toBe(false)
    expect(validateBrandSlug('glow_lab').ok).toBe(false)

    for (const reserved of ['admin', 'api', 'login', 'register', 'pricing', 'dashboard', 'demo']) {
      expect(RESERVED_BRAND_SLUGS.has(reserved)).toBe(true)
      expect(validateBrandSlug(reserved).ok).toBe(false)
    }

    expect(buildPublicWidgetUrl('glowlab-id', 'https://skincluv.com/')).toBe(
      'https://skincluv.com/w/glowlab-id'
    )
  })

  it('enforces strict https:// anti-XSS URL validation and 80-item INCI cap', () => {
    expect(toStrictHttpsUrl('https://wa.me/6281234567890')).toBe('https://wa.me/6281234567890')
    expect(toStrictHttpsUrl('http://shopee.co.id/item')).toBeNull()
    expect(toStrictHttpsUrl('javascript:alert(1)')).toBeNull()
    expect(toStrictHttpsUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(toStrictHttpsUrl('https://bad url.com')).toBeNull()

    const eighty = Array.from({ length: MAX_SKU_INCI_ITEMS }, (_, i) => `Ing-${i + 1}`).join(', ')
    const okSku = validateBrandWidgetSkuInput({
      product_name: 'Sample Toner',
      category: 'Toner',
      inci_raw: eighty,
      skin_types: ['normal'],
      buy_url: 'https://shopee.co.id/sample',
      price_idr: 55000,
      is_active: true,
      sort_order: 1,
    })
    expect(okSku.ok).toBe(true)
    expect(parseInciCsvList(eighty)).toHaveLength(80)

    const eightyOne = `${eighty}, ExtraIngredient`
    const badSku = validateBrandWidgetSkuInput({
      product_name: 'Sample Toner',
      category: 'Toner',
      inci_raw: eightyOne,
      skin_types: ['normal'],
      buy_url: 'https://shopee.co.id/sample',
      price_idr: 55000,
      is_active: true,
      sort_order: 1,
    })
    expect(badSku.ok).toBe(false)
    expect(MAX_WIDGET_SKUS).toBe(30)
  })

  it('evaluates catalog deterministically for bumil, sensitif & home actives (Rp 0 AI)', () => {
    const result = evaluateBrandWidgetCatalog(
      'GlowLab',
      SAMPLE_SKUS,
      { skinType: 'sensitive', conditions: ['bumil', 'sensitif'], homeActives: ['AHA'] },
      SAMPLE_REFS
    )

    expect(result.conflictPayload).not.toBeNull()
    const pairs = result.conflictPayload?.pairs ?? []
    expect(pairs.some((p) => p.ingredient_a === 'Kondisi Hamil' && p.ingredient_b.includes('Retinol'))).toBe(true)
    expect(pairs.some((p) => p.risk_title === 'Risiko Iritasi Barrier Berat')).toBe(true)
    expect(pairs.some((p) => p.risk_title === 'Kulit Sensitif vs AHA')).toBe(true)

    // Caution product (Retinol) is excluded from AM/PM routine for bumil
    expect(result.cautionProductIds.has('sku-2')).toBe(true)
    const routineSteps = [
      ...(result.routinePayload?.am ?? []),
      ...(result.routinePayload?.pm ?? []),
    ]
    expect(routineSteps.some((s) => s.step.includes('Retinol'))).toBe(false)

    // Invalid javascript: buy_url is stripped to null when SKU matches selected skin type
    expect(result.comparisonPayload?.products.find((p) => p.id === 'sku-3')).toBeUndefined()
    const oilyResult = evaluateBrandWidgetCatalog(
      'GlowLab',
      SAMPLE_SKUS,
      { skinType: 'oily', conditions: [], homeActives: [] },
      SAMPLE_REFS
    )
    const mandelicCard = oilyResult.comparisonPayload?.products.find((p) => p.id === 'sku-3')
    expect(mandelicCard).toBeDefined()
    expect(mandelicCard?.marketplace_url).toBeNull()
  })

  it('builds safe SVG markup & clean QR filenames without #hex/rgba literals', () => {
    const svg = buildQrSvgMarkup({ size: 2, modules: [[true, false], [false, true]] }, 256)
    expect(svg).toContain('<rect x="0" y="0" width="1" height="1" />')
    expect(svg).toContain('<rect x="1" y="1" width="1" height="1" />')
    expect(svg).not.toContain('#')
    expect(svg).not.toContain('rgba(')
    expect(sanitizeQrFilename('Demo GlowLab!', 'png')).toBe('skincluv-qr-demo-glowlab.png')
  })
})

describe('Stage 2 (T2.4) — Plans, Rewrite Quotas, Promo Timebox & < Rp 50k Channel Gate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('enforces QRIS & e-wallet only for transactions < Rp 50.000', () => {
    expect(isChannelAllowedForAmount('QRIS', 49000)).toBe(true)
    expect(isChannelAllowedForAmount('SHOPEEPAY', 49000)).toBe(true)
    expect(isChannelAllowedForAmount('DANA', 49000)).toBe(true)
    expect(isChannelAllowedForAmount('BRIVA', 49000)).toBe(false)
    expect(isChannelAllowedForAmount('ALFAMART', 49000)).toBe(false)
    expect(isChannelAllowedForAmount('INDOMARET', 49000)).toBe(false)

    // Threshold boundary >= Rp 50.000 unlocks VA & Retail
    expect(isChannelAllowedForAmount('BRIVA', 50000)).toBe(true)
    expect(isChannelAllowedForAmount('ALFAMART', 399000)).toBe(true)
    expect(getEligiblePaymentChannels(49000).every((c) => c.category === 'qris')).toBe(true)
  })

  it('maps comply_monthly & brand_suite_monthly quotas and entitlements accurately', () => {
    expect(resolveSafeRewriteMonthlyLimit('free', null)).toBe(SAFE_REWRITE_MONTHLY_LIMIT)
    expect(resolveSafeRewriteMonthlyLimit('comply_monthly', null)).toBe(COMPLY_REWRITE_MONTHLY_LIMIT)
    expect(resolveSafeRewriteMonthlyLimit('brand_suite_monthly', null)).toBe(
      BRAND_SUITE_REWRITE_MONTHLY_LIMIT
    )
    expect(resolveSafeRewriteMonthlyLimit('brand_suite_monthly', { safe_rewrite_monthly_limit: 9999 })).toBe(
      MAX_SAFE_REWRITE_MONTHLY_LIMIT
    )

    expect(resolveCheckoutPlanParam('comply_monthly')?.planApi).toBe('COMPLY_MONTHLY')
    expect(resolveCheckoutPlanParam('brand_suite_monthly')?.planApi).toBe('BRAND_SUITE_MONTHLY')
    expect(resolveInvoicePlan({ plan: 'comply_monthly' }).shortLabel).toBe('COMPLY')
    expect(resolveInvoicePlan({ plan: 'brand_suite_monthly' }).shortLabel).toBe('BRAND SUITE')
    expect(formatTierDisplayName('comply_monthly')).toBe('Skincluv Comply')
    expect(formatTierDisplayName('brand_suite_monthly')).toBe('Skincluv Brand Suite')

    const brandSub = {
      status: 'active',
      expires_at: '2027-01-25T00:00:00.000Z',
      tier_slug: 'brand_suite_monthly',
    }
    const complySub = {
      status: 'active',
      expires_at: '2027-01-25T00:00:00.000Z',
      tier_slug: 'comply_monthly',
    }
    expect(getSubscriptionTier(brandSub)).toBe('brand_suite')
    expect(getSubscriptionTier(complySub)).toBe('comply')
    expect(hasPaidAiQuota(complySub)).toBe(true)
    expect(canManageBrandWidget(brandSub, false)).toBe(true)
    expect(canManageBrandWidget(complySub, false)).toBe(false)
    expect(canManageBrandWidget(complySub, true)).toBe(true)
  })

  it('tracks time-boxed promo expiration accurately (Invariant 26)', () => {
    const promoTier = {
      price_idr: 49000,
      original_price_idr: 99000,
      promo_ends_at: '2027-01-31T23:59:59+07:00',
    }
    expect(evaluateTierPromoStatus(promoTier).status).toBe('active')

    vi.setSystemTime(new Date('2027-02-01T00:00:00+07:00'))
    expect(evaluateTierPromoStatus(promoTier).status).toBe('expired')

    expect(
      evaluateTierPromoStatus({ price_idr: 49000, original_price_idr: 99000, promo_ends_at: null }).status
    ).toBe('none')
  })
})

describe('Stage 2 (T2.1–T2.5) — Static Security, Demo Seed, Invariant 28 & Backup Guards', () => {
  it('enforces Migration 106, is_system_demo exception, 80-item INCI check & Stage 3 hold', () => {
    const mig106 = readRepo('supabase/migrations/20240001000106_create_b2b_hosted_widgets_and_plans.sql')
    expect(mig106).toContain('is_system_demo = true')
    expect(mig106).toContain('cardinality(inci_list) <= 80')
    expect(mig106).toContain('v_existing_count >= 30')
    expect(mig106).toContain("buy_url ~ '^https://[^[:space:]]+$'")
    expect(mig106).toContain('chk_subscription_tiers_promo_timeboxed')
    expect(mig106).not.toMatch(/WHERE\s+slug\s*=\s*'premium'\s+LIMIT\s+1/i)

    const seed = readRepo('supabase/seed/demo_brand_widget_seed.sql')
    expect(seed).toContain("'demo-glowlab'")
    expect(seed).toContain('true')

    const panel = readRepo('src/components/dashboard/BrandWidgetManagerPanel.tsx')
    expect(panel).toContain('Chat Shopee')
    expect(panel).toContain('LIVE TikTok')

    const mig114SqlOnly = readRepo(
      'supabase/migrations/20240001000114_humanize_subscription_tier_copy.sql'
    )
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
    expect(mig114SqlOnly).toContain('UPDATE public.subscription_tiers')
    expect(mig114SqlOnly).not.toMatch(/price_idr\s*=|original_price_idr\s*=|promo_ends_at\s*=/i)
    expect(mig114SqlOnly).not.toMatch(/Invarian 28|Universal AI|Lapis 0|deterministik|Rp 0 AI/i)

    // Stage 3 strict hold: frame-ancestors 'none' stays untouched
    const headers = readRepo('public/_headers')
    expect(headers).toContain("frame-ancestors 'none'")
  })

  it('validates T2.5 keepalive endpoint and anti-IPv6 Session Pooler backup script', () => {
    const keepalive = readRepo('.github/workflows/supabase-keepalive.yml')
    expect(keepalive).toContain("cron: '0 4 */3 * *'")
    expect(keepalive).toContain('subscription_tiers?select=slug&limit=1')
    expect(keepalive).toContain('exit 1')

    const backupScript = readRepo('scripts/backup-supabase-encrypted.sh')
    expect(backupScript).toContain('pooler.supabase.com')
    expect(backupScript).toContain('6543')
    expect(backupScript).toContain('Network is unreachable')
    expect(backupScript).toContain('aes-256-cbc -pbkdf2 -iter 600000')
    expect(backupScript).toContain('rm -f "$RAW_DUMP"')

    const backupWf = readRepo('.github/workflows/supabase-encrypted-backup.yml')
    expect(backupWf).toContain('postgresql-client-17')
    expect(backupWf).toContain('pooler.supabase.com')
    expect(backupWf).toContain('*.dump.enc')
  })

  it('enforces Migration 109 bundled widget clinical rules, zero-401 FAQ pricing, stale guards & clean copy', () => {
    const mig109 = readRepo(
      'supabase/migrations/20240001000109_public_widget_bundled_clinical_rules.sql'
    )
    expect(mig109).toContain('CREATE OR REPLACE FUNCTION public.get_public_brand_widget')
    expect(mig109).toContain('SECURITY DEFINER')
    expect(mig109).toContain("'interactions'")
    expect(mig109).toContain("'condition_rules'")
    expect(mig109).toContain("'ingredients'")
    expect(mig109).toContain('GRANT EXECUTE ON FUNCTION public.get_public_brand_widget(text) TO anon')

    const widgetApi = readRepo('src/lib/brandWidgetApi.ts')
    expect(widgetApi).not.toContain("from('ingredient_interactions')")
    expect(widgetApi).not.toContain("from('clinical_condition_rules')")
    expect(widgetApi).not.toContain("from('skincare_ingredients')")
    expect(widgetApi).toContain('rulesVerifiedFromDb')

    const skuCard = readRepo('src/components/widget/InChatProductComparisonCard.tsx')
    expect(skuCard).toContain('getSkinTypeLabel(')
    expect(skuCard).not.toContain('Official Store (Demo)')

    const conflictCard = readRepo('src/components/widget/InChatConflictMatrixCard.tsx')
    expect(conflictCard).not.toMatch(/Terverifikasi DB|Mode Fallback Lokal/)

    const faqHook = readRepo('src/hooks/useFaqPricingContext.ts')
    expect(faqHook).not.toContain("from('ai_features')")
    expect(faqHook).not.toContain("from('quota_configs')")
    expect(faqHook).toContain('comply_monthly')
    expect(faqHook).toContain('brand_suite_monthly')

    const scriptTab = readRepo('src/components/compliance/ComplianceScriptTab.tsx')
    expect(scriptTab).toContain('checkedText')
    expect(scriptTab).toContain('isOverLimit')

    const inciTab = readRepo('src/components/compliance/ComplianceInciTab.tsx')
    expect(inciTab).toContain('isOverLimit')

    const contactCfg = readRepo('src/config/contact.ts')
    expect(contactCfg).toContain('skincluvcare@gmail.com')

    for (const pubFile of [
      'index.html',
      'src/components/layout/AuthLayout.tsx',
      'src/components/legal/privacyPolicyClauses.tsx',
      'src/components/legal/refundPolicyClauses.tsx',
      'src/components/public/ContactInfoColumn.tsx',
      'src/components/faq/publicFaqData.tsx',
      'src/components/faq/appFaqData.tsx',
    ]) {
      const text = readRepo(pubFile)
      expect(text).not.toMatch(/support@skincluv\.com|privacy@skincluv\.com/i)
      expect(text).not.toMatch(/Teman Setia Meja Riasmu|Asisten Analisis Kulit/i)
      expect(text).not.toContain('VITE_ENABLE_FACE_SCAN')
    }
  })
})
