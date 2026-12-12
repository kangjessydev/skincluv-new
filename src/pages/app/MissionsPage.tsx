// src/pages/app/MissionsPage.tsx
// Thin Cluv Missions & Rewards composer using WIB-aligned hook, Error/Empty states & Cluv cards.

import { AlertTriangle, Loader2, Trophy } from 'lucide-react'
import { useMissionsData } from '@/hooks/useMissionsData'
import { MissionsWalletCard } from '@/components/missions/MissionsWalletCard'
import { DailyCheckinCard } from '@/components/missions/DailyCheckinCard'
import { MissionTaskCard } from '@/components/missions/MissionTaskCard'
import { Alert, Button, Card, EmptyState, Toast } from '@/components/ui'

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
    <div className="cluv-canvas-grid cluv-animate-fade">
      <div className="cluv-mb-4">
        <h1 className="cluv-title-page">Misi &amp; Hadiah Credits</h1>
        <p className="cluv-caption cluv-text-muted">
          Selesaikan aktivitas harian dan tantangan mingguan untuk mengumpulkan AI Credits gratis di
          Skincluv!
        </p>
      </div>

      {error && (
        <div className="cluv-mb-4">
          <Alert
            variant="danger"
            icon={<AlertTriangle size={18} />}
            title="Gagal Memuat Daftar Misi"
            action={
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                Coba Lagi
              </Button>
            }
          >
            {error}
          </Alert>
        </div>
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

      <div className="cluv-flex-between cluv-items-center cluv-mt-2 cluv-mb-3">
        <h2 className="cluv-title-card cluv-m-0">Daftar Misi &amp; Hadiah</h2>
        <span className="cluv-caption cluv-text-muted cluv-tabular-nums">
          {feedMissions.length} Misi Tersedia
        </span>
      </div>

      {loading ? (
        <Card>
          <div className="cluv-text-center cluv-py-6">
            <Loader2 size={24} className="cluv-animate-spin cluv-text-teal cluv-mx-auto cluv-mb-2" />
            <span className="cluv-caption cluv-text-muted">Memuat data misi...</span>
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
        <div className="cluv-missions-grid">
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

      <Toast
        isOpen={Boolean(claimFeedback)}
        onClose={clearClaimFeedback}
        variant={claimFeedback?.type === 'success' ? 'success' : 'error'}
        message={claimFeedback?.message || ''}
      />
    </div>
  )
}
