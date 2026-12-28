import { useCallback, useEffect, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  fetchPricingMatrixData,
  saveTierBulletPoints,
  updateSubscriptionTier,
  updateTierFeatureQuotas,
} from '@/components/admin/pricing/pricingService'
import type {
  AdminTier,
  PricingFeedback,
  TierQuotaUpdate,
} from '@/components/admin/pricing/types'

export function useAdminPricing() {
  const [tiers, setTiers] = useState<AdminTier[]>([])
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
    } catch (err) {
      console.error('[useAdminPricing] loadData error:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal memuat Paket Akses dan kuota Sintesis.'))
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

  const commitTierQuotas = useCallback(
    async (tier: AdminTier, updates: TierQuotaUpdate): Promise<boolean> => {
      const res = await updateTierFeatureQuotas(tier, updates)
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: res.errorMessage || 'Gagal menyimpan kuota fitur paket.',
        })
        return false
      }
      setFeedback({
        type: 'success',
        message: `Kuota runtime paket ${tier.name} berhasil diperbarui.`,
      })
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

  return {
    tiers,
    isLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    commitTierUpdate,
    commitTierQuotas,
    commitBulletPoints,
  }
}
