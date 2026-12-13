// src/hooks/notificationBuilders.ts
// Builder murni notifikasi berbasis data database nyata & kalender WIB (Asia/Jakarta).

import { Calendar, CreditCard, MessageSquare, ScanFace, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import type { SkinProfile } from '@/types/database'
import { getSkinTypeLabel, splitSkinConcerns } from '@/utils/skinProfileOptions'
import { evaluateMissionExpiry, getWibDateKey } from '@/utils/wibTime'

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
  cooldown_hours?: number | null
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
  overall_score: number | null
  skin_status_title: string | null
}

export function isSafeInternalPath(url: string): boolean {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') && !/[\r\n]/.test(url)
}

function formatPlanLabel(plan: string | null | undefined): string {
  const upper = (plan || '').toUpperCase().trim()
  if (upper === 'PREMIUM' || upper === 'PRO') return 'Skincluv PRO'
  if (upper === 'GLOW') return 'Skincluv GLOW'
  return 'Paket Akses'
}

export function buildInvoiceNotifications(
  invoices: InvoiceNotificationRow[] | null | undefined,
  nowMs: number
): NotificationItem[] {
  if (!invoices || invoices.length === 0) return []
  const items: NotificationItem[] = []

  for (const inv of invoices) {
    const rawCreated = new Date(inv.created_at).getTime()
    const createdMs = Number.isFinite(rawCreated) ? rawCreated : nowMs
    const planLabel = formatPlanLabel(inv.plan)

    if (inv.status === 'UNPAID') {
      const expMs = inv.expired_at ? new Date(inv.expired_at).getTime() : Number.NaN
      const isExpired = Number.isFinite(expMs) ? expMs < nowMs : false
      if (!isExpired) {
        items.push({
          id: `inv_unpaid_${inv.id}`,
          title: 'Menunggu Pembayaran',
          body: `Tagihan ${planLabel} belum dibayar. Selesaikan sebelum batas waktu berakhir.`,
          category: 'transaction',
          timeAgo: 'Menunggu',
          timestamp: createdMs,
          actionUrl: inv.merchant_ref ? `/checkout/${encodeURIComponent(inv.merchant_ref)}` : '/transactions',
          icon: CreditCard,
          color: 'is-rose',
          badgeText: 'Belum Bayar',
          badgeVariant: 'rose',
        })
      }
    } else if (inv.status === 'PAID') {
      const rawPaid = inv.paid_at ? new Date(inv.paid_at).getTime() : Number.NaN
      items.push({
        id: `inv_paid_${inv.id}`,
        title: 'Pembayaran Berhasil',
        body: `Akses ${planLabel} kamu telah aktif! Kuota Universal AI siap digunakan.`,
        category: 'transaction',
        timeAgo: 'Selesai',
        timestamp: Number.isFinite(rawPaid) ? rawPaid : createdMs,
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
  let hasActiveDailyLoginMission = false
  let isLoginDoneToday = false
  let dailyLoginReward = 2

  for (const m of dbMissions) {
    const up = userMissions?.find((u) => u.mission_id === m.id)
    const { progressExpired, claimExpired } = evaluateMissionExpiry(
      m.type, up?.last_activity, up?.completed_at, m.cooldown_hours, nowDate
    )
    const progress = progressExpired ? 0 : (up?.current_count ?? 0)
    const isCompleted =
      m.type === 'daily' || m.type === 'weekly'
        ? (claimExpired ? false : (up?.is_completed ?? false))
        : (up?.is_completed ?? false)

    if (m.slug === 'daily_login') {
      hasActiveDailyLoginMission = true
      dailyLoginReward = m.coin_reward ?? 2
      if (isCompleted) isLoginDoneToday = true
    }

    if (!isCompleted && progress >= (m.target_count ?? 1)) {
      readyToClaimCount += 1
      totalReadyReward += m.coin_reward ?? 0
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

  if (hasActiveDailyLoginMission && !isLoginDoneToday) {
    items.push({
      id: `daily_checkin_${todayWibKey}`,
      title: 'Check-in Harian Menunggumu',
      body: `Buka misi hari ini untuk mengklaim bonus streak login harian +${dailyLoginReward} AI Credits.`,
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
    return [{
      id: 'scan_first_time_reminder',
      title: 'Mulai Analisis Kulit Pertama',
      body: 'Ambil foto wajah dengan pencahayaan cukup untuk memetakan kondisi kulit dan target perawatanmu.',
      category: 'activity',
      timeAgo: 'Aktivitas',
      timestamp: nowMs - 1000 * 60 * 60 * 5,
      actionUrl: '/face-scan',
      icon: ScanFace,
      color: 'is-teal',
      badgeText: 'Mulai',
      badgeVariant: 'teal',
    }]
  }

  const lastScan = scans[0]
  const lastScanMs = new Date(lastScan.created_at).getTime()
  if (!Number.isFinite(lastScanMs)) return []

  const daysSinceLast = Math.max(0, Math.floor((nowMs - lastScanMs) / (1000 * 60 * 60 * 24)))
  if (daysSinceLast >= 7) {
    return [{
      id: `scan_weekly_reminder_${daysSinceLast}`,
      title: 'Waktunya Cek Progres Kulit',
      body: `Sudah ${daysSinceLast} hari sejak analisis terakhir. Ambil foto baru untuk melihat perkembangan skin barrier kamu.`,
      category: 'activity',
      timeAgo: `${daysSinceLast} hari lalu`,
      timestamp: nowMs - 1000 * 60 * 60 * 12,
      actionUrl: '/face-scan',
      icon: ScanFace,
      color: 'is-teal',
      badgeText: 'Rutin',
      badgeVariant: 'teal',
    }]
  }

  const hasValidScore = typeof lastScan.overall_score === 'number' && Number.isFinite(lastScan.overall_score)
  const title = hasValidScore
    ? `Hasil Analisis Wajah (${Math.round(lastScan.overall_score as number)}/100)`
    : 'Hasil Analisis Wajah Tersimpan'

  return [
    {
      id: `scan_recent_score_${lastScan.id}`,
      title,
      body: `${lastScan.skin_status_title || 'Pemetaan kondisi kulit tersimpan'}. Buka riwayat untuk melihat rekomendasi bahan aktif.`,
      category: 'activity',
      timeAgo: daysSinceLast === 0 ? 'Hari ini' : `${daysSinceLast} hari lalu`,
      timestamp: lastScanMs,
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
  const skinLabel = getSkinTypeLabel(activeSkinProfile?.skin_type, { short: true, fallback: 'Harian' })
  const { regularConcerns, customConcerns } = splitSkinConcerns(activeSkinProfile?.skin_concerns)
  const focusList = [...regularConcerns, ...customConcerns]
  const skinConcerns = focusList.length > 0 ? focusList.slice(0, 2).join(' & ') : 'Hidrasi Kulit'
  const skinSlug = activeSkinProfile?.skin_type || 'default'

  return {
    id: `ai_tip_${skinSlug}_${getWibDateKey(nowDate)}`,
    title: skinLabel === 'Harian' ? 'Tips Perawatan Kulit Harian' : `Tips Cerdas Kulit ${skinLabel}`,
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
