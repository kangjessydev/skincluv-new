// src/components/dashboard/DashboardSkinHero.tsx
// Hero Ringkasan Kulit tunggal responsif (Desktop & Mobile): ScoreRing, status & 1 CTA utama.

import { MessageCircle, ScanFace, Sparkles } from 'lucide-react'
import { Badge, Button, ScoreRing, Skeleton, SkeletonText } from '@/components/ui'
import type { DashboardSkinAssessment } from '@/hooks/useDashboardData'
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
  if (statusVariant === 'optimal') return 'teal' as const
  if (statusVariant === 'attention') return 'gold' as const
  if (statusVariant === 'alert') return 'rose' as const
  return 'slate' as const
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
    <section className="cluv-dash-hero" aria-label="Ringkasan Kondisi Kulit">
      {loading ? (
        <div className="cluv-dash-hero-grid">
          <div className="cluv-dash-hero-ring">
            <Skeleton width={104} height={104} radius="50%" />
          </div>
          <div className="cluv-dash-hero-body">
            <Skeleton width="45%" height={20} radius="8px" />
            <div className="cluv-mt-2">
              <SkeletonText lines={2} />
            </div>
          </div>
        </div>
      ) : hasScan && score !== null ? (
        <div className="cluv-dash-hero-grid">
          <div className="cluv-dash-hero-ring">
            <ScoreRing
              score={score}
              variant={getScoreVariant(score)}
              size="lg"
            />
          </div>

          <div className="cluv-dash-hero-body">
            <div className="cluv-dash-hero-meta">
              <Badge variant={getBadgeVariant(statusVariant)} size="sm">
                Status: {statusLabel}
              </Badge>
              <Badge variant="slate" size="sm">
                Tipe: {skinType}
              </Badge>
              <Badge variant={hasPaidTier ? 'gold' : 'slate'} size="sm" className="cluv-tabular-nums">
                {availableCredits} Credits
              </Badge>
            </div>

            <h2 className="cluv-dash-hero-greeting">
              Selamat {timeOfDay}, {firstName}
            </h2>

            <p className="cluv-dash-hero-note">
              {skinAssessment?.analysis_notes ||
                'Pemetaan visual terbaru siap dipakai sebagai acuan rutinitas skincare harianmu.'}
            </p>

            <div className="cluv-dash-hero-foot">
              <div className="cluv-dash-hero-actions">
                <Button variant="primary" size="sm" iconLeft={<ScanFace size={15} />} to="/face-scan">
                  Pindai Ulang
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<MessageCircle size={15} />}
                  to="/chatbot"
                >
                  Tanya Skinsistant
                </Button>
              </div>
              {lastScanDate && (
                <span className="cluv-micro cluv-text-muted cluv-tabular-nums">
                  Observasi terakhir: {lastScanDate} WIB
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="cluv-dash-hero-empty">
          <div className="cluv-card-icon-wrap is-teal">
            <Sparkles size={20} aria-hidden="true" />
          </div>
          <div className="cluv-dash-hero-empty-text">
            <h2 className="cluv-dash-hero-greeting">
              Selamat {timeOfDay}, {firstName}
            </h2>
            <p className="cluv-dash-hero-note">
              Mulai pemetaan visual kulit AI pertamamu untuk melihat skor kondisi kulit, tren
              berkala, dan saran rutinitas yang lebih terarah.
            </p>
            <div className="cluv-dash-hero-actions cluv-mt-3">
              <Button variant="primary" size="sm" iconLeft={<ScanFace size={15} />} to="/face-scan">
                Mulai Skin Assessment
              </Button>
              <Button
                variant="outline"
                size="sm"
                iconLeft={<MessageCircle size={15} />}
                to="/chatbot"
              >
                Tanya Skinsistant
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
