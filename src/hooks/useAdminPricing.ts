import { useCallback, useEffect, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  fetchPricingMatrixData,
  saveTierBulletPoints,
  updateFeatureCreditCost,
  updateSubscriptionTier,
  upsertQuotaLimit,
} from '@/components/admin/pricing/pricingService'
import type {
  AdminFeature,
  AdminTier,
  PricingFeedback,
  QuotaConfigRecord,
} from '@/components/admin/pricing/types'

export function useAdminPricing() {
  const [tiers, setTiers] = useState<AdminTier[]>([])
  const [features, setFeatures] = useState<AdminFeature[]>([])
  const [quotaMap, setQuotaMap] = useState<Record<string, QuotaConfigRecord>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<PricingFeedback | null>(null)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadData = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const data = await fetchPricingMatrixData()
      if (!isMountedRef.current || seq !== reqSeqRef.current) return
      setTiers(data.tiers)
      setFeatures(data.features)
      setQuotaMap(data.quotaMap)
    } catch (err) {
      console.error('[useAdminPricing] loadData error:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal memuat Paket Akses dan kuota AI.'))
      }
    } finally {
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const commitTierUpdate = useCallback(
    async (tier: AdminTier, updates: Partial<AdminTier>): Promise<boolean> => {
      const res = await updateSubscriptionTier(tier, updates)
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.errorMessage || 'Gagal memperbarui paket.' })
        return false
      }
      setFeedback({ type: 'success', message: `Paket ${tier.name} berhasil diperbarui.` })
      await loadData()
      return true
    },
    [loadData]
  )

  const commitBulletPoints = useCallback(
    async (tier: AdminTier, bullets: string[]): Promise<{ ok: boolean; errorMessage?: string }> => {
      const res = await saveTierBulletPoints(tier.id, bullets)
      if (!res.ok) return res
      setFeedback({
        type: 'success',
        message: `Daftar poin keunggulan untuk ${tier.name} berhasil disimpan.`,
      })
      await loadData()
      return { ok: true }
    },
    [loadData]
  )

  const commitCreditCost = useCallback(
    async (feature: AdminFeature, newCost: number): Promise<boolean> => {
      const res = await updateFeatureCreditCost(feature, newCost)
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: res.errorMessage || 'Gagal memperbarui biaya AI Credits.',
        })
        return false
      }
      setFeedback({
        type: 'success',
        message: `Biaya ${feature.name} berhasil diperbarui menjadi ${newCost} AI Credits.`,
      })
      await loadData()
      return true
    },
    [loadData]
  )

  const commitQuotaLimit = useCallback(
    async (tierId: string, featureId: string, newLimit: number): Promise<boolean> => {
      const res = await upsertQuotaLimit(tierId, featureId, newLimit)
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: res.errorMessage || 'Gagal menyimpan batas kuota bulanan.',
        })
        return false
      }
      setFeedback({
        type: 'success',
        message:
          newLimit === -1
            ? 'Kuota bulanan berhasil disetel ke Unlimited (-1).'
            : `Kuota bulanan berhasil diperbarui menjadi ${newLimit.toLocaleString('id-ID')} req.`,
      })
      await loadData()
      return true
    },
    [loadData]
  )

  return {
    tiers,
    features,
    quotaMap,
    isLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    commitTierUpdate,
    commitBulletPoints,
    commitCreditCost,
    commitQuotaLimit,
  }
}
