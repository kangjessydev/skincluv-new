// src/pages/app/DashboardPage.tsx
// Thin Cluv Dashboard orchestrator: WIB circadian alignment, real DB missions & Invariants 9/13/14/19/23.

import { useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useDashboardData } from '@/hooks/useDashboardData'
import { getDaysRemaining, hasPaidAiQuota } from '@/utils/subscriptionHelpers'
import { getWibHour } from '@/utils/wibTime'
import {
  getEnvironmentalWeather,
  getTimeOfDayGreeting,
  isNightHour,
  readDismissedAppBanner,
} from '@/utils/dashboardHelpers'
import { DashboardBanners } from '@/components/dashboard/DashboardBanners'
import { DashboardDesktopHero } from '@/components/dashboard/DashboardDesktopHero'
import { DashboardMobileHero } from '@/components/dashboard/DashboardMobileHero'
import { SkinTrendCard } from '@/components/dashboard/SkinTrendCard'
import { DailyMissionsCard } from '@/components/dashboard/DailyMissionsCard'
import { SkinComparisonCard } from '@/components/dashboard/SkinComparisonCard'
import { CircadianCoachCard } from '@/components/dashboard/CircadianCoachCard'
import { ServiceMenuSheet } from '@/components/dashboard/ServiceMenuSheet'
import '@/styles/cluv/app/dashboard.css'

export default function DashboardPage() {
  const { profile, subscription, coinBalance } = useAuthStore()
  const { data, loading, error, refetch } = useDashboardData()

  const wibHour = getWibHour()
  const isNight = isNightHour(wibHour)
  const timeOfDay = getTimeOfDayGreeting(wibHour)
  const weather = getEnvironmentalWeather(wibHour)

  const [showExpiryBanner, setShowExpiryBanner] = useState(true)
  const [showAppBanner, setShowAppBanner] = useState(() => !readDismissedAppBanner())
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false)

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

  const userName = profile?.full_name || 'Pengguna'
  const firstName = userName.split(' ')[0]
  const userInitials = profile?.full_name
    ? profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'SC'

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
  const availableCredits = (coinBalance?.balance ?? 0).toLocaleString('id-ID')

  return (
    <div className="cluv-canvas-grid cluv-dashboard-view cluv-animate-fade">
      <DashboardBanners
        hasActivePaidPass={hasPaidTier}
        daysRemaining={daysRemaining}
        expiresAt={subscription?.expires_at}
        showExpiryBanner={showExpiryBanner}
        onDismissExpiryBanner={() => setShowExpiryBanner(false)}
        showAppBanner={showAppBanner}
        onDismissAppBanner={() => setShowAppBanner(false)}
        dashboardError={error}
        onRetryDashboard={() => void refetch()}
      />

      <DashboardDesktopHero
        timeOfDay={timeOfDay}
        firstName={firstName}
        todayFormatted={todayFormatted}
        weather={weather}
        isNight={isNight}
        loading={loading}
        skinAssessment={skinAssessment}
        lastScanDate={lastScanDate}
        productSummary={productSummary}
      />

      <DashboardMobileHero
        firstName={firstName}
        userInitials={userInitials}
        hasPaidTier={hasPaidTier}
        availableCredits={availableCredits}
        loading={loading}
        skinAssessment={skinAssessment}
        isNight={isNight}
        weather={weather}
        dailyMissions={missions.active_list}
        onOpenMoreSheet={() => setIsMoreSheetOpen(true)}
      />

      <div className="cluv-bento-grid is-hero">
        <SkinTrendCard
          loading={loading}
          faceTrend={faceTrend}
          scanCounts={scanCounts}
          productSummary={productSummary}
        />

        <DailyMissionsCard loading={loading} missions={missions.active_list} />
      </div>

      <div className="cluv-bento-grid is-hero">
        <SkinComparisonCard
          loading={loading}
          faceTrend={faceTrend}
          skinAssessment={skinAssessment}
        />

        <CircadianCoachCard isNight={isNight} />
      </div>

      <ServiceMenuSheet
        isOpen={isMoreSheetOpen}
        onClose={() => setIsMoreSheetOpen(false)}
        dailyMissions={missions.active_list}
      />
    </div>
  )
}
