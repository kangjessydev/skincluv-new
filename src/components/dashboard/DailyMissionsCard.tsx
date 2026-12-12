// src/components/dashboard/DailyMissionsCard.tsx
// DB-driven daily missions list with keyboard-accessible action buttons (zero dummy fallback).

import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Sparkles, Zap } from 'lucide-react'
import { Badge, Button, Skeleton, SkeletonText } from '@/components/ui'
import type { DashboardMissionItem } from '@/hooks/useDashboardData'
import { resolveMissionRoute } from '@/utils/dashboardHelpers'

export interface DailyMissionsCardProps {
  loading: boolean
  missions: DashboardMissionItem[]
}

export function DailyMissionsCard({ loading, missions }: DailyMissionsCardProps) {
  const navigate = useNavigate()
  const completedCount = missions.filter((m) => m.is_completed).length
  const totalCount = Math.max(missions.length, 1)
  const progressPct = Math.min(100, Math.round((completedCount / totalCount) * 100))

  return (
    <section className="cluv-bento-card">
      <div className="cluv-bento-header">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm is-gold">
            <Sparkles size={18} />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <h2 className="cluv-title-card">Misi Glow Hari Ini</h2>
          <p className="cluv-caption cluv-text-muted">Selesaikan misi · Raih AI Credits</p>
        </div>
        <div className="cluv-bento-header-action">
          <div className="cluv-flex-col cluv-items-end">
            <Badge variant="teal" size="sm" className="cluv-tabular-nums">
              {completedCount}/{missions.length} Selesai
            </Badge>
            <div className="cluv-routine-progress-track">
              <div className="cluv-routine-progress-bar" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-bento-body">
        {loading ? (
          <div className="cluv-flex-col cluv-gap-3 cluv-mt-2">
            <Skeleton height={54} width="100%" radius="12px" />
            <SkeletonText lines={2} />
          </div>
        ) : missions.length === 0 ? (
          <div className="cluv-text-center cluv-py-6">
            <Sparkles size={28} strokeWidth={1.6} className="cluv-text-muted cluv-mx-auto" />
            <h3 className="cluv-title-card cluv-mt-2">Belum ada misi aktif</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-empty-desc">
              Buka halaman Misi &amp; Hadiah untuk melihat tantangan harian dan mingguanmu.
            </p>
          </div>
        ) : (
          <div className="cluv-mission-list cluv-mt-2">
            {missions.map((mission) => {
              const isReadyToClaim =
                !mission.is_completed && mission.current_count >= mission.target_count
              const targetRoute = isReadyToClaim ? '/missions' : resolveMissionRoute(mission)

              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() => navigate(targetRoute)}
                  className={`cluv-mission-card ${mission.is_completed ? 'is-completed' : ''}`}
                >
                  <div className="cluv-mission-info">
                    <span className="cluv-mission-checkbox" aria-hidden="true">
                      {mission.is_completed && <Check size={14} strokeWidth={3} />}
                    </span>
                    <div className="cluv-mission-text">
                      <span className="cluv-mission-title cluv-block">{mission.name}</span>
                      <span className="cluv-mission-desc cluv-block">
                        {mission.is_completed
                          ? 'Misi selesai · Hadiah diklaim'
                          : isReadyToClaim
                            ? 'Target tercapai · Ketuk untuk klaim'
                            : 'Ketuk untuk selesaikan misi'}
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant={mission.is_completed ? 'slate' : 'gold'}
                    size="sm"
                    icon={<Zap size={11} />}
                    className="cluv-tabular-nums"
                  >
                    +{mission.coin_reward}
                  </Badge>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="cluv-bento-footer">
        <Button
          variant="ghost"
          size="sm"
          block
          iconRight={<ChevronRight size={14} />}
          to="/missions"
        >
          Buka Detail Misi &amp; Reward
        </Button>
      </div>
    </section>
  )
}
