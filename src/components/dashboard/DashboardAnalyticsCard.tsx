import * as TabsPrimitive from '@radix-ui/react-tabs'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  FlaskConical,
  HeartPulse,
  Minus,
  ScanFace,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ENABLE_FACE_SCAN } from '@/config/featureFlags'
import {
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  ScoreRing,
  Skeleton,
  buttonVariants,
} from '@/components/ui'
import type {
  DashboardFaceTrendPoint,
  DashboardScanCounts,
  DashboardSkinAssessment,
} from '@/hooks/useDashboardData'
import { cn } from '@/lib/utils'
import { evaluateComparisonSummary, getScoreVariant } from '@/utils/dashboardHelpers'

export interface DashboardAnalyticsCardProps {
  loading: boolean
  faceTrend: DashboardFaceTrendPoint[]
  scanCounts: DashboardScanCounts
  skinAssessment?: DashboardSkinAssessment
}

export function DashboardAnalyticsCard({
  loading,
  faceTrend,
  scanCounts,
  skinAssessment,
}: DashboardAnalyticsCardProps) {
  const uniquePointCount = faceTrend.length
  const hasEnoughTrendData = uniquePointCount >= 3
  const baselineScan = faceTrend.length > 1 ? faceTrend[0] : null
  const latestScan = faceTrend.length > 0 ? faceTrend[faceTrend.length - 1] : null
  const hasComparisonData = faceTrend.length >= 2 && baselineScan !== null && latestScan !== null
  const comparison = hasComparisonData
    ? evaluateComparisonSummary(baselineScan, latestScan, skinAssessment)
    : null

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-primary"
          >
            <CalendarDays className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <CardTitle>Perkembangan Kulit</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {uniquePointCount} scan unik non-duplikat tercatat
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <TabsPrimitive.Root defaultValue="tren" className="space-y-4">
          <TabsPrimitive.List
            aria-label="Tampilan analitik kulit"
            className="grid w-full grid-cols-2 rounded-xl bg-muted p-1"
          >
            <TabsPrimitive.Trigger
              value="tren"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              Grafik Tren
            </TabsPrimitive.Trigger>
            <TabsPrimitive.Trigger
              value="komparasi"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              Komparasi MCID
            </TabsPrimitive.Trigger>
          </TabsPrimitive.List>

          <TabsPrimitive.Content value="tren" className="outline-none">
            {loading ? (
              <div className="flex h-44 items-end gap-2.5 pt-4">
                {[56, 78, 48, 92, 68, 84, 74].map((h, i) => (
                  <Skeleton key={i} className="flex-1 rounded-t-lg rounded-b-none" style={{ height: `${h}%` }} />
                ))}
              </div>
            ) : hasEnoughTrendData ? (
              <div className="flex h-44 items-end gap-2 pt-7 sm:gap-3" aria-label="Grafik tren skor observasi wajah">
                {faceTrend.map((point, index, arr) => {
                  const isLatest = index === arr.length - 1
                  const scoreVal = Math.min(100, Math.max(0, Math.round(point.score ?? 0)))
                  const dateLabel = new Date(point.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                  })
                  return (
                    <div key={point.id} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
                      <div className="relative flex w-full flex-1 items-end justify-center rounded-t-lg bg-muted/60">
                        <div
                          className={cn(
                            'w-full max-w-10 rounded-t-lg transition-[height] duration-300',
                            isLatest ? 'bg-primary shadow-sm shadow-primary/30' : 'bg-brand-line'
                          )}
                          style={{ height: `${scoreVal}%` }}
                        />
                        {isLatest && (
                          <span className="absolute -top-6 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground tabular-nums">
                            {scoreVal}
                          </span>
                        )}
                      </div>
                      <span className="truncate text-[10px] font-medium text-muted-foreground tabular-nums">
                        {dateLabel}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-8 text-center">
                <CalendarDays className="h-7 w-7 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-bold text-foreground">Belum cukup data tren</h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Lakukan minimal 3 pemindaian wajah di waktu berbeda agar grafik tren unik
                  (non-duplikat) terbentuk akurat.
                </p>
                {ENABLE_FACE_SCAN && (
                  <Link
                    to="/face-scan"
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-3.5 rounded-full bg-card')}
                  >
                    <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mulai Pemindaian</span>
                  </Link>
                )}
              </div>
            )}
          </TabsPrimitive.Content>

          <TabsPrimitive.Content value="komparasi" className="outline-none">
            {loading ? (
              <div className="flex items-center justify-center gap-4 py-8">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="w-28 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
                <Skeleton className="h-14 w-14 rounded-full" />
              </div>
            ) : hasComparisonData && comparison && baselineScan && latestScan ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-muted/35 p-4">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">Pembanding</span>
                    <ScoreRing score={baselineScan.score} variant={getScoreVariant(baselineScan.score)} size="sm" />
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {new Date(baselineScan.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                    <Badge
                      variant={
                        comparison.pillVariant === 'positive'
                          ? 'brand'
                          : comparison.pillVariant === 'attention'
                            ? 'warning'
                            : 'secondary'
                      }
                      className="tabular-nums"
                    >
                      {comparison.pillIcon === 'up' ? (
                        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : comparison.pillIcon === 'down' ? (
                        <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{comparison.pillLabel}</span>
                    </Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span className="max-w-[140px] text-[11px] font-medium text-muted-foreground">
                      {comparison.badgeNote}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">Terkini</span>
                    <ScoreRing score={latestScan.score} variant={getScoreVariant(latestScan.score)} size="sm" />
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {new Date(latestScan.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">{comparison.narrative}</p>
                <p className="text-[11px] text-muted-foreground">
                  Observasi visual kosmetik AI — bukan pengganti konsultasi dokter.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-8 text-center">
                <HeartPulse className="h-7 w-7 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
                <h3 className="mt-2.5 text-sm font-bold text-foreground">Butuh minimal 2 scan unik</h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Lakukan pemindaian kedua di hari berbeda untuk membandingkan perubahan skor secara
                  objektif.
                </p>
                {ENABLE_FACE_SCAN && (
                  <Link
                    to="/face-scan"
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-3.5 rounded-full bg-card')}
                  >
                    <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pindai Wajah</span>
                  </Link>
                )}
              </div>
            )}
          </TabsPrimitive.Content>
        </TabsPrimitive.Root>
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 tabular-nums">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="brand">
            <ScanFace className="h-3 w-3" aria-hidden="true" />
            {scanCounts.face_total} Wajah
          </Badge>
          <Badge variant="secondary">
            <FlaskConical className="h-3 w-3" aria-hidden="true" />
            {scanCounts.ingredient_total} Komposisi
          </Badge>
        </div>
        <Link
          to="/scan-history"
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'ml-auto h-8 px-2.5 text-xs')}
        >
          <span>Semua Riwayat</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  )
}
