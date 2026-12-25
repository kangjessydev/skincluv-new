import { useState } from 'react'
import { AlertTriangle, Clock, FileSearch, FlaskConical, LayoutGrid, Store, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useDashboardData } from '@/hooks/useDashboardData'
import { getDaysRemaining, hasPaidAiQuota } from '@/utils/subscriptionHelpers'
import { getWibHour } from '@/utils/wibTime'
import { getTimeOfDayGreeting, isNightHour } from '@/utils/dashboardHelpers'
import { cn } from '@/lib/utils'
import { Button, buttonVariants, Tabs, type TabItem } from '@/components/ui'
import { BrandWidgetManagerPanel } from '@/components/dashboard/BrandWidgetManagerPanel'
import { DashboardSkinHero } from '@/components/dashboard/DashboardSkinHero'
import { DashboardAnalyticsCard } from '@/components/dashboard/DashboardAnalyticsCard'
import { DashboardProductCard } from '@/components/dashboard/DashboardProductCard'
import { DashboardRoutineStrip } from '@/components/dashboard/DashboardRoutineStrip'

type WorkspaceTab = 'widget' | 'riwayat'

export default function DashboardPage() {
  const { profile, subscription, coinBalance } = useAuthStore()
  const { data, loading, error, refetch } = useDashboardData()
  const [showExpiryBanner, setShowExpiryBanner] = useState(true)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('widget')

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

  const tabs: TabItem<WorkspaceTab>[] = [
    {
      value: 'widget',
      label: 'Hosted Widget',
      icon: <Store className="h-3.5 w-3.5" aria-hidden="true" />,
      content: (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" to="/" iconLeft={<FileSearch className="h-3.5 w-3.5" aria-hidden="true" />}>
              Cek Skrip Anti-AHR
            </Button>
            <Button variant="outline" size="sm" to="/ingredient-scan" iconLeft={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />}>
              Cek Bahan INCI
            </Button>
            <Button variant="ghost" size="sm" to="/paket">
              Status &amp; Paket Akses →
            </Button>
          </div>
          <BrandWidgetManagerPanel />
        </div>
      ),
    },
    {
      value: 'riwayat',
      label: 'Ringkasan Kulit',
      icon: <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />,
      content: (
        <div className="space-y-4 lg:space-y-6">
          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-destructive/25 bg-danger-soft p-4 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                <div>
                  <p className="font-bold text-destructive">Gagal Memuat Ringkasan Kulit</p>
                  <p className="mt-0.5 text-xs text-foreground/80">{error}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="shrink-0 bg-card" onClick={() => void refetch()}>
                Coba Lagi
              </Button>
            </div>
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

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-8">
              <DashboardAnalyticsCard
                loading={loading}
                faceTrend={faceTrend}
                scanCounts={scanCounts}
                skinAssessment={skinAssessment}
              />
            </div>

            <div className="lg:col-span-4">
              <DashboardProductCard loading={loading} productSummary={productSummary} />
            </div>
          </div>

          <DashboardRoutineStrip
            loading={loading}
            isNight={isNight}
            completedCount={missions.completed}
            totalCount={missions.total}
            missions={missions.active_list}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-6 lg:space-y-6 lg:px-8 lg:py-8">
      <header className="hidden lg:block">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Workspace Kreator &amp; Brand
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{todayFormatted}</p>
      </header>

      {showExpiryAlert && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-gold-line bg-gold-soft p-4 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            {daysRemaining === 1 ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            )}
            <div>
              <p className="font-bold text-foreground">Masa Aktif Paket Segera Berakhir</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Paket Akses kamu tersisa <strong>{daysRemaining} hari</strong> ({formattedExpiry}).
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link to="/paket" className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}>
              Perpanjang
            </Link>
            <button
              type="button"
              onClick={() => setShowExpiryBanner(false)}
              aria-label="Tutup peringatan masa aktif"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-card/80 hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <Tabs
        items={tabs}
        value={activeTab}
        onValueChange={setActiveTab}
        variant="segmented"
        fullWidth
        ariaLabel="Tab Workspace Hosted Widget dan Ringkasan Kulit"
      />
    </div>
  )
}
