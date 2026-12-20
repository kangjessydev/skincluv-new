// src/components/dashboard/DashboardRoutineStrip.tsx
// Strip fokus sirkadian WIB & progres misi harian nyata (maks 3 baris kompak, anti box soup).

import { Link } from 'react-router-dom'
import { Check, ChevronRight, Moon, Sparkles, SunMedium } from 'lucide-react'
import { Badge, Button, Skeleton } from '@/components/ui'
import type { DashboardMissionItem } from '@/hooks/useDashboardData'
import { resolveMissionRoute } from '@/utils/dashboardHelpers'

export interface DashboardRoutineStripProps {
  loading: boolean
  isNight: boolean
  completedCount: number
  totalCount: number
  missions: DashboardMissionItem[]
}

export function DashboardRoutineStrip({
  loading,
  isNight,
  completedCount,
  totalCount,
  missions,
}: DashboardRoutineStripProps) {
  const visibleMissions = missions.slice(0, 3)
  const promptText = isNight
    ? 'Bagaimana urutan layering skincare malam yang tepat untuk menjaga skin barrier?'
    : 'Bagaimana cara re-apply sunscreen yang tepat saat beraktivitas di siang hari?'

  return (
    <section className="cluv-dash-routine" aria-label="Rutinitas & Misi Harian">
      <div className={`cluv-dash-phase-box${isNight ? ' is-night' : ' is-day'}`}>
        <div className="cluv-dash-phase-icon">
          {isNight ? <Moon size={18} aria-hidden="true" /> : <SunMedium size={18} aria-hidden="true" />}
        </div>
        <div className="cluv-dash-phase-copy">
          <strong className="cluv-dash-phase-title">
            {isNight ? 'Fokus Malam · Regenerasi Barrier' : 'Fokus Siang · Proteksi UV'}
          </strong>
          <p className="cluv-dash-phase-desc">
            {isNight
              ? 'Prioritaskan pembersihan lembut dan pelembap penenang agar barrier kulit pulih optimal saat istirahat.'
              : 'Pastikan sunscreen merata dan jaga hidrasi kulit selama beraktivitas di luar ruangan.'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          iconLeft={<Sparkles size={14} />}
          to={`/chatbot?q=${encodeURIComponent(promptText)}`}
          className="cluv-dash-phase-cta"
        >
          Tanya AI
        </Button>
      </div>

      <div className="cluv-dash-missions-strip">
        <div className="cluv-dash-missions-head">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2">
            <h2 className="cluv-title-card cluv-m-0">Misi Glow Hari Ini</h2>
            <Badge variant="teal" size="sm" className="cluv-tabular-nums">
              {completedCount}/{totalCount} Selesai
            </Badge>
          </div>
          <Button variant="ghost" size="sm" iconRight={<ChevronRight size={14} />} to="/missions">
            Lihat Semua
          </Button>
        </div>

        {loading ? (
          <div className="cluv-flex-col cluv-gap-2">
            <Skeleton height={44} width="100%" radius="10px" />
            <Skeleton height={44} width="100%" radius="10px" />
          </div>
        ) : visibleMissions.length === 0 ? (
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Semua misi harian akan muncul di sini. Buka halaman Misi Glow untuk klaim bonus harian.
          </p>
        ) : (
          <div className="cluv-dash-mission-list">
            {visibleMissions.map((mission) => {
              const target = resolveMissionRoute(mission)
              return (
                <Link
                  key={mission.id}
                  to={target}
                  className={`cluv-dash-mission-row${mission.is_completed ? ' is-completed' : ''}`}
                >
                  <span className="cluv-dash-mission-check" aria-hidden="true">
                    {mission.is_completed && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span className="cluv-dash-mission-name">{mission.name}</span>
                  <Badge variant={mission.is_completed ? 'slate' : 'gold'} size="sm" className="cluv-tabular-nums">
                    +{mission.coin_reward}
                  </Badge>
                  <ChevronRight size={15} className="cluv-text-muted" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
