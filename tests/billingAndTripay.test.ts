import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  extractSafeEdgeError,
  formatInvoiceCountdown,
  isSafeTripayUrl,
  isValidTripayRef,
  parseTripayInstructions,
  resolveCheckoutPlanParam,
  resolveInvoicePlan,
  resolveInvoiceStatus,
  type InvoiceRecord,
} from '@/utils/tripayHelpers'
import {
  getInvoiceAmounts,
  getInvoicePlanTitle,
  getInvoiceStatusMeta,
  matchesInvoiceFilterAndSearch,
} from '@/utils/invoiceHistoryHelpers'
import {
  DEFAULT_FEATURE_CREDIT_COSTS,
  getDaysRemaining,
  getFeatureCreditCost,
  getSubscriptionBadgeMeta,
  getSubscriptionTier,
  hasPaidAiQuota,
  isSubscriptionExpired,
  setDynamicCreditCosts,
} from '@/utils/subscriptionHelpers'

function makeInvoice(overrides: Partial<InvoiceRecord> = {}): InvoiceRecord {
  return {
    id: 'inv-1',
    merchant_ref: 'SC-GLOW-001',
    reference: 'T123456',
    amount_idr: 39000,
    total_amount_idr: 40500,
    plan: 'GLOW',
    status: 'UNPAID',
    checkout_url: 'https://tripay.co.id/checkout/T123456',
    pay_url: null,
    qr_url: null,
    expired_at: '2026-12-15T04:00:00.000Z',
    ...overrides,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-15T03:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
  setDynamicCreditCosts({ ...DEFAULT_FEATURE_CREDIT_COSTS })
})

