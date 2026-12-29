// src/utils/tripayHelpers.ts
// Safe types, plan resolver (DB invoice.plan), channel gating < Rp 50k & Tripay URL/ref validator.

export interface PaymentChannel {
  code: string
  name: string
  category: 'qris' | 'va' | 'retail'
  iconLabel: string
}

export interface InvoiceRecord {
  id: string
  merchant_ref: string
  reference: string | null
  user_id?: string | null
  amount_idr: number
  total_amount_idr: number | null
  plan: string
  status: string
  checkout_url: string | null
  pay_url: string | null
  qr_url: string | null
  expired_at: string | null
  paid_at?: string | null
  created_at?: string
}

export interface TripayInstructionGroup {
  title?: string
  steps?: string[]
}

export interface SafeTripayDetail {
  reference?: string
  payment_method?: string
  payment_name?: string
  pay_code?: string
  qr_url?: string
  qr_string?: string
  checkout_url?: string
  status?: string
  expired_time?: number
  total_fee?: number
  instructions?: unknown
}

export interface TripayCheckStatusResponse {
  success?: boolean
  status?: string
  is_paid?: boolean
  settlement_error?: boolean
  invoice?: InvoiceRecord
  tripay_detail?: SafeTripayDetail | null
  error?: string
}

export type NormalizedInvoiceStatus =
  | 'PAID'
  | 'UNPAID'
  | 'SETTLEMENT_PENDING'
  | 'EXPIRED'
  | 'FAILED'
  | 'REFUND'

export const TRIPAY_REF_REGEX = /^[A-Za-z0-9_-]{3,80}$/
export const MIN_VA_RETAIL_AMOUNT_IDR = 50_000

export const PUBLIC_INVOICE_SELECT =
  'id, merchant_ref, reference, user_id, amount_idr, total_amount_idr, plan, status, checkout_url, pay_url, qr_url, expired_at, paid_at, created_at'

export const PAYMENT_CHANNELS: PaymentChannel[] = [
  { code: 'QRIS', name: 'QRIS (Semua Bank & E-Wallet)', category: 'qris', iconLabel: 'Instan' },
  { code: 'SHOPEEPAY', name: 'ShopeePay', category: 'qris', iconLabel: 'E-Wallet' },
  { code: 'DANA', name: 'DANA', category: 'qris', iconLabel: 'E-Wallet' },
  { code: 'OVO', name: 'OVO', category: 'qris', iconLabel: 'E-Wallet' },
  { code: 'BRIVA', name: 'BRI Virtual Account', category: 'va', iconLabel: 'Bank BRI' },
  { code: 'BCAVA', name: 'BCA Virtual Account', category: 'va', iconLabel: 'Bank BCA' },
  { code: 'MANDIRIVA', name: 'Mandiri Virtual Account', category: 'va', iconLabel: 'Mandiri' },
  { code: 'BNIVA', name: 'BNI Virtual Account', category: 'va', iconLabel: 'Bank BNI' },
  { code: 'PERMATAVA', name: 'Permata Virtual Account', category: 'va', iconLabel: 'Permata' },
  { code: 'ALFAMART', name: 'Alfamart / Alfamidi', category: 'retail', iconLabel: 'Retail' },
  { code: 'INDOMARET', name: 'Indomaret', category: 'retail', iconLabel: 'Retail' },
]

export function isChannelAllowedForAmount(channelCode: string, amountIdr?: number | null): boolean {
  const code = channelCode.trim().toUpperCase()
  const ch = PAYMENT_CHANNELS.find((item) => item.code === code)
  if (!ch) return false
  if (typeof amountIdr === 'number' && Number.isFinite(amountIdr) && amountIdr < MIN_VA_RETAIL_AMOUNT_IDR) {
    return ch.category === 'qris'
  }
  return true
}

export function getEligiblePaymentChannels(amountIdr?: number | null): PaymentChannel[] {
  if (typeof amountIdr === 'number' && Number.isFinite(amountIdr) && amountIdr < MIN_VA_RETAIL_AMOUNT_IDR) {
    return PAYMENT_CHANNELS.filter((item) => item.category === 'qris')
  }
  return PAYMENT_CHANNELS
}

export function isValidTripayRef(ref?: string | null): boolean {
  return typeof ref === 'string' && TRIPAY_REF_REGEX.test(ref.trim())
}

export function isSafeTripayUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:') return false
    return parsed.hostname === 'tripay.co.id' || parsed.hostname.endsWith('.tripay.co.id')
  } catch {
    return false
  }
}

export interface ResolvedCheckoutPlan {
  planApi: 'COMPLY_MONTHLY' | 'BRAND_SUITE_MONTHLY' | 'GLOW' | 'PREMIUM'
  tierSlug: 'comply_monthly' | 'brand_suite_monthly' | 'glow' | 'premium'
  isGlow: boolean
  title: string
  quotaLabel: string
}

