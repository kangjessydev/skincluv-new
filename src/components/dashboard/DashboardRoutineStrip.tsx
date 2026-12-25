import { Link } from 'react-router-dom'
import { Check, ChevronRight, Moon, Sparkles, SunMedium } from 'lucide-react'
import { ENABLE_MISSIONS } from '@/config/featureFlags'
import { Badge, Card, Skeleton, buttonVariants } from '@/components/ui'
import type { DashboardMissionItem } from '@/hooks/useDashboardData'
import { cn } from '@/lib/utils'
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
    <section aria-label="Rutinitas & Misi Harian" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
      <Card
        className={cn(
          'flex flex-col justify-between gap-4 p-5',
          ENABLE_MISSIONS ? 'lg:col-span-5' : 'lg:col-span-12',
          isNight ? 'border-purple/20 bg-purple-soft/55' : 'border-gold-line bg-gold-soft/55'
        )}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card shadow-2xs',
              isNight ? 'text-purple' : 'text-gold'
            )}
          >
            {isNight ? <Moon className="h-5 w-5" /> : <SunMedium className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <strong className="block text-sm font-bold text-foreground">
              {isNight ? 'Fokus Malam · Regenerasi Barrier' : 'Fokus Siang · Proteksi UV'}
            </strong>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {isNight
                ? 'Prioritaskan pembersihan lembut dan pelembap penenang agar barrier kulit pulih optimal saat istirahat.'
                : 'Pastikan sunscreen merata dan jaga hidrasi kulit selama beraktivitas di luar ruangan.'}
            </p>
          </div>
        </div>
        <div>
          <Link
            to={`/chatbot?q=${encodeURIComponent(promptText)}`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full bg-card')}
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Tanya AI</span>
          </Link>
        </div>
      </Card>

      {ENABLE_MISSIONS && (
      <Card className="p-5 lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-foreground">Misi Glow Hari Ini</h2>
            <Badge variant="brand" className="tabular-nums">
              {completedCount}/{totalCount} Selesai
            </Badge>
          </div>
          <Link
            to="/missions"
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-8 px-2.5 text-xs')}
          >
            <span>Lihat Semua</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ) : visibleMissions.length === 0 ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Semua misi harian akan muncul di sini. Buka halaman Misi Glow untuk klaim bonus harian.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleMissions.map((mission) => {
              const target = resolveMissionRoute(mission)
              return (
                <Link
                  key={mission.id}
                  to={target}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm transition-colors hover:border-brand-line hover:bg-brand-soft/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    mission.is_completed && 'bg-muted/45 text-muted-foreground'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                      mission.is_completed
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card'
                    )}
                  >
                    {mission.is_completed && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate text-xs font-semibold', mission.is_completed && 'line-through')}>
                    {mission.name}
                  </span>
                  <Badge variant={mission.is_completed ? 'secondary' : 'gold'} className="tabular-nums">
                    +{mission.coin_reward}
                  </Badge>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        )}
      </Card>
      )}
    </section>
  )
}