describe('tripayHelpers — Allowlist URL, Validasi Ref & Status Invoice', () => {
  it('memvalidasi allowlist URL Tripay dan menolak domain palsu / non-HTTPS', () => {
    expect(isSafeTripayUrl('https://tripay.co.id/checkout/T123')).toBe(true)
    expect(isSafeTripayUrl('https://sandbox.tripay.co.id/pay/T123')).toBe(true)
    expect(isSafeTripayUrl('http://tripay.co.id/checkout/T123')).toBe(false)
    expect(isSafeTripayUrl('https://evil-tripay.co.id/checkout/T123')).toBe(false)
    expect(isSafeTripayUrl('https://tripay.co.id.evil.com/checkout/T123')).toBe(false)
    expect(isSafeTripayUrl('https://tripay.co.id@evil.com/checkout/T123')).toBe(false)
    expect(isSafeTripayUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeTripayUrl('')).toBe(false)
    expect(isSafeTripayUrl(null)).toBe(false)
  })

  it('menguji BVA panjang referensi Tripay (2, 3, 80, 81) dan vektor path traversal', () => {
    expect(isValidTripayRef('AB')).toBe(false)
    expect(isValidTripayRef('ABC')).toBe(true)
    expect(isValidTripayRef('T'.repeat(80))).toBe(true)
    expect(isValidTripayRef('T'.repeat(81))).toBe(false)
    expect(isValidTripayRef('../etc/passwd')).toBe(false)
    expect(isValidTripayRef("' OR 1=1")).toBe(false)
    expect(isValidTripayRef('T123 456')).toBe(false)
    expect(isValidTripayRef('  SC_REF-01  ')).toBe(true)
  })

  it('memetakan parameter checkout & plan invoice secara deterministik', () => {
    expect(resolveCheckoutPlanParam('glow')).toEqual({
      planApi: 'GLOW',
      tierSlug: 'glow',
      isGlow: true,
      title: 'Skincluv GLOW (Akses 30 Hari)',
      quotaLabel: '100 Kuota Universal AI / 30 Hari',
    })
    expect(resolveCheckoutPlanParam('PRO')).toEqual({
      planApi: 'PREMIUM',
      tierSlug: 'premium',
      isGlow: false,
      title: 'Skincluv PRO (Akses 30 Hari)',
      quotaLabel: '500 Kuota Universal AI / 30 Hari',
    })
    expect(resolveCheckoutPlanParam('free')).toBeNull()

    expect(resolveInvoicePlan({ plan: 'GLOW' }).shortLabel).toBe('GLOW')
    expect(resolveInvoicePlan({ plan: 'PREMIUM' }).shortLabel).toBe('PRO')
    expect(resolveInvoicePlan({ plan: '' }, true).shortLabel).toBe('GLOW')
    expect(resolveInvoicePlan(null, false).shortLabel).toBe('PRO')
  })

  it('menghormati status terminal & SETTLEMENT_PENDING serta batas kadaluwarsa BVA', () => {
    const past = '2026-12-15T02:59:59.000Z'
    const exactNow = '2026-12-15T03:00:00.000Z'
    const future1s = '2026-12-15T03:00:01.000Z'

    expect(resolveInvoiceStatus('UNPAID', past, true)).toBe('SETTLEMENT_PENDING')
    expect(resolveInvoiceStatus('SETTLEMENT_PENDING', past, false)).toBe('SETTLEMENT_PENDING')
    expect(resolveInvoiceStatus('PAID', past, false)).toBe('PAID')
    expect(resolveInvoiceStatus('FAILED', past, false)).toBe('FAILED')
    expect(resolveInvoiceStatus('REFUND', past, false)).toBe('REFUND')
    expect(resolveInvoiceStatus('UNPAID', exactNow, false)).toBe('EXPIRED')
    expect(resolveInvoiceStatus('UNPAID', future1s, false)).toBe('UNPAID')
  })

  it('memformat countdown invoice & menyaring error konfigurasi Tripay', async () => {
    expect(formatInvoiceCountdown(null)).toEqual({ text: '-', isExpired: false })
    expect(formatInvoiceCountdown('bad-date')).toEqual({ text: '-', isExpired: false })
    expect(formatInvoiceCountdown('2026-12-15T03:00:00.000Z')).toEqual({
      text: 'Kedaluwarsa',
      isExpired: true,
    })
    expect(formatInvoiceCountdown('2026-12-15T04:01:01.000Z')).toEqual({
      text: '01:01:01',
      isExpired: false,
    })

    const hiddenCfgErr = {
      context: { json: async () => ({ error: 'Payment gateway not configured: missing key' }) },
    }
    expect(await extractSafeEdgeError(hiddenCfgErr, 'Fallback')).toBe(
      'Layanan pembayaran sedang dalam pemeliharaan sementara. Silakan coba beberapa saat lagi.'
    )
    expect(await extractSafeEdgeError(new Error('Koneksi timeout'), 'Fallback')).toBe('Koneksi timeout')
    expect(await extractSafeEdgeError(null, 'Fallback')).toBe('Fallback')

    expect(parseTripayInstructions('invalid')).toEqual([])
    expect(parseTripayInstructions([{ title: 'ATM', steps: ['Step 1'] }, { title: 'Bad' }])).toEqual([
      { title: 'ATM', steps: ['Step 1'] },
    ])
  })
})

describe('invoiceHistoryHelpers — Kalkulasi Fee & Filter Pencarian', () => {
  it('menghitung amount utama, fallback total=null/0, dan mencegah feeAmount negatif', () => {
    expect(getInvoiceAmounts(makeInvoice({ amount_idr: 39000, total_amount_idr: 40500 }))).toEqual({
      primaryAmount: 40500,
      baseAmount: 39000,
      feeAmount: 1500,
    })
    expect(getInvoiceAmounts(makeInvoice({ amount_idr: 39000, total_amount_idr: null }))).toEqual({
      primaryAmount: 39000,
      baseAmount: 39000,
      feeAmount: 0,
    })
    expect(getInvoiceAmounts(makeInvoice({ amount_idr: 39000, total_amount_idr: 35000 }))).toEqual({
      primaryAmount: 35000,
      baseAmount: 39000,
      feeAmount: 0,
    })
  })

  it('memfilter status unpaid (termasuk SETTLEMENT_PENDING) & pencarian teks bebas', () => {
    const unpaid = makeInvoice()
    expect(matchesInvoiceFilterAndSearch(unpaid, 'unpaid', '', true)).toBe(true)
    expect(matchesInvoiceFilterAndSearch(unpaid, 'paid', '', false)).toBe(false)
    expect(matchesInvoiceFilterAndSearch(unpaid, 'all', 'Skincluv GLOW')).toBe(true)
    expect(matchesInvoiceFilterAndSearch(unpaid, 'all', 'aktivasi diproses', true)).toBe(true)
    expect(matchesInvoiceFilterAndSearch(unpaid, 'all', 'NOT-FOUND')).toBe(false)

    expect(getInvoicePlanTitle('premium')).toBe('Skincluv PRO — 30 Hari')
    expect(getInvoicePlanTitle(null)).toBe('Paket Akses Skincluv')
    expect(getInvoiceStatusMeta('SETTLEMENT_PENDING').shortLabel).toBe('Aktivasi Diproses')
  })
})

