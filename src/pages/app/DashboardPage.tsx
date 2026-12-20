// src/pages/app/DashboardPage.tsx
// Ringkasan Kulit yang tenang & fokus (ADR 003 Fase B) — kontrak useDashboardData tetap utuh.

import { useState } from 'react'
import { AlertTriangle, Clock } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useDashboardData } from '@/hooks/useDashboardData'
import { getDaysRemaining, hasPaidAiQuota } from '@/utils/subscriptionHelpers'
import { getWibHour } from '@/utils/wibTime'
import { getTimeOfDayGreeting, isNightHour } from '@/utils/dashboardHelpers'
import { Alert, Button, PageHeader } from '@/components/ui'
import { DashboardSkinHero } from '@/components/dashboard/DashboardSkinHero'
import { DashboardAnalyticsCard } from '@/components/dashboard/DashboardAnalyticsCard'
import { DashboardProductCard } from '@/components/dashboard/DashboardProductCard'
import { DashboardRoutineStrip } from '@/components/dashboard/DashboardRoutineStrip'
import '@/styles/cluv/app/dashboard.css'

export default function DashboardPage() {
  const { profile, subscription, coinBalance } = useAuthStore()
  const { data, loading, error, refetch } = useDashboardData()
  const [showExpiryBanner, setShowExpiryBanner] = useState(true)

  const wibHour = getWibHour()
  const isNight = isNightHour(wibHour)
  const timeOfDay = getTimeOfDayGreeting(wibHour)

  const skinAssessment = data?.skin_assessment
  const productSummary = data?.product_summary ?? {
    total_products_scanned: 0,
    safe_products_count: 0,
    avg_safety_score: null,
  }
  const missions = data?.missions ?? { completed: 0, total: 0, active_list: [] }
  const scanCounts = data?.scan_counts ?? { face_total: 0, ingredient_total: 0, total: 0 }
  // face_trend: 7 titik scan wajah non-repeat dari RPC; dibalik ke ASC agar chart kiri -> kanan
  const faceTrend = [...(data?.face_trend ?? [])].reverse()

  const firstName = (profile?.full_name || 'Pengguna').split(' ')[0]
  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const lastScanDate = skinAssessment?.latest_scanned_at
    ? new Date(skinAssessment.latest_scanned_at).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  const hasPaidTier = hasPaidAiQuota(subscription)
  const daysRemaining = getDaysRemaining(subscription)
  const showExpiryAlert = showExpiryBanner && hasPaidTier && daysRemaining > 0 && daysRemaining <= 3
  const formattedExpiry = subscription?.expires_at
    ? new Date(subscription.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    : 'segera'
  const availableCredits = (coinBalance?.balance ?? 0).toLocaleString('id-ID')

  return (
    <div className="cluv-canvas-grid cluv-dash-view cluv-animate-fade">
      <PageHeader
        hideTitleOnMobile
        title="Ringkasan Kulit"
        subtitle={todayFormatted}
      />

      {error && (
        <Alert
          variant="danger"
          icon={<AlertTriangle size={18} aria-hidden="true" />}
          title="Gagal Memuat Ringkasan Kulit"
          action={
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {showExpiryAlert && (
        <Alert
          variant="warning"
          icon={daysRemaining === 1 ? <AlertTriangle size={18} aria-hidden="true" /> : <Clock size={18} aria-hidden="true" />}
          title="Masa Aktif Paket Segera Berakhir"
          action={
            <Button variant="primary" size="sm" to="/paket">
              Perpanjang
            </Button>
          }
          onClose={() => setShowExpiryBanner(false)}
        >
          Paket Akses kamu tersisa <strong>{daysRemaining} hari</strong> ({formattedExpiry}).
        </Alert>
      )}

      <DashboardSkinHero
        firstName={firstName}
        timeOfDay={timeOfDay}
        loading={loading}
        skinAssessment={skinAssessment}
        lastScanDate={lastScanDate}
        availableCredits={availableCredits}
        hasPaidTier={hasPaidTier}
      />

      <div className="cluv-bento-grid is-hero">
        <DashboardAnalyticsCard
          loading={loading}
          faceTrend={faceTrend}
          scanCounts={scanCounts}
          skinAssessment={skinAssessment}
        />

        <DashboardProductCard loading={loading} productSummary={productSummary} />
      </div>

      <DashboardRoutineStrip
        loading={loading}
        isNight={isNight}
        completedCount={missions.completed}
        totalCount={missions.total}
        missions={missions.active_list}
      />
    </div>
  )
}
