// src/hooks/useFaqPricingContext.ts
// Pengambil harga tier & tarif fitur AI aktual dari PostgreSQL untuk konten FAQ (Invarian 15/18/23).

import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getTierDailyPriceText, useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { DEFAULT_FEATURE_CREDIT_COSTS } from '@/utils/subscriptionHelpers'

export interface FaqPricingContext {
  loading: boolean
  glowPriceText: string | null
  glowDailyText: string | null
  glowQuotaText: string
  proPriceText: string | null
  proDailyText: string | null
  proQuotaText: string
  faceCost: number
  ingredientCost: number
  chatCost: number
}

function formatUniversalQuotaText(limit: number | undefined): string {
  if (typeof limit !== 'number' || !Number.isFinite(limit) || limit === 0) {
    return 'Kuota Universal AI sesuai paket aktif'
  }
  if (limit < 0) return 'Kuota Universal AI Tanpa Batas'
  return `${limit.toLocaleString('id-ID')} Kuota Universal AI`
}

export function useFaqPricingContext(): FaqPricingContext {
  const { tiers, loading: tiersLoading } = useSubscriptionTiers({ paidOnly: true })
  const [limitsByTier, setLimitsByTier] = useState<Record<string, number>>({})
  const [featureCosts, setFeatureCosts] = useState<Record<string, number>>({
    ...DEFAULT_FEATURE_CREDIT_COSTS,
  })
  const [metaLoading, setMetaLoading] = useState(true)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    async function loadMeta() {
      try {
        const { data: features, error: featErr } = await supabase
          .from('ai_features')
          .select('id, slug, credit_cost')

        if (featErr || !isMountedRef.current) return

        const costMap: Record<string, number> = { ...DEFAULT_FEATURE_CREDIT_COSTS }
        let universalAiId: string | null = null

        for (const row of features || []) {
          if (typeof row.credit_cost === 'number') {
            costMap[row.slug] = row.credit_cost
          }
          if (row.slug === 'universal_ai') {
            universalAiId = row.id
          }
        }
        setFeatureCosts(costMap)

        if (universalAiId) {
          const { data: configs, error: cfgErr } = await supabase
            .from('quota_configs')
            .select('tier_id, monthly_limit')
            .eq('feature_id', universalAiId)

          if (!cfgErr && isMountedRef.current) {
            const limitMap: Record<string, number> = {}
            for (const cfg of configs || []) {
              if (cfg.tier_id && typeof cfg.monthly_limit === 'number') {
                limitMap[cfg.tier_id] = cfg.monthly_limit
              }
            }
            setLimitsByTier(limitMap)
          }
        }
      } catch (err) {
        console.warn('[useFaqPricingContext] Failed loading feature metadata:', err)
      } finally {
        if (isMountedRef.current) setMetaLoading(false)
      }
    }

    void loadMeta()
  }, [])

  return useMemo(() => {
    const glowTier = tiers.find((t) => t.slug.toLowerCase() === 'glow')
    const proTier = tiers.find((t) => ['premium', 'pro'].includes(t.slug.toLowerCase()))

    return {
      loading: tiersLoading || metaLoading,
      glowPriceText:
        glowTier && Number.isFinite(glowTier.price_idr)
          ? `Rp ${glowTier.price_idr.toLocaleString('id-ID')}`
          : null,
      glowDailyText: glowTier ? getTierDailyPriceText(glowTier.price_idr) : null,
      glowQuotaText: formatUniversalQuotaText(glowTier?.id ? limitsByTier[glowTier.id] : undefined),
      proPriceText:
        proTier && Number.isFinite(proTier.price_idr)
          ? `Rp ${proTier.price_idr.toLocaleString('id-ID')}`
          : null,
      proDailyText: proTier ? getTierDailyPriceText(proTier.price_idr) : null,
      proQuotaText: formatUniversalQuotaText(proTier?.id ? limitsByTier[proTier.id] : undefined),
      faceCost: featureCosts.face_analysis ?? DEFAULT_FEATURE_CREDIT_COSTS.face_analysis,
      ingredientCost: featureCosts.ingredient_scan ?? DEFAULT_FEATURE_CREDIT_COSTS.ingredient_scan,
      chatCost: featureCosts.chatbot ?? DEFAULT_FEATURE_CREDIT_COSTS.chatbot,
    }
  }, [tiers, tiersLoading, metaLoading, limitsByTier, featureCosts])
}
