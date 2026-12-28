// src/hooks/useUniversalQuotaUsage.ts
// Hook kanonikal pembacaan status paket aktif (Comply / Brand Suite / Free) & kuota Tulis Ulang Aman (AI) bulanan.

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import type { Subscription } from '@/types/database'
import { getWibMonthStartIso } from '@/utils/wibTime'
import {
  getSubscriptionBadgeMeta,
  hasPaidAiQuota,
  type SubscriptionBadgeMeta,
} from '@/utils/subscriptionHelpers'

interface ActiveSubRow {
  id: string
  tier_id: string
  tier_slug: string
  tier_name: string
  tier_features: unknown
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

function parsePositiveLimit(features: unknown, fallback: number): number {
  if (typeof features === 'object' && features !== null && !Array.isArray(features)) {
    const raw = (features as Record<string, unknown>).safe_rewrite_monthly_limit
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return Math.min(Math.round(raw), 500)
    }
  }
  return fallback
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

  const clientMeta = useMemo(() => getSubscriptionBadgeMeta(subscription), [subscription])
  const clientPaid = hasPaidAiQuota(subscription)

  const loadQuota = useCallback(async () => {
    const reqId = ++reqSeqRef.current
    if (!userId) {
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
      const monthStartIso = getWibMonthStartIso()
      const [subRes, freeTierRes, logsRes] = await Promise.all([
        clientPaid
          ? supabase
              .from('active_subscriptions')
              .select('id, tier_id, tier_slug, tier_name, tier_features, expires_at')
              .eq('user_id', userId)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        !clientPaid
          ? supabase
              .from('subscription_tiers')
              .select('features')
              .eq('slug', 'free')
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        supabase
          .from('ai_request_logs')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('status', 'success')
          .gte('created_at', monthStartIso)
          .contains('raw_output', { mode: 'safe_rewrite' }),
      ])

      if (subRes.error) throw subRes.error
      if (logsRes.error) throw logsRes.error
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      const resolvedSub = (subRes.data as ActiveSubRow | null) ?? null
      setActiveSub(resolvedSub)

      const effectiveMeta = resolvedSub
        ? getSubscriptionBadgeMeta({
            status: 'active',
            expires_at: resolvedSub.expires_at,
            tier_slug: resolvedSub.tier_slug,
            tier_name: resolvedSub.tier_name,
          })
        : getSubscriptionBadgeMeta(null)

      const rawFeatures = resolvedSub ? resolvedSub.tier_features : freeTierRes.data?.features
      const monthlyLimit = parsePositiveLimit(rawFeatures, effectiveMeta.defaultRewriteLimit)
      const usedCount = typeof logsRes.count === 'number' && logsRes.count >= 0 ? logsRes.count : 0

      setUsageInfo({
        used: usedCount,
        limit: monthlyLimit,
        name: 'Tulis Ulang Aman (AI)',
      })
      setHasFetched(true)
    } catch (err) {
      console.error('[useUniversalQuotaUsage] Failed to load quota:', err)
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return
      setUsageInfo(null)
      setError('Gagal memuat data kuota Tulis Ulang AI. Coba muat ulang.')
      setHasFetched(true)
    } finally {
      if (isMountedRef.current && reqSeqRef.current === reqId) setLoading(false)
    }
  }, [userId, clientPaid])

  useEffect(() => {
    void loadQuota()
  }, [loadQuota])

  const resolvedMeta: SubscriptionBadgeMeta = useMemo(() => {
    if (activeSub) {
      return getSubscriptionBadgeMeta({
        status: 'active',
        expires_at: activeSub.expires_at,
        tier_slug: activeSub.tier_slug,
        tier_name: activeSub.tier_name,
      })
    }
    if (!clientPaid || (hasFetched && !error && activeSub === null)) {
      return getSubscriptionBadgeMeta(null)
    }
    return clientMeta
  }, [activeSub, clientMeta, clientPaid, error, hasFetched])

  const isBrandSuite = resolvedMeta.tier === 'brand_suite'
  const isComply = resolvedMeta.tier === 'comply'
  const isPro = resolvedMeta.tier === 'pro'
  const isGlow = resolvedMeta.tier === 'glow'
  const isPaid = resolvedMeta.isPaid
  const isFree = !isPaid

  const hasQuotaData = usageInfo !== null
  const usedCount = usageInfo?.used ?? 0
  const limitCount = usageInfo?.limit ?? resolvedMeta.defaultRewriteLimit
  const remainingCount = Math.max(0, limitCount - usedCount)
  const usedPercent =
    limitCount <= 0 ? 0 : Math.min(Math.max(Math.round((usedCount / limitCount) * 100), 0), 100)
  const remainingPercent = limitCount > 0 ? Math.max(0, 100 - usedPercent) : 0

  const expiryDateStr = useMemo(() => {
    if (isFree) return includeYearInExpiry ? 'Permanen (Gratis)' : 'Selamanya'
    const rawExp = activeSub?.expires_at ?? subscription?.expires_at
    if (!rawExp) return 'Aktif'
    const date = new Date(rawExp)
    if (!Number.isFinite(date.getTime())) return 'Aktif'
    return date.toLocaleDateString(
      'id-ID',
      includeYearInExpiry
        ? { day: 'numeric', month: 'short', year: 'numeric' }
        : { day: 'numeric', month: 'short' }
    )
  }, [isFree, activeSub?.expires_at, subscription?.expires_at, includeYearInExpiry])

  return {
    isBrandSuite,
    isComply,
    isPro,
    isGlow,
    isPaid,
    isFree,
    planMeta: resolvedMeta,
    tierBadge: resolvedMeta.shortLabel,
    tierLabel: resolvedMeta.fullLabel,
    statusLabel: resolvedMeta.statusLabel,
    expiryDateStr,
    usageInfo,
    isUnlimited: false,
    hasQuotaData,
    usedCount,
    limitCount,
    remainingCount,
    usedPercent,
    remainingPercent,
    loading,
    error,
    reload: loadQuota,
  }
}
