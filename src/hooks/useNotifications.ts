// src/hooks/useNotifications.ts
// Hook terpusat untuk mengelola notifikasi nyata dari database & status baca lokal

import { useState, useEffect, useCallback, useMemo } from 'react'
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

export function useNotifications() {
  const { user, activeSkinProfile } = useAuthStore()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [readIds, setReadIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const storageKey = user?.id ? `skincluv_read_notifs_${user.id}` : null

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

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([])
      setReadIds([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const nowDate = new Date()
      const nowMs = nowDate.getTime()

      const [invoicesRes, missionsRes, userMissionsRes, scansRes] = await Promise.all([
        supabase
          .from('tripay_invoices')
          .select('id, merchant_ref, plan, status, created_at, expired_at, paid_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('missions')
          .select('id, slug, name, coin_reward, target_count, type')
          .eq('is_active', true),
        supabase
          .from('user_missions')
          .select('mission_id, current_count, is_completed, last_activity, completed_at')
          .eq('user_id', user.id),
        supabase
          .from('face_scans')
          .select('id, created_at, overall_score, skin_status_title')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1),
      ])

      const notifs: NotificationItem[] = [
        ...buildInvoiceNotifications(invoicesRes.data, nowMs),
        ...buildMissionNotifications(missionsRes.data, userMissionsRes.data, nowDate),
        ...buildScanNotifications(scansRes.data, nowMs),
        buildSkinTipNotification(activeSkinProfile, nowDate),
      ]

      notifs.sort((a, b) => b.timestamp - a.timestamp)
      setNotifications(notifs.slice(0, 10))
      setReadIds(loadReadIds())
    } catch (err) {
      console.error('[useNotifications] Error:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, activeSkinProfile, loadReadIds])

  useEffect(() => {
    void fetchNotifications()

    const handleUpdate = () => {
      setReadIds(loadReadIds())
    }

    window.addEventListener('cluv:notifications-updated', handleUpdate)
    return () => {
      window.removeEventListener('cluv:notifications-updated', handleUpdate)
    }
  }, [fetchNotifications, loadReadIds])

  const markAsRead = useCallback(
    (id: string) => {
      if (!storageKey) return
      setReadIds((prev) => {
        if (prev.includes(id)) return prev
        const updated = [...prev, id]
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated))
        } catch (e) {
          console.warn('Failed to save read notification:', e)
        }
        return updated
      })
      window.dispatchEvent(new CustomEvent('cluv:notifications-updated'))
    },
    [storageKey]
  )

  const markAllAsRead = useCallback(() => {
    if (!storageKey) return
    const allIds = notifications.map((n) => n.id)
    setReadIds(allIds)
    try {
      localStorage.setItem(storageKey, JSON.stringify(allIds))
    } catch (e) {
      console.warn('Failed to save all read notifications:', e)
    }
    window.dispatchEvent(new CustomEvent('cluv:notifications-updated'))
  }, [storageKey, notifications])

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !readIds.includes(n.id)).length
  }, [notifications, readIds])

  return {
    notifications,
    readIds,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications,
  }
}
