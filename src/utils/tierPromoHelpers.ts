// src/utils/tierPromoHelpers.ts
// Pure Supabase-free pricing tier display & time-boxed promo evaluator (Invariants 15, 18 & 26).

export interface PricingTier {
  id?: string
  slug: string
  name: string
  price_idr: number
  original_price_idr?: number | null
  promo_ends_at?: string | null
  features_list?: string[] | null
  promo_badge?: string | null
  is_popular?: boolean
  is_active?: boolean
}

export type PromoStatus = 'none' | 'active' | 'expired'

export function evaluateTierPromoStatus(
  tier: Pick<PricingTier, 'price_idr' | 'original_price_idr' | 'promo_ends_at'>,
  nowMs: number = Date.now()
): { status: PromoStatus; endsAtDate: Date | null; endsAtLabel: string | null } {
  const hasLowerPromoPrice =
    typeof tier.original_price_idr === 'number' &&
    Number.isFinite(tier.original_price_idr) &&
    tier.original_price_idr > tier.price_idr &&
    tier.price_idr > 0

  if (!hasLowerPromoPrice || !tier.promo_ends_at) {
    return { status: 'none', endsAtDate: null, endsAtLabel: null }
  }

  const endDate = new Date(tier.promo_ends_at)
  if (!Number.isFinite(endDate.getTime())) {
    return { status: 'none', endsAtDate: null, endsAtLabel: null }
  }

  const endsAtLabel = endDate.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  if (endDate.getTime() <= nowMs) {
    return { status: 'expired', endsAtDate: endDate, endsAtLabel }
  }

  return { status: 'active', endsAtDate: endDate, endsAtLabel }
}

export function stripLeadingEmoji(text?: string | null): string {
  if (!text) return ''
  return text.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim()
}

export function formatTierDisplayName(slug: string, rawName?: string | null): string {
  const s = slug.toLowerCase().trim()
  const cleaned = rawName?.trim()
  if (s === 'free') return cleaned || 'Alat Gratis (Free)'
  if (s === 'comply_monthly') return cleaned || 'Skincluv Comply'
  if (s === 'brand_suite_monthly') return cleaned || 'Skincluv Brand Suite'
  if (s === 'glow') return 'Skincluv GLOW'
  if (s === 'premium' || s === 'pro') return 'Skincluv PRO'
  return cleaned || slug
}

export function getTierDailyPriceText(priceIdr: number): string {
  if (!Number.isFinite(priceIdr) || priceIdr <= 0) return 'Rp 0'
  const daily = Math.round(priceIdr / 30)
  return `~Rp ${daily.toLocaleString('id-ID')}`
}
