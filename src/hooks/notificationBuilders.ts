// src/hooks/notificationBuilders.ts
// Builder murni notifikasi berbasis data database nyata & kalender WIB (Asia/Jakarta)

import {
  CreditCard,
  Sparkles,
  ScanFace,
  MessageSquare,
  Calendar,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { SkinProfile } from '@/types/database'

export type NotificationIcon = LucideIcon

export interface NotificationItem {
  id: string
  title: string
  body: string
  category: 'transaction' | 'mission' | 'activity'
  timeAgo: string
  timestamp: number
  actionUrl: string
  icon: NotificationIcon
  color: 'is-teal' | 'is-gold' | 'is-purple' | 'is-rose'
  badgeText?: string
  badgeVariant?: 'teal' | 'gold' | 'rose' | 'slate'
}

export interface InvoiceNotificationRow {
  id: string
  merchant_ref: string
  plan: string
  status: string
  created_at: string
  expired_at: string | null
  paid_at: string | null
}

export interface MissionNotificationRow {
  id: string
  slug: string
  name: string
  coin_reward: number
  target_count: number
  type: string
}

export interface UserMissionNotificationRow {
  mission_id: string
  current_count: number
  is_completed: boolean
  last_activity: string | null
  completed_at: string | null
}

export interface FaceScanNotificationRow {
  id: string
  created_at: string
  overall_score: number
  skin_status_title: string | null
}

const WIB_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function getWibDateKey(input: Date | string | number = new Date()): string {
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return WIB_DATE_FORMATTER.format(date)
}

export function isSameWibDay(dateStr?: string | null, referenceNow: Date = new Date()): boolean {
  if (!dateStr) return false
  const targetKey = getWibDateKey(dateStr)
  return targetKey !== '' && targetKey === getWibDateKey(referenceNow)
}

export function buildInvoiceNotifications(
  invoices: InvoiceNotificationRow[] | null | undefined,
  nowMs: number
): NotificationItem[] {
  if (!invoices || invoices.length === 0) return []
  const items: NotificationItem[] = []

  for (const inv of invoices) {
    const createdMs = new Date(inv.created_at).getTime()
    if (inv.status === 'UNPAID') {
      const isExpired = inv.expired_at ? new Date(inv.expired_at).getTime() < nowMs : false
      if (!isExpired) {
        items.push({
          id: `inv_unpaid_${inv.id}`,
          title: 'Menunggu Pembayaran',
          body: `Tagihan ${inv.plan || 'Paket'} belum dibayar. Selesaikan sebelum batas waktu berakhir.`,
          category: 'transaction',
          timeAgo: 'Menunggu',
          timestamp: createdMs,
          actionUrl: `/checkout/${inv.merchant_ref}`,
          icon: CreditCard,
          color: 'is-rose',
          badgeText: 'Belum Bayar',
          badgeVariant: 'rose',
        })
      }
    } else if (inv.status === 'PAID') {
      items.push({
        id: `inv_paid_${inv.id}`,
        title: 'Pembayaran Berhasil',
        body: `Akses paket ${inv.plan || 'Skincluv'} kamu telah aktif! Kuota Universal AI siap digunakan.`,
        category: 'transaction',
        timeAgo: 'Selesai',
        timestamp: inv.paid_at ? new Date(inv.paid_at).getTime() : createdMs,
        actionUrl: '/profile/billing',
        icon: ShieldCheck,
        color: 'is-teal',
        badgeText: 'Lunas',
        badgeVariant: 'teal',
      })
    }
  }

  return items
}

export function buildMissionNotifications(
  dbMissions: MissionNotificationRow[] | null | undefined,
  userMissions: UserMissionNotificationRow[] | null | undefined,
  nowDate: Date
): NotificationItem[] {
  if (!dbMissions || dbMissions.length === 0) return []

  const nowMs = nowDate.getTime()
  const todayWibKey = getWibDateKey(nowDate)
  const items: NotificationItem[] = []

  let readyToClaimCount = 0
  let totalReadyReward = 0
  let isLoginDoneToday = false
  let dailyLoginReward = 2

  for (const m of dbMissions) {
    if (m.slug === 'daily_login') {
      dailyLoginReward = m.coin_reward ?? 2
    }
    const up = userMissions?.find((u) => u.mission_id === m.id)
    const progress =
      m.type === 'daily' && !isSameWibDay(up?.last_activity, nowDate) ? 0 : (up?.current_count ?? 0)
    const isCompleted =
      m.type === 'daily' && !isSameWibDay(up?.completed_at, nowDate)
        ? false
        : (up?.is_completed ?? false)

    if (m.slug === 'daily_login' && isCompleted) {
      isLoginDoneToday = true
    }

    if (!isCompleted && progress >= (m.target_count ?? 1)) {
      readyToClaimCount++
      totalReadyReward += m.coin_reward
    }
  }

  if (readyToClaimCount > 0) {
    items.push({
      id: `mission_ready_${readyToClaimCount}_${todayWibKey}`,
      title: 'Hadiah Misi Siap Diambil!',
      body: `Kamu telah menyelesaikan ${readyToClaimCount} misi. Klaim sekarang dan dapatkan +${totalReadyReward} AI Credits!`,
      category: 'mission',
      timeAgo: 'Hari ini',
      timestamp: nowMs - 1000 * 60 * 15,
      actionUrl: '/missions',
      icon: Sparkles,
      color: 'is-gold',
      badgeText: 'Klaim Siap',
      badgeVariant: 'gold',
    })
  }

  if (!isLoginDoneToday) {
    items.push({
      id: `daily_checkin_${todayWibKey}`,
      title: 'Check-in Harian Menunggumu',
      body: `Buka misi hari ini untuk mengklaim bonus streak login harian +${dailyLoginReward} Credits.`,
      category: 'mission',
      timeAgo: 'Pagi ini',
      timestamp: nowMs - 1000 * 60 * 60,
      actionUrl: '/missions',
      icon: Calendar,
      color: 'is-gold',
      badgeText: 'Bonus',
      badgeVariant: 'gold',
    })
  }

  return items
}

export function buildScanNotifications(
  scans: FaceScanNotificationRow[] | null | undefined,
  nowMs: number
): NotificationItem[] {
  if (!scans || scans.length === 0) {
    return [
      {
        id: 'scan_first_time_reminder',
        title: 'Mulai Observasi Wajah Pertama',
        body: 'Ambil foto wajah dengan pencahayaan cukup untuk memetakan kondisi kulit dan target perawatanmu.',
        category: 'activity',
        timeAgo: 'Aktivitas',
        timestamp: nowMs - 1000 * 60 * 60 * 5,
        actionUrl: '/face-scan',
        icon: ScanFace,
        color: 'is-teal',
        badgeText: 'Mulai',
        badgeVariant: 'teal',
      },
    ]
  }

  const lastScan = scans[0]
  const lastScanDate = new Date(lastScan.created_at)
  const daysSinceLast = Math.floor((nowMs - lastScanDate.getTime()) / (1000 * 60 * 60 * 24))

  if (daysSinceLast >= 7) {
    return [
      {
        id: `scan_weekly_reminder_${daysSinceLast}`,
        title: 'Waktunya Cek Progres Kulit',
        body: `Sudah ${daysSinceLast} hari sejak observasi terakhir. Ambil foto baru untuk melihat perkembangan skin barrier kamu.`,
        category: 'activity',
        timeAgo: `${daysSinceLast} hari lalu`,
        timestamp: nowMs - 1000 * 60 * 60 * 12,
        actionUrl: '/face-scan',
        icon: ScanFace,
        color: 'is-teal',
        badgeText: 'Rutin',
        badgeVariant: 'teal',
      },
    ]
  }

  return [
    {
      id: `scan_recent_score_${lastScan.id}`,
      title: `Hasil Scan Wajah (${lastScan.overall_score ?? 80}/100)`,
      body: `${lastScan.skin_status_title || 'Observasi Kulit Optimal'}. Buka riwayat untuk melihat rekomendasi bahan aktif.`,
      category: 'activity',
      timeAgo: daysSinceLast === 0 ? 'Hari ini' : `${daysSinceLast} hari lalu`,
      timestamp: lastScanDate.getTime(),
      actionUrl: '/scan-history',
      icon: ScanFace,
      color: 'is-teal',
      badgeText: 'Tersimpan',
      badgeVariant: 'slate',
    },
  ]
}

export function buildSkinTipNotification(
  activeSkinProfile: SkinProfile | null | undefined,
  nowDate: Date
): NotificationItem {
  const skinType = activeSkinProfile?.skin_type || 'Kombinasi'
  const skinConcerns =
    Array.isArray(activeSkinProfile?.skin_concerns) && activeSkinProfile.skin_concerns.length > 0
      ? activeSkinProfile.skin_concerns.slice(0, 2).join(' & ')
      : 'Hidrasi Kulit'

  return {
    id: `ai_tip_${skinType}_${getWibDateKey(nowDate)}`,
    title: `Tips Cerdas Kulit ${skinType}`,
    body: `Untuk fokus ${skinConcerns}, tanyakan kombinasi bahan aktif terbaik pada Skinsistant AI hari ini.`,
    category: 'activity',
    timeAgo: 'Hari ini',
    timestamp: nowDate.getTime() - 1000 * 60 * 60 * 24,
    actionUrl: '/chatbot',
    icon: MessageSquare,
    color: 'is-purple',
    badgeText: 'Tips AI',
    badgeVariant: 'slate',
  }
}
