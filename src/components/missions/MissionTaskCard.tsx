// src/components/missions/MissionTaskCard.tsx
// Individual mission card with Claim button lock & accessible action navigation.

import { ArrowRight, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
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
    <div
      className={`cluv-simple-mission-card ${
        mission.is_claimed ? 'is-claimed' : isCompleted ? 'is-ready' : ''
      }`}
    >
      <div className="cluv-simple-mission-info">
        <h3 className="cluv-simple-mission-title cluv-mb-1">{mission.title}</h3>
        {mission.description && <p className="cluv-simple-mission-desc">{mission.description}</p>}

        {mission.target > 1 && !mission.is_claimed && (
          <div className="cluv-simple-mission-progress">
            <div className="cluv-simple-mission-progress-track">
              <div
                className="cluv-simple-mission-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="cluv-simple-mission-progress-text cluv-tabular-nums">
              {mission.progress}/{mission.target}
            </span>
          </div>
        )}

        <div className="cluv-simple-mission-reward cluv-tabular-nums">
          <Sparkles size={13} className="cluv-text-gold" />
          <span>+{mission.reward_coins} Credits</span>
        </div>
      </div>

      <div className="cluv-simple-mission-action">
        {mission.is_claimed ? (
          <Badge variant="teal" size="sm" icon={<CheckCircle2 size={13} />}>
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
            <span className="cluv-hide-mobile">Klaim Hadiah ⚡</span>
            <span className="cluv-hide-desktop">Klaim ⚡</span>
          </Button>
        ) : actionMeta ? (
          <Button
            variant="outline"
            size="sm"
            className="cluv-simple-mission-btn"
            to={actionMeta.to}
            aria-label={actionMeta.label}
            iconRight={<ArrowRight size={13} className="cluv-hide-mobile" />}
          >
            <span className="cluv-hide-mobile">{actionMeta.label}</span>
            <ChevronRight size={18} className="cluv-hide-desktop" />
          </Button>
        ) : (
          <Badge variant="slate" size="sm">
            Belum Selesai
          </Badge>
        )}
      </div>
    </div>
  )
}
