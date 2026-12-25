import { MessageCircle, ScanFace, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ENABLE_FACE_SCAN } from '@/config/featureFlags'
import { ScoreRing } from '@/components/ui'
import { Badge, Card, Skeleton, buttonVariants } from '@/components/ui'
import type { DashboardSkinAssessment } from '@/hooks/useDashboardData'
import { cn } from '@/lib/utils'
import { cleanStatusLabel, getScoreVariant, getStatusVariant } from '@/utils/dashboardHelpers'

export interface DashboardSkinHeroProps {
  firstName: string
  timeOfDay: string
  loading: boolean
  skinAssessment?: DashboardSkinAssessment
  lastScanDate: string | null
  availableCredits: string
  hasPaidTier: boolean
}

function getBadgeVariant(statusVariant: ReturnType<typeof getStatusVariant>) {
  if (statusVariant === 'optimal') return 'brand' as const
  if (statusVariant === 'attention') return 'gold' as const
  if (statusVariant === 'alert') return 'destructive' as const
  return 'secondary' as const
}

export function DashboardSkinHero({
  firstName,
  timeOfDay,
  loading,
  skinAssessment,
  lastScanDate,
  availableCredits,
  hasPaidTier,
}: DashboardSkinHeroProps) {
  const hasScan = Boolean(skinAssessment?.has_face_scan && skinAssessment.latest_score !== null)
  const score = skinAssessment?.latest_score ?? null
  const statusLabel = cleanStatusLabel(skinAssessment?.latest_status)
  const statusVariant = getStatusVariant(skinAssessment?.latest_status)
  const skinType = skinAssessment?.skin_type || 'Belum terpetakan'

  return (
    <section aria-label="Ringkasan Kondisi Kulit">
      <Card className="border-brand-line/70 bg-linear-to-br from-card via-card to-brand-soft/50 p-5 shadow-sm sm:p-6">
        {loading ? (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
            <div className="w-full flex-1 space-y-2.5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-9 w-52 rounded-full" />
            </div>
          </div>
        ) : hasScan && score !== null ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex justify-center sm:shrink-0">
              <ScoreRing score={score} variant={getScoreVariant(score)} size="lg" />
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={getBadgeVariant(statusVariant)}>Status: {statusLabel}</Badge>
                <Badge variant="secondary">Tipe: {skinType}</Badge>
                <Badge variant={hasPaidTier ? 'gold' : 'outline'} className="tabular-nums">
                  {availableCredits} Credits
                </Badge>
              </div>

              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                Selamat {timeOfDay}, {firstName}
              </h2>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {skinAssessment?.analysis_notes ||
                  'Pemetaan visual terbaru siap dipakai sebagai acuan rutinitas skincare harianmu.'}
              </p>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  {ENABLE_FACE_SCAN && (
                    <Link
                      to="/face-scan"
                      className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}
                    >
                      <ScanFace className="h-4 w-4" aria-hidden="true" />
                      <span>Pindai Ulang</span>
                    </Link>
                  )}
                  <Link
                    to="/chatbot"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'rounded-full bg-card'
                    )}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Tanya Skinsistant</span>
                  </Link>
                </div>
                {lastScanDate && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Observasi terakhir: {lastScanDate} WIB
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-primary"
            >
              <Sparkles className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                Selamat {timeOfDay}, {firstName}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Mulai pemetaan visual kulit AI pertamamu untuk melihat skor kondisi kulit, tren
                berkala, dan saran rutinitas yang lebih terarah.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {ENABLE_FACE_SCAN && (
                  <Link
                    to="/face-scan"
                    className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}
                  >
                    <ScanFace className="h-4 w-4" aria-hidden="true" />
                    <span>Mulai Skin Assessment</span>
                  </Link>
                )}
                <Link
                  to="/ingredient-scan"
                  className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}
                >
                  <span>Cek Bahan INCI</span>
                </Link>
                <Link
                  to="/chatbot"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'rounded-full bg-card'
                  )}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Tanya Skinsistant</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
