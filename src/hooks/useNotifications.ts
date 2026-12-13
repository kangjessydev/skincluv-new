// src/hooks/useNotifications.ts
// Hook terpusat untuk mengelola notifikasi DB dengan deduplikasi lintas-komponen & sinkronisasi readIds.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import {
  buildInvoiceNotifications,
  buildMissionNotifications,
  buildScanNotifications,
  buildSkinTipNotification,
  type NotificationItem,
} from './notificationBuilders'

export type { NotificationItem }

interface NotificationSnapshot {
  key: string
  items: NotificationItem[]
  error: string | null
  fetchedAt: number
}

const CACHE_TTL_MS = 15_000
let sharedSnapshot: NotificationSnapshot | null = null
let sharedInFlight: { key: string; promise: Promise<NotificationSnapshot> } | null = null

export function useNotifications() {
  const { user, activeSkinProfile } = useAuthStore()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [readIds, setReadIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reqSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      reqSeqRef.current += 1
    }
  }, [])

  const storageKey = user?.id ? `skincluv_read_notifs_${user.id}` : null
  const skinSig = activeSkinProfile
    ? `${activeSkinProfile.skin_type}:${(activeSkinProfile.skin_concerns || []).join(',')}`
    : 'none'
  const cacheKey = user?.id ? `${user.id}:${skinSig}` : null

  const loadReadIds = useCallback((): string[] => {
    if (!storageKey) return []
    try {
      const stored = localStorage.getItem(storageKey)
      if (!stored) return []
      const parsed: unknown = JSON.parse(stored)
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : []
    } catch {
      return []
    }
  }, [storageKey])

  const fetchNotifications = useCallback(
    async (options?: { force?: boolean }) => {
      const reqId = ++reqSeqRef.current
      if (!user?.id || !cacheKey) {
        sharedSnapshot = null
        sharedInFlight = null
        if (isMountedRef.current) {
          setNotifications([])
          setReadIds([])
          setError(null)
          setLoading(false)
        }
        return
      }

      const force = Boolean(options?.force)
      if (force) {
        sharedSnapshot = null
      } else if (
        sharedSnapshot &&
        sharedSnapshot.key === cacheKey &&
        Date.now() - sharedSnapshot.fetchedAt < CACHE_TTL_MS
      ) {
        if (isMountedRef.current) {
          setNotifications(sharedSnapshot.items)
          setError(sharedSnapshot.error)
          setReadIds(loadReadIds())
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError(null)

      try {
        let pendingPromise: Promise<NotificationSnapshot>
        if (!force && sharedInFlight && sharedInFlight.key === cacheKey) {
          pendingPromise = sharedInFlight.promise
        } else {
          const userId = user.id
          const currentKey = cacheKey
          const skinSnapshot = activeSkinProfile
          const runBatch = async (): Promise<NotificationSnapshot> => {
            const nowDate = new Date()
            const nowMs = nowDate.getTime()

            const [invoicesRes, missionsRes, userMissionsRes, scansRes] = await Promise.all([
              supabase
                .from('tripay_invoices')
                .select('id, merchant_ref, plan, status, created_at, expired_at, paid_at')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(3),
              supabase
                .from('missions')
                .select('id, slug, name, coin_reward, target_count, type, cooldown_hours')
                .eq('is_active', true)
                .limit(50),
              supabase
                .from('user_missions')
                .select('mission_id, current_count, is_completed, last_activity, completed_at')
                .eq('user_id', userId)
                .limit(50),
              supabase
                .from('face_scans')
                .select('id, created_at, overall_score, skin_status_title')
                .eq('user_id', userId)
                .eq('is_repeat', false)
                .order('created_at', { ascending: false })
                .limit(1),
            ])

            const errorFlags = [
              Boolean(invoicesRes.error),
              Boolean(missionsRes.error),
              Boolean(userMissionsRes.error),
              Boolean(scansRes.error),
            ]
            const failedCount = errorFlags.filter(Boolean).length

            const notifs: NotificationItem[] = [
              ...(invoicesRes.error ? [] : buildInvoiceNotifications(invoicesRes.data, nowMs)),
              ...(missionsRes.error || userMissionsRes.error
                ? []
                : buildMissionNotifications(missionsRes.data, userMissionsRes.data, nowDate)),
              ...(scansRes.error ? [] : buildScanNotifications(scansRes.data, nowMs)),
              buildSkinTipNotification(skinSnapshot, nowDate),
            ]

            notifs.sort((a, b) => b.timestamp - a.timestamp)
            const snapshotError =
              failedCount === 4
                ? 'Gagal memuat notifikasi terbaru. Periksa koneksi lalu coba lagi.'
                : failedCount > 0
                  ? 'Sebagian pembaruan notifikasi gagal dimuat.'
                  : null

            const snapshot: NotificationSnapshot = {
              key: currentKey,
              items: notifs.slice(0, 10),
              error: snapshotError,
              fetchedAt: Date.now(),
            }
            sharedSnapshot = snapshot
            return snapshot
          }

          pendingPromise = runBatch().finally(() => {
            if (sharedInFlight?.key === currentKey && sharedInFlight.promise === pendingPromise) {
              sharedInFlight = null
            }
          })
          sharedInFlight = { key: currentKey, promise: pendingPromise }
        }

        const result = await pendingPromise
        if (!isMountedRef.current || reqSeqRef.current !== reqId) return
        setNotifications(result.items)
        setError(result.error)
        setReadIds(loadReadIds())
      } catch (err) {
        console.error('[useNotifications] Error:', err)
        if (!isMountedRef.current || reqSeqRef.current !== reqId) return
        setError('Gagal memuat notifikasi terbaru. Silakan coba lagi.')
      } finally {
        if (isMountedRef.current && reqSeqRef.current === reqId) setLoading(false)
      }
    },
    [user?.id, cacheKey, activeSkinProfile, loadReadIds]
  )

  useEffect(() => {
    void fetchNotifications()
    const handleUpdate = () => setReadIds(loadReadIds())
    window.addEventListener('cluv:notifications-updated', handleUpdate)
    return () => window.removeEventListener('cluv:notifications-updated', handleUpdate)
  }, [fetchNotifications, loadReadIds])

  const markAsRead = useCallback(
    (id: string) => {
      if (!storageKey) return
      const current = loadReadIds()
      if (current.includes(id)) return
      const updated = [...current, id]
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated))
      } catch (e) {
        console.warn('Failed to save read notification:', e)
      }
      setReadIds(updated)
      window.dispatchEvent(new CustomEvent('cluv:notifications-updated'))
    },
    [storageKey, loadReadIds]
  )

  const markAllAsRead = useCallback(() => {
    if (!storageKey) return
    const existing = loadReadIds()
    const merged = Array.from(new Set([...existing, ...notifications.map((n) => n.id)]))
    try {
      localStorage.setItem(storageKey, JSON.stringify(merged))
    } catch (e) {
      console.warn('Failed to save all read notifications:', e)
    }
    setReadIds(merged)
    window.dispatchEvent(new CustomEvent('cluv:notifications-updated'))
  }, [storageKey, notifications, loadReadIds])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  )

  return {
    notifications,
    readIds,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    refreshNotifications: () => fetchNotifications({ force: true }),
  }
}
