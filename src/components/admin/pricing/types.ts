export const SINTESIS_TIER_SLUGS = [
  'free',
  'comply_monthly',
  'brand_suite_monthly',
] as const

export type SintesisTierSlug = (typeof SINTESIS_TIER_SLUGS)[number]

export const MIN_SAFE_REWRITE_LIMIT = 1
export const MAX_SAFE_REWRITE_LIMIT = 500
export const MAX_WIDGET_SKU_LIMIT = 30

export interface TierQuotaUpdate {
  safe_rewrite_monthly_limit?: number
  max_widget_skus?: number
}

export interface AdminTier {
  id: string
  slug: string
  name: string
  price_idr: number
  original_price_idr?: number | null
  promo_ends_at?: string | null
  features: Record<string, unknown>
  features_list?: string[] | null
  promo_badge?: string | null
  is_popular?: boolean
  is_active: boolean
}

export interface PricingFeedback {
  type: 'success' | 'error'
  message: string
}

export function isSintesisTier(slug: string): boolean {
  const normalized = slug.trim().toLowerCase()
  return (SINTESIS_TIER_SLUGS as readonly string[]).includes(normalized)
}

export function isFreeTier(slug: string): boolean {
  return slug.trim().toLowerCase() === 'free'
}

export function extractTierQuotas(tier: Pick<AdminTier, 'slug' | 'features'>): {
  safeRewriteMonthlyLimit: number
  maxWidgetSkus: number
  hostedWidgetEnabled: boolean
} {
  const slug = tier.slug.trim().toLowerCase()
  const rawRewrite = tier.features.safe_rewrite_monthly_limit
  const rawSkus = tier.features.max_widget_skus

  const defaultRewrite =
    slug === 'brand_suite_monthly' ? 300 : slug === 'comply_monthly' ? 100 : 3
  const defaultSkus = slug === 'brand_suite_monthly' ? 30 : 0

  const safeRewriteMonthlyLimit =
    typeof rawRewrite === 'number' && Number.isInteger(rawRewrite) && rawRewrite >= 1
      ? rawRewrite
      : defaultRewrite

  const maxWidgetSkus =
    typeof rawSkus === 'number' && Number.isInteger(rawSkus) && rawSkus >= 0
      ? rawSkus
      : defaultSkus

  return {
    safeRewriteMonthlyLimit,
    maxWidgetSkus,
    hostedWidgetEnabled: maxWidgetSkus > 0 || tier.features.hosted_widget === true,
  }
}

export function computeTierDiscount(
  priceIdr: number,
  originalPriceIdr?: number | null
): { hasDiscount: boolean; discountPct: number } {
  const orig = originalPriceIdr ?? 0
  if (orig > priceIdr && priceIdr > 0) {
    return {
      hasDiscount: true,
      discountPct: Math.round(((orig - priceIdr) / orig) * 100),
    }
  }
  return { hasDiscount: false, discountPct: 0 }
}
