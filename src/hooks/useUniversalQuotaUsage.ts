// src/hooks/useUniversalQuotaUsage.ts
// Hook kanonikal pembacaan paket aktif (view active_subscriptions) & kuota universal_ai per subscription_id.

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import type { Subscription } from '@/types/database'
import {
  isActiveBrandSuite,
  isActiveComply,
  isActiveGlow,
  isActivePremium,
} from '@/utils/subscriptionHelpers'

interface ActiveSubRow {
  id: string
  tier_id: string
  tier_slug: string
  tier_name: string
  expires_at: string | null
}

interface QuotaUsageInfo {
  used: number
  limit: number
  name: string
}

interface UseUniversalQuotaUsageOptions {
  userId?: string | null
  subscription: Subscription | null
  includeYearInExpiry?: boolean
}

export function useUniversalQuotaUsage({
  userId,
  subscription,
  includeYearInExpiry = false,
}: UseUniversalQuotaUsageOptions) {
  const [activeSub, setActiveSub] = useState<ActiveSubRow | null>(null)
  const [usageInfo, setUsageInfo] = useState<QuotaUsageInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasFetched, setHasFetched] = useState(false)

  const reqSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      reqSeqRef.current += 1
    }
  }, [])

  const clientBrandSuite = isActiveBrandSuite(subscription)
  const clientComply = isActiveComply(subscription)
  const clientPro = isActivePremium(subscription)
  const clientGlow = isActiveGlow(subscription)
  const clientPaid = clientBrandSuite || clientComply || clientPro || clientGlow

  const loadQuota = useCallback(async () => {
    const reqId = ++reqSeqRef.current
    if (!userId || !clientPaid) {
      if (isMountedRef.current) {
        setActiveSub(null)
        setUsageInfo(null)
        setError(null)
        setLoading(false)
        setHasFetched(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data: subData, error: subErr } = await supabase
        .from('active_subscriptions')
        .select('id, tier_id, tier_slug, tier_name, expires_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (subErr) throw subErr
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      if (!subData) {
        setActiveSub(null)
        setUsageInfo(null)
        setHasFetched(true)
        return
      }

      setActiveSub(subData)

      const { data: featureData, error: featErr } = await supabase
        .from('ai_features')
        .select('id, name')
        .eq('slug', 'universal_ai')
        .maybeSingle()

      if (featErr) throw featErr
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      if (!featureData?.id) {
        setUsageInfo(null)
        setHasFetched(true)
        return
      }

      const [cfgRes, usageRes] = await Promise.all([
        supabase
          .from('quota_configs')
          .select('monthly_limit')
          .eq('tier_id', subData.tier_id)
          .eq('feature_id', featureData.id)
          .maybeSingle(),
        supabase
          .from('quota_usage')
          .select('used_count')
          .eq('user_id', userId)
          .eq('feature_id', featureData.id)
          .eq('subscription_id', subData.id)
          .maybeSingle(),
      ])

      if (cfgRes.error) throw cfgRes.error
      if (usageRes.error) throw usageRes.error
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      setUsageInfo(
        cfgRes.data
          ? { used: usageRes.data?.used_count ?? 0, limit: cfgRes.data.monthly_limit ?? 0, name: featureData.name || 'Universal AI' }
          : null
      )
      setHasFetched(true)
    } catch (err) {
      console.error('[useUniversalQuotaUsage] Failed to load quota:', err)
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return
      setUsageInfo(null)
      setError('Gagal memuat data kuota AI. Coba muat ulang.')
      setHasFetched(true)
    } finally {
      if (isMountedRef.current && reqSeqRef.current === reqId) setLoading(false)
    }
  }, [userId, clientPaid])

  useEffect(() => {
    void loadQuota()
  }, [loadQuota])

  const isFree = !clientPaid || (hasFetched && !error && activeSub === null)
  const slug = (activeSub?.tier_slug || '').toLowerCase()
  const isBrandSuite = !isFree && (activeSub ? slug === 'brand_suite_monthly' : clientBrandSuite)
  const isComply = !isFree && !isBrandSuite && (activeSub ? slug === 'comply_monthly' : clientComply)
  const isPro =
    !isFree &&
    !isBrandSuite &&
    !isComply &&
    (activeSub ? slug === 'premium' || slug === 'pro' : clientPro)
  const isGlow = !isFree && !isBrandSuite && !isComply && !isPro && (activeSub ? slug === 'glow' : clientGlow)

  const tierLabel = isBrandSuite
    ? 'BRAND SUITE'
    : isComply
      ? 'SKINCLUV COMPLY'
      : isPro
        ? 'VIP PRO MEMBER'
        : isGlow
          ? 'GLOW MEMBER'
          : 'FREE ACCOUNT'
  const isUnlimited = usageInfo !== null && usageInfo.limit < 0
  const hasQuotaData = usageInfo !== null
  const usedCount = usageInfo?.used ?? 0
  const limitCount = usageInfo && usageInfo.limit > 0 ? usageInfo.limit : 0
  const usedPercent = isUnlimited || limitCount <= 0 ? 0 : Math.min(Math.max(Math.round((usedCount / limitCount) * 100), 0), 100)
  const remainingPercent = isUnlimited ? 100 : limitCount > 0 ? Math.max(0, 100 - usedPercent) : 0

  const expiryDateStr = useMemo(() => {
    if (isFree) return includeYearInExpiry ? 'Permanen (Gratis)' : 'Selamanya'
    const rawExp = activeSub?.expires_at ?? subscription?.expires_at
    if (!rawExp) return 'Aktif'
    const date = new Date(rawExp)
    if (!Number.isFinite(date.getTime())) return 'Aktif'
    return date.toLocaleDateString(
      'id-ID',
      includeYearInExpiry ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }
    )
  }, [isFree, activeSub?.expires_at, subscription?.expires_at, includeYearInExpiry])

  return {
    isBrandSuite, isComply, isPro, isGlow, isFree, tierLabel, expiryDateStr,
    usageInfo, isUnlimited, hasQuotaData, usedCount, limitCount, usedPercent, remainingPercent,
    loading, error, reload: loadQuota,
  }
}
