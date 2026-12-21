// src/pages/app/MissionsPage.tsx
// Thin Missions & Rewards composer using WIB-aligned hook, Error/Empty states & Tailwind cards.

import { AlertTriangle, Loader2, Trophy } from 'lucide-react'
import { useMissionsData } from '@/hooks/useMissionsData'
import { MissionsWalletCard } from '@/components/missions/MissionsWalletCard'
import { DailyCheckinCard } from '@/components/missions/DailyCheckinCard'
import { MissionTaskCard } from '@/components/missions/MissionTaskCard'
import { Alert, Button, Card, EmptyState, PageHeader, Toast } from '@/components/ui'

export default function MissionsPage() {
  const {
    loading,
    error,
    refetch,
    claimingSlug,
    claimFeedback,
    clearClaimFeedback,
    handleClaim,
    totalEarned,
    currentBalanceDisplay,
    readyCount,
    completedDailyCount,
    totalDailyCount,
    dailyPercent,
    loginMission,
    feedMissions,
    checkinDays,
    currentStreakDays,
  } = useMissionsData()

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        title="Misi & Hadiah Credits"
        subtitle="Selesaikan aktivitas harian dan tantangan mingguan untuk mengumpulkan AI Credits gratis di Skincluv!"
      />

      {error && (
        <Alert
          variant="danger"
          icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />}
          title="Gagal Memuat Daftar Misi"
          action={
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <MissionsWalletCard
        currentBalanceDisplay={currentBalanceDisplay}
        readyCount={readyCount}
        totalEarned={totalEarned}
        completedDailyCount={completedDailyCount}
        totalDailyCount={totalDailyCount}
        dailyPercent={dailyPercent}
      />

      <DailyCheckinCard
        loginMission={loginMission}
        checkinDays={checkinDays}
        currentStreakDays={currentStreakDays}
        claimingSlug={claimingSlug}
        onClaim={(m) => void handleClaim(m)}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-foreground">Daftar Misi &amp; Hadiah</h2>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {feedMissions.length} Misi Tersedia
          </span>
        </div>

        {loading ? (
          <Card>
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
              <span className="text-xs text-muted-foreground">Memuat data misi...</span>
            </div>
          </Card>
        ) : feedMissions.length === 0 ? (
          <Card>
            <EmptyState
              icon={Trophy}
              title="Tidak ada misi tersedia"
              description="Cek kembali nanti untuk misi harian dan mingguan baru."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {feedMissions.map((mission) => (
              <MissionTaskCard
                key={mission.id}
                mission={mission}
                claimingSlug={claimingSlug}
                onClaim={(m) => void handleClaim(m)}
              />
            ))}
          </div>
        )}
      </div>

      <Toast
        isOpen={Boolean(claimFeedback)}
        onClose={clearClaimFeedback}
        variant={claimFeedback?.type === 'success' ? 'success' : 'error'}
        message={claimFeedback?.message || ''}
      />
    </div>
  )
}
