// src/components/missions/MissionTaskCard.tsx
// Individual mission card with Claim button lock & accessible action navigation.

import { ArrowRight, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { MissionView } from '@/hooks/useMissionsData'

export interface MissionTaskCardProps {
  mission: MissionView
  claimingSlug: string | null
  onClaim: (mission: MissionView) => void
}

const ACTION_CONFIG: Record<string, { to: string; label: string }> = {
  face_scan: { to: '/face-scan', label: 'Mulai Scan' },
  ingredient_scan: { to: '/ingredient-scan', label: 'Pindai Produk' },
  chatbot: { to: '/chatbot', label: 'Tanya Skinsistant' },
  complete_profile: { to: '/profile', label: 'Lengkapi Profil' },
}

export function MissionTaskCard({ mission, claimingSlug, onClaim }: MissionTaskCardProps) {
  const isCompleted = mission.progress >= mission.target
  const progressPct = Math.min(100, Math.round((mission.progress / Math.max(mission.target, 1)) * 100))
  const actionMeta = mission.action ? ACTION_CONFIG[mission.action] : undefined
  const isClaimingThis = claimingSlug === mission.slug
  const isBusy = Boolean(claimingSlug)

  return (
    <Card
      size="sm"
      className={cn(
        'flex items-center justify-between gap-3.5',
        mission.is_claimed
          ? 'border-border/80 bg-muted/35 opacity-85'
          : isCompleted && 'border-brand-line bg-brand-soft/35'
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="text-sm font-bold leading-snug text-foreground">{mission.title}</h3>
        {mission.description && (
          <p className="text-xs leading-relaxed text-muted-foreground">{mission.description}</p>
        )}

        {mission.target > 1 && !mission.is_claimed && (
          <div className="flex items-center gap-2 pt-0.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
              {mission.progress}/{mission.target}
            </span>
          </div>
        )}

        <div className="inline-flex items-center gap-1 rounded-full border border-gold-line bg-gold-soft px-2 py-0.5 text-[11px] font-bold text-gold tabular-nums">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>+{mission.reward_coins} Credits</span>
        </div>
      </div>

      <div className="shrink-0">
        {mission.is_claimed ? (
          <Badge
            variant="brand"
            size="sm"
            icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
          >
            Diklaim
          </Badge>
        ) : isCompleted ? (
          <Button
            variant="primary"
            size="sm"
            loading={isClaimingThis}
            disabled={isBusy}
            onClick={() => onClaim(mission)}
          >
            <span className="hidden sm:inline">Klaim Hadiah ⚡</span>
            <span className="sm:hidden">Klaim ⚡</span>
          </Button>
        ) : actionMeta ? (
          <Button
            variant="outline"
            size="sm"
            to={actionMeta.to}
            aria-label={actionMeta.label}
            iconRight={<ArrowRight className="hidden h-3 w-3 sm:inline-flex" aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{actionMeta.label}</span>
            <ChevronRight className="h-4 w-4 sm:hidden" aria-hidden="true" />
          </Button>
        ) : (
          <Badge variant="secondary" size="sm">
            Belum Selesai
          </Badge>
        )}
      </div>
    </Card>
  )
}