describe('subscriptionHelpers — Masa Aktif, Badge Paket Sintesis & Entitlements', () => {
  it('mengevaluasi masa aktif langganan dengan BVA ms & Invarian 2 face_validation=0', () => {
    expect(isSubscriptionExpired(null)).toBe(true)
    expect(isSubscriptionExpired({ status: 'inactive', expires_at: '2026-12-20T00:00:00.000Z' })).toBe(true)
    expect(isSubscriptionExpired({ status: 'active', expires_at: 'invalid-date' })).toBe(true)
    expect(isSubscriptionExpired({ status: 'active', expires_at: '2026-12-15T02:59:59.999Z' })).toBe(true)
    expect(isSubscriptionExpired({ status: 'active', expires_at: '2026-12-15T03:00:00.000Z' })).toBe(true)
    expect(isSubscriptionExpired({ status: 'active', expires_at: '2026-12-15T03:00:00.001Z' })).toBe(false)

    const activePro = {
      status: 'active',
      expires_at: '2026-12-16T03:00:00.000Z',
      subscription_tiers: { slug: 'premium', name: 'Skincluv PRO' },
    }
    expect(getDaysRemaining(activePro)).toBe(1)
    expect(getSubscriptionTier(activePro)).toBe('pro')
    expect(hasPaidAiQuota(activePro)).toBe(true)
    expect(getSubscriptionTier({ status: 'active', tier_slug: 'glow', expires_at: null })).toBe('glow')
    expect(getSubscriptionTier(null)).toBe('free')

    expect(getFeatureCreditCost('face_validation')).toBe(0)
    expect(getFeatureCreditCost('face_analysis')).toBe(5)
    setDynamicCreditCosts({ face_analysis: 4 })
    expect(getFeatureCreditCost('face_analysis')).toBe(4)
  })

  it('menghasilkan badge Comply & Brand Suite yang akurat (bukan Free/Standar) untuk pelanggan aktif', () => {
    const activeComply = {
      status: 'active',
      expires_at: '2026-12-30T03:00:00.000Z',
      subscription_tiers: { slug: 'comply_monthly', name: 'Skincluv Comply' },
    }
    expect(getSubscriptionBadgeMeta(activeComply)).toEqual({
      tier: 'comply',
      shortLabel: 'Comply',
      fullLabel: 'Skincluv Comply',
      statusLabel: 'Aktif',
      isPaid: true,
      isHighlight: false,
      defaultRewriteLimit: 100,
      maxWidgetSkus: 0,
    })

    const activeBrandSuite = {
      status: 'active',
      expires_at: '2026-12-30T03:00:00.000Z',
      subscription_tiers: { slug: 'brand_suite_monthly', name: 'Skincluv Brand Suite' },
    }
    expect(getSubscriptionBadgeMeta(activeBrandSuite)).toEqual({
      tier: 'brand_suite',
      shortLabel: 'Brand Suite',
      fullLabel: 'Skincluv Brand Suite',
      statusLabel: 'Aktif',
      isPaid: true,
      isHighlight: true,
      defaultRewriteLimit: 300,
      maxWidgetSkus: 30,
    })

    const expiredBrandSuite = {
      status: 'active',
      expires_at: '2026-12-15T02:59:59.000Z',
      subscription_tiers: { slug: 'brand_suite_monthly', name: 'Skincluv Brand Suite' },
    }
    expect(getSubscriptionBadgeMeta(expiredBrandSuite)).toMatchObject({
      tier: 'free',
      shortLabel: 'Free',
      statusLabel: 'Standar',
      isPaid: false,
      defaultRewriteLimit: 3,
    })
    expect(getSubscriptionBadgeMeta(null)).toMatchObject({
      tier: 'free',
      shortLabel: 'Free',
      statusLabel: 'Standar',
      isPaid: false,
    })
  })
})