export function resolveCheckoutPlanParam(rawPlan?: string | null): ResolvedCheckoutPlan | null {
  const normalized = String(rawPlan || '').toLowerCase().trim()
  if (normalized === 'comply_monthly' || normalized === 'comply') {
    return {
      planApi: 'COMPLY_MONTHLY',
      tierSlug: 'comply_monthly',
      isGlow: false,
      title: 'Skincluv Comply (Akses 30 Hari)',
      quotaLabel: '100x / bulan Tulis Ulang Aman (AI) + Cek Skrip & Bahan',
    }
  }
  if (
    normalized === 'brand_suite_monthly' ||
    normalized === 'brand_suite' ||
    normalized === 'brandsuite' ||
    normalized === 'brand-suite'
  ) {
    return {
      planApi: 'BRAND_SUITE_MONTHLY',
      tierSlug: 'brand_suite_monthly',
      isGlow: false,
      title: 'Skincluv Brand Suite (Akses 30 Hari)',
      quotaLabel: 'Link Konsultasi Toko + 30 produk + 300x Tulis Ulang Aman (AI)',
    }
  }
  if (normalized === 'glow') {
    return {
      planApi: 'GLOW',
      tierSlug: 'glow',
      isGlow: true,
      title: 'Skincluv GLOW (Akses 30 Hari)',
      quotaLabel: '100 Kuota Universal AI / 30 Hari',
    }
  }
  if (normalized === 'premium' || normalized === 'pro') {
    return {
      planApi: 'PREMIUM',
      tierSlug: 'premium',
      isGlow: false,
      title: 'Skincluv PRO (Akses 30 Hari)',
      quotaLabel: '500 Kuota Universal AI / 30 Hari',
    }
  }
  return null
}

export function resolveInvoicePlan(
  invoice?: Partial<InvoiceRecord> | null,
  fallbackIsGlow = false
): {
  isGlow: boolean
  isBrandSuite: boolean
  shortLabel: 'COMPLY' | 'BRAND SUITE' | 'GLOW' | 'PRO'
  fullTitle: string
  quotaLabel: string
} {
  const rawPlan = String(invoice?.plan || '').toUpperCase().trim()
  if (rawPlan === 'COMPLY_MONTHLY' || rawPlan === 'COMPLY') {
    return {
      isGlow: false, isBrandSuite: false, shortLabel: 'COMPLY',
      fullTitle: 'Skincluv Comply (Akses 30 Hari)',
      quotaLabel: '100x / bulan Tulis Ulang Aman (AI) & Cek Skrip & Bahan',
    }
  }
  if (['BRAND_SUITE_MONTHLY', 'BRAND_SUITE', 'BRANDSUITE', 'BRAND-SUITE'].includes(rawPlan)) {
    return {
      isGlow: false, isBrandSuite: true, shortLabel: 'BRAND SUITE',
      fullTitle: 'Skincluv Brand Suite (Akses 30 Hari)',
      quotaLabel: '1 Link Konsultasi Toko + 30 produk + 300x Tulis Ulang Aman (AI)',
    }
  }
  const isGlow = rawPlan === 'GLOW' ? true : rawPlan === 'PREMIUM' || rawPlan === 'PRO' ? false : fallbackIsGlow
  return isGlow
    ? { isGlow: true, isBrandSuite: false, shortLabel: 'GLOW', fullTitle: 'Skincluv GLOW (Akses 30 Hari)', quotaLabel: '100 Kuota Universal AI / 30 Hari' }
    : { isGlow: false, isBrandSuite: false, shortLabel: 'PRO', fullTitle: 'Skincluv PRO (Akses 30 Hari)', quotaLabel: '500 Kuota Universal AI / 30 Hari' }
}

export function resolveInvoiceStatus(
  rawStatus?: string | null,
  expiredAt?: string | null,
  settlementError?: boolean
): NormalizedInvoiceStatus {
  const upper = String(rawStatus || 'UNPAID').toUpperCase().trim()
  if (settlementError || upper === 'SETTLEMENT_PENDING') return 'SETTLEMENT_PENDING'
  if (upper === 'PAID') return 'PAID'
  if (upper === 'EXPIRED') return 'EXPIRED'
  if (upper === 'FAILED') return 'FAILED'
  if (upper === 'REFUND') return 'REFUND'
  if (expiredAt) {
    const expMs = new Date(expiredAt).getTime()
    if (Number.isFinite(expMs) && expMs <= Date.now()) return 'EXPIRED'
  }
  return 'UNPAID'
}

export function formatInvoiceCountdown(expiredAt?: string | null): {
  text: string
  isExpired: boolean
} {
  if (!expiredAt) return { text: '-', isExpired: false }
  const expMs = new Date(expiredAt).getTime()
  if (!Number.isFinite(expMs)) return { text: '-', isExpired: false }
  const diff = expMs - Date.now()
  if (diff <= 0) return { text: 'Kedaluwarsa', isExpired: true }
  const hours = Math.floor(diff / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  const seconds = Math.floor((diff % 60_000) / 1_000)
  return {
    text: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    isExpired: false,
  }
}

export async function extractSafeEdgeError(error: unknown, fallback: string): Promise<string> {
  let msg = error instanceof Error ? error.message : ''
  const errObj = error as { context?: { json?: () => Promise<{ error?: string }> } } | null
  if (errObj?.context && typeof errObj.context.json === 'function') {
    try {
      const parsed = await errObj.context.json()
      if (typeof parsed?.error === 'string' && parsed.error.trim()) {
        msg = parsed.error.trim()
      }
    } catch {
      // Ignore malformed JSON body from Edge error response
    }
  }
  if (!msg) return fallback
  if (msg.toLowerCase().includes('payment gateway not configured')) {
    return 'Layanan pembayaran sedang dalam pemeliharaan sementara. Silakan coba beberapa saat lagi.'
  }
  return msg
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function parseTripayInstructions(raw: unknown): TripayInstructionGroup[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (grp): grp is TripayInstructionGroup =>
      Boolean(grp && typeof grp === 'object' && Array.isArray((grp as TripayInstructionGroup).steps))
  )
}
