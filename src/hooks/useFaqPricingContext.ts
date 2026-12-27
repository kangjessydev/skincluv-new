// src/hooks/useFaqPricingContext.ts
// Pengambil harga paket aktif Skincluv Sintesis dari public.subscription_tiers (HTTP 200 untuk anon).

import { useMemo } from 'react'
import { getTierDailyPriceText, useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { evaluateTierPromoStatus } from '@/utils/tierPromoHelpers'

export interface FaqPricingContext {
  loading: boolean
  complyPriceText: string | null
  complyOriginalPriceText: string | null
  complyDailyText: string | null
  complyPromoEndsText: string | null
  brandSuitePriceText: string | null
  brandSuiteDailyText: string | null
}

export function useFaqPricingContext(): FaqPricingContext {
  const { tiers, loading } = useSubscriptionTiers({ paidOnly: true })

  return useMemo(() => {
    const complyTier = tiers.find((t) => t.slug.toLowerCase() === 'comply_monthly')
    const brandSuiteTier = tiers.find((t) => t.slug.toLowerCase() === 'brand_suite_monthly')

    const complyPromo = complyTier ? evaluateTierPromoStatus(complyTier) : null
    const complyActivePromo = complyPromo?.status === 'active'

    return {
      loading,
      complyPriceText:
        complyTier && Number.isFinite(complyTier.price_idr)
          ? `Rp ${complyTier.price_idr.toLocaleString('id-ID')}`
          : null,
      complyOriginalPriceText:
        complyActivePromo &&
        complyTier &&
        typeof complyTier.original_price_idr === 'number' &&
        Number.isFinite(complyTier.original_price_idr)
          ? `Rp ${complyTier.original_price_idr.toLocaleString('id-ID')}`
          : null,
      complyDailyText: complyTier ? getTierDailyPriceText(complyTier.price_idr) : null,
      complyPromoEndsText: complyActivePromo ? (complyPromo?.endsAtLabel ?? null) : null,
      brandSuitePriceText:
        brandSuiteTier && Number.isFinite(brandSuiteTier.price_idr)
          ? `Rp ${brandSuiteTier.price_idr.toLocaleString('id-ID')}`
          : null,
      brandSuiteDailyText: brandSuiteTier ? getTierDailyPriceText(brandSuiteTier.price_idr) : null,
    }
  }, [tiers, loading])
}
