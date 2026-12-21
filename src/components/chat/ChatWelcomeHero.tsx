import { FlaskConical, ScanFace, Sparkles } from 'lucide-react'
import { ScoreRing } from '@/components/ui'
import { Badge, Button, Card, Skeleton } from '@/components/ui/shadcn'
import type { DashboardSkinAssessment } from '@/hooks/useDashboardData'
import { SUGGESTION_CHIPS } from '@/pages/app/chatbotTypes'
import { cleanStatusLabel, getScoreVariant, getStatusVariant } from '@/utils/dashboardHelpers'

interface ChatWelcomeHeroProps {
  userName: string
  skinAssessment?: DashboardSkinAssessment
  isLoadingSkin?: boolean
  onSuggestionClick: (chip: string) => void
  onNavigate: (path: string) => void
  onTriggerPhotoUpload?: () => void
}

function getStatusBadgeVariant(variant: ReturnType<typeof getStatusVariant>) {
  if (variant === 'optimal') return 'brand' as const
  if (variant === 'attention') return 'gold' as const
  if (variant === 'alert') return 'destructive' as const
  return 'secondary' as const
}

export default function ChatWelcomeHero({
  userName,
  skinAssessment,
  isLoadingSkin = false,
  onSuggestionClick,
  onNavigate,
  onTriggerPhotoUpload,
}: ChatWelcomeHeroProps) {
  const hasScan = Boolean(skinAssessment?.has_face_scan && skinAssessment.latest_score !== null)
  const score = skinAssessment?.latest_score ?? null
  const statusLabel = cleanStatusLabel(skinAssessment?.latest_status)
  const statusVariant = getStatusVariant(skinAssessment?.latest_status)
  const skinType = skinAssessment?.skin_type || 'Belum terpetakan'

  return (
    <section
      aria-label="Mulai percakapan dengan Skinsistant AI"
      className="mx-auto w-full max-w-3xl px-0 pt-3 pb-6 sm:pt-8 sm:pb-4"
    >
      <div className="mb-4 text-center sm:mb-6">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25 sm:h-14 sm:w-14"
        >
          <Sparkles className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Halo, {userName}
        </h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Tanya skincare, cek foto kemasan, atau lanjutkan pemetaan visual kulitmu.
        </p>
      </div>

      <Card className="mb-5 border-brand-line/70 bg-linear-to-br from-card via-card to-brand-soft/45 p-4 shadow-sm sm:p-5">
        {isLoadingSkin ? (
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-8 w-44 rounded-full" />
            </div>
          </div>
        ) : hasScan && score !== null ? (
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-3.5 sm:flex-1">
              <div className="shrink-0">
                <ScoreRing score={score} variant={getScoreVariant(score)} size="sm" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={getStatusBadgeVariant(statusVariant)}>
                    {statusLabel}
                  </Badge>
                  <Badge variant="secondary">{skinType}</Badge>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {skinAssessment?.analysis_notes ||
                    'Observasi visual terbaru siap dipakai sebagai acuan rutinitasmu.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0 sm:flex-col">
              <Button
                size="sm"
                className="flex-1 rounded-full sm:flex-none"
                onClick={() => onNavigate('/face-scan')}
              >
                <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pindai Ulang</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 rounded-full bg-card sm:flex-none"
                onClick={() => (onTriggerPhotoUpload ? onTriggerPhotoUpload() : onNavigate('/ingredient-scan'))}
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cek Kemasan</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-primary"
              >
                <ScanFace className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">Belum ada observasi kulit</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Mulai pemetaan visual AI agar jawaban Skinsistant lebih personal.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <Button
                size="sm"
                className="flex-1 rounded-full sm:flex-none"
                onClick={() => onNavigate('/face-scan')}
              >
                <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mulai Skin Assessment</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 rounded-full bg-card sm:flex-none"
                onClick={() => (onTriggerPhotoUpload ? onTriggerPhotoUpload() : onNavigate('/ingredient-scan'))}
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cek Foto Kemasan</span>
              </Button>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onSuggestionClick(chip)}
            className="flex min-h-11 items-start gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-xs font-medium leading-snug text-foreground shadow-2xs transition-[border-color,background-color,transform] duration-150 hover:border-brand-line hover:bg-brand-soft/45 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{chip}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
