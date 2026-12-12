// src/hooks/useMissionsData.ts
// Race-safe WIB-aligned Missions & Check-in hook backed by DB missions, user_missions & RPCs.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { getWibDateKey } from '@/utils/wibTime'
import {
  buildCheckinDays,
  computePriorWibLoginStreak,
  mapDbMissionsToView,
  type CheckinDayItem,
  type ClaimFeedback,
  type MissionView,
} from '@/utils/missionHelpers'

export type { CheckinDayItem, ClaimFeedback, MissionView }

export function useMissionsData() {
  const { user, coinBalance, setCoinBalance } = useAuthStore()
  const [missions, setMissions] = useState<MissionView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [claimingSlug, setClaimingSlug] = useState<string | null>(null)
  const [claimFeedback, setClaimFeedback] = useState<ClaimFeedback | null>(null)
  const [totalEarned, setTotalEarned] = useState(0)
  const [pastStreakDays, setPastStreakDays] = useState(0)

  const fetchSeqRef = useRef(0)
  const isMountedRef = useRef(true)
  const claimingRef = useRef<string | null>(null)
  const trackedLoginDateRef = useRef<string | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const userId = user?.id

  const fetchMissionsData = useCallback(async () => {
    const seq = ++fetchSeqRef.current
    if (!userId) {
      if (isMountedRef.current) {
        setMissions([])
        setTotalEarned(0)
        setPastStreakDays(0)
        setError(null)
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [missionsRes, userMissionsRes, txRes] = await Promise.all([
        supabase.from('missions').select('*').eq('is_active', true).order('type', { ascending: true }),
        supabase.from('user_missions').select('*').eq('user_id', userId),
        supabase
          .from('coin_transactions')
          .select('amount, type, notes, created_at')
          .eq('user_id', userId)
          .gt('amount', 0)
          .order('created_at', { ascending: false })
          .limit(500),
      ])

      if (!isMountedRef.current || seq !== fetchSeqRef.current) return

      if (missionsRes.error || userMissionsRes.error || txRes.error) {
        const dbErr = missionsRes.error || userMissionsRes.error || txRes.error
        console.error('[useMissionsData] Query error:', dbErr)
        setError(dbErr?.message || 'Gagal memuat data misi dari server.')
        return
      }

      const dbMissions = missionsRes.data ?? []
      const userMissions = userMissionsRes.data ?? []
      const coinTx = txRes.data ?? []
      const nowDate = new Date()
      const todayWibKey = getWibDateKey(nowDate)

      setTotalEarned(coinTx.reduce((acc, curr) => acc + (curr.amount || 0), 0))

      const loginDbRow = dbMissions.find((m) => m.slug === 'daily_login')
      setPastStreakDays(computePriorWibLoginStreak(coinTx, loginDbRow?.name, todayWibKey))

      const mapped = mapDbMissionsToView(dbMissions, userMissions, nowDate)
      const dailyLogin = mapped.find((m) => m.slug === 'daily_login')
      if (
        dailyLogin &&
        !dailyLogin.is_claimed &&
        dailyLogin.progress < dailyLogin.target &&
        trackedLoginDateRef.current !== todayWibKey
      ) {
        const { data: trackRes, error: trackErr } = await supabase.rpc('track_daily_login')
        if (!isMountedRef.current || seq !== fetchSeqRef.current) return
        if (!trackErr && (trackRes as { success?: boolean } | null)?.success) {
          trackedLoginDateRef.current = todayWibKey
          dailyLogin.progress = Math.max(dailyLogin.progress, 1)
        }
      }

      setMissions(mapped)
    } catch (err: unknown) {
      if (!isMountedRef.current || seq !== fetchSeqRef.current) return
      console.error('[useMissionsData] Unexpected fetch error:', err)
      setError(err instanceof Error ? err.message : 'Gagal memuat data misi.')
    } finally {
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setLoading(false)
      }
    }
  }, [userId])

  useEffect(() => {
    void fetchMissionsData()
  }, [fetchMissionsData])

  const handleClaim = useCallback(
    async (mission: MissionView) => {
      if (!userId || claimingRef.current) return
      claimingRef.current = mission.slug
      setClaimingSlug(mission.slug)
      setClaimFeedback(null)

      setMissions((prev) => prev.map((m) => (m.id === mission.id ? { ...m, is_claimed: true } : m)))

      try {
        const { data, error: rpcError } = await supabase.rpc('claim_mission', {
          p_mission_slug: mission.slug,
        })

        const claimResult = data as {
          success?: boolean
          error?: string
          message?: string
          new_balance?: number
          coins_awarded?: number
        } | null

        if (!rpcError && claimResult?.error === 'ALREADY_CLAIMED') {
          if (isMountedRef.current) {
            setMissions((prev) =>
              prev.map((m) => (m.id === mission.id ? { ...m, is_claimed: true } : m))
            )
            setClaimFeedback({
              type: 'success',
              message: claimResult.message || 'Hadiah misi ini sudah pernah diklaim untuk periode ini.',
            })
          }
          return
        }

        if (rpcError || !claimResult?.success) {
          const errMsg = claimResult?.message || rpcError?.message || 'Gagal mengklaim misi'
          console.warn('[useMissionsData] claim_mission failed:', errMsg)
          if (isMountedRef.current) {
            setClaimFeedback({ type: 'error', message: errMsg })
            setMissions((prev) =>
              prev.map((m) => (m.id === mission.id ? { ...m, is_claimed: mission.is_claimed } : m))
            )
          }
          return
        }

        if (claimResult.new_balance !== undefined) {
          setCoinBalance({
            id: coinBalance?.id ?? userId,
            user_id: userId,
            balance: claimResult.new_balance,
            updated_at: new Date().toISOString(),
          })
        }

        const coinsAdded = claimResult.coins_awarded ?? mission.reward_coins
        if (isMountedRef.current) {
          setTotalEarned((prev) => prev + coinsAdded)
          setClaimFeedback({
            type: 'success',
            message: claimResult.message || `Selamat! Kamu mendapatkan +${coinsAdded} Credits.`,
          })
        }
      } catch (err: unknown) {
        console.error('[useMissionsData] Unexpected claim error:', err)
        if (isMountedRef.current) {
          setClaimFeedback({
            type: 'error',
            message: err instanceof Error ? err.message : 'Terjadi kesalahan sistem',
          })
          setMissions((prev) =>
            prev.map((m) => (m.id === mission.id ? { ...m, is_claimed: mission.is_claimed } : m))
          )
        }
      } finally {
        claimingRef.current = null
        if (isMountedRef.current) setClaimingSlug(null)
      }
    },
    [coinBalance?.id, setCoinBalance, userId]
  )

  const loginMission = useMemo(() => missions.find((m) => m.slug === 'daily_login'), [missions])
  const feedMissions = useMemo(() => missions.filter((m) => m.slug !== 'daily_login'), [missions])
  const readyCount = useMemo(
    () => missions.filter((m) => !m.is_claimed && m.progress >= m.target).length,
    [missions]
  )
  const dailyMissions = useMemo(() => missions.filter((m) => m.type === 'daily'), [missions])
  const completedDailyCount = useMemo(
    () => dailyMissions.filter((m) => m.progress >= m.target).length,
    [dailyMissions]
  )
  const totalDailyCount = dailyMissions.length
  const dailyPercent =
    totalDailyCount > 0 ? Math.round((completedDailyCount / totalDailyCount) * 100) : 0
  const currentStreakDays = pastStreakDays + (loginMission?.is_claimed ? 1 : 0)

  const checkinDays = useMemo(
    () =>
      buildCheckinDays(
        pastStreakDays,
        loginMission?.is_claimed ?? false,
        loginMission?.reward_coins ?? 2
      ),
    [loginMission?.is_claimed, loginMission?.reward_coins, pastStreakDays]
  )

  return {
    loading,
    error,
    refetch: fetchMissionsData,
    claimingSlug,
    claimFeedback,
    clearClaimFeedback: () => setClaimFeedback(null),
    handleClaim,
    totalEarned,
    currentBalanceDisplay: coinBalance?.balance ?? 0,
    readyCount,
    completedDailyCount,
    totalDailyCount,
    dailyPercent,
    loginMission,
    feedMissions,
    checkinDays,
    currentStreakDays,
  }
}
