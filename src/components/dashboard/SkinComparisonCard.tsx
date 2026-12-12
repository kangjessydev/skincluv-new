// src/components/dashboard/SkinComparisonCard.tsx
// Temporal skin comparison card enforcing MCID < 5pt & >= 7-day guardrails (Invariant 14 & 19).

import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  HeartPulse,
  Minus,
  ScanFace,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Button, ScoreRing, Skeleton, SkeletonText } from '@/components/ui'
import type {
  DashboardFaceTrendPoint,
  DashboardSkinAssessment,
} from '@/hooks/useDashboardData'
import { evaluateComparisonSummary, getScoreVariant } from '@/utils/dashboardHelpers'

export interface SkinComparisonCardProps {
  loading: boolean
  faceTrend: DashboardFaceTrendPoint[]
  skinAssessment?: DashboardSkinAssessment
}

export function SkinComparisonCard({
  loading,
  faceTrend,
  skinAssessment,
}: SkinComparisonCardProps) {
  const baselineScan = faceTrend.length > 1 ? faceTrend[0] : null
  const latestScan = faceTrend.length > 0 ? faceTrend[faceTrend.length - 1] : null
  const hasComparisonData = faceTrend.length >= 2 && baselineScan !== null && latestScan !== null

  const comparison = hasComparisonData
    ? evaluateComparisonSummary(baselineScan, latestScan, skinAssessment)
    : null

  return (
    <section className="cluv-bento-card">
      <div className="cluv-bento-header">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm">
            <HeartPulse size={18} />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <h2 className="cluv-title-card">Transformasi &amp; Komparasi</h2>
          <p className="cluv-caption cluv-text-muted">
            Evaluasi perkembangan kondisi kulit lintas waktu
          </p>
        </div>
        <div className="cluv-bento-header-action">
          <Button variant="outline" size="sm" iconRight={<ArrowUpRight size={14} />} to="/scan-history">
            Riwayat
          </Button>
        </div>
      </div>

      <div className="cluv-bento-body">
        {loading ? (
          <div className="cluv-flex-row cluv-gap-4 cluv-items-center cluv-py-6">
            <Skeleton height={60} width={60} radius="50%" />
            <div className="cluv-flex-1">
              <SkeletonText lines={2} />
            </div>
            <Skeleton height={60} width={60} radius="50%" />
          </div>
        ) : hasComparisonData && comparison ? (
          <div className="cluv-mt-5">
            <div className="cluv-compare-box">
              <div className="cluv-compare-col">
                <span className="cluv-compare-label">Pembanding</span>
                <ScoreRing
                  score={baselineScan.score}
                  variant={getScoreVariant(baselineScan.score)}
                  size="sm"
                />
                <span className="cluv-compare-date cluv-tabular-nums">
                  {new Date(baselineScan.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>

              <div className="cluv-compare-mid">
                <span className={`cluv-delta-pill is-${comparison.pillVariant} cluv-tabular-nums`}>
                  {comparison.pillIcon === 'up' ? (
                    <TrendingUp size={14} />
                  ) : comparison.pillIcon === 'down' ? (
                    <TrendingDown size={14} />
                  ) : (
                    <Minus size={14} />
                  )}
                  <span>{comparison.pillLabel}</span>
                </span>
                <ArrowRight size={18} className="cluv-text-muted" />
                <span className="cluv-compare-note">{comparison.badgeNote}</span>
              </div>

              <div className="cluv-compare-col">
                <span className="cluv-compare-label">Terkini</span>
                <ScoreRing
                  score={latestScan.score}
                  variant={getScoreVariant(latestScan.score)}
                  size="sm"
                />
                <span className="cluv-compare-date cluv-tabular-nums">
                  {new Date(latestScan.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>
            </div>

            <p className="cluv-body cluv-mt-4 cluv-line-relaxed cluv-text-muted">
              {comparison.narrative}
            </p>
            <p className="cluv-micro cluv-text-muted cluv-mt-2">
              Perbandingan visual kosmetik AI — bukan pengganti konsultasi dokter.
            </p>
          </div>
        ) : (
          <div className="cluv-text-center cluv-py-6">
            <HeartPulse size={32} strokeWidth={1.5} className="cluv-text-muted cluv-mx-auto" />
            <h3 className="cluv-title-card cluv-mt-2">Butuh Minimal 2 Scan Unik</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-empty-desc">
              Lakukan pemindaian wajah kedua di hari berbeda untuk membuka komparasi perkembangan
              perawatanmu.
            </p>
            <Button
              variant="primary"
              size="sm"
              iconLeft={<ScanFace size={15} />}
              to="/face-scan"
              className="cluv-mt-4"
            >
              Pindai Wajah Sekarang
            </Button>
          </div>
        )}
      </div>

      <div className="cluv-bento-footer">
        <span className="cluv-caption cluv-text-muted cluv-tabular-nums">
          {faceTrend.length > 0
            ? `${faceTrend.length} titik observasi unik tersimpan`
            : 'Belum ada data'}
        </span>
        <Button variant="ghost" size="sm" iconRight={<ChevronRight size={14} />} to="/scan-history">
          Buka Riwayat Lengkap
        </Button>
      </div>
    </section>
  )
}
