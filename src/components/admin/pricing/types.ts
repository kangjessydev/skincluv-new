export interface AdminTier {
  id: string
  slug: string
  name: string
  price_idr: number
  original_price_idr?: number | null
  promo_ends_at?: string | null
  features_list?: string[] | null
  promo_badge?: string | null
  is_popular?: boolean
  is_active: boolean
}

export interface AdminFeature {
  id: string
  slug: string
  name: string
  credit_cost: number
  is_active: boolean
}

export interface QuotaConfigRecord {
  id: string
  tier_id: string
  feature_id: string
  monthly_limit: number
}

export interface PricingFeedback {
  type: 'success' | 'error'
  message: string
}

export const LOCKED_INVARIANT_SLUGS = ['face_validation', 'universal_ai'] as const

export function isLockedInvariantFeature(slug: string): boolean {
  return slug === 'face_validation' || slug === 'universal_ai'
}

export function isFreeTier(slug: string): boolean {
  return slug.trim().toLowerCase() === 'free'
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
