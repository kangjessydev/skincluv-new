// src/components/dashboard/DashboardAnalyticsCard.tsx
// Kartu analitik bertab: Grafik Tren (Invarian 9 >=3 non-repeat) & Komparasi MCID (Invarian 14).

import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  FlaskConical,
  HeartPulse,
  Minus,
  ScanFace,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Badge, Button, ScoreRing, Skeleton, SkeletonText, Tabs, type TabItem } from '@/components/ui'
import type {
  DashboardFaceTrendPoint,
  DashboardScanCounts,
  DashboardSkinAssessment,
} from '@/hooks/useDashboardData'
import { evaluateComparisonSummary, getScoreVariant } from '@/utils/dashboardHelpers'

export interface DashboardAnalyticsCardProps {
  loading: boolean
  faceTrend: DashboardFaceTrendPoint[]
  scanCounts: DashboardScanCounts
  skinAssessment?: DashboardSkinAssessment
}

type AnalyticsTab = 'tren' | 'komparasi'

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

  const trendContent = loading ? (
    <div className="cluv-dash-bars-skeleton">
      {[56, 78, 48, 92, 68, 84, 74].map((h, i) => (
        <Skeleton key={i} height={`${h}%`} width="100%" radius="8px 8px 0 0" />
      ))}
    </div>
  ) : hasEnoughTrendData ? (
    <div className="cluv-dash-bars-row" aria-label="Grafik tren skor observasi wajah">
      {faceTrend.map((point, index, arr) => {
        const isLatest = index === arr.length - 1
        const scoreVal = Math.min(100, Math.max(0, Math.round(point.score ?? 0)))
        const dateLabel = new Date(point.created_at).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
        })
        return (
          <div key={point.id} className="cluv-dash-bar-col">
            <div className="cluv-dash-bar-track">
              <div
                className={`cluv-dash-bar-pillar${isLatest ? ' is-latest' : ''}`}
                style={{ height: `${scoreVal}%` }}
              />
              {isLatest && (
                <span className="cluv-dash-bar-tooltip cluv-tabular-nums">{scoreVal}</span>
              )}
            </div>
            <span className="cluv-dash-bar-label">{dateLabel}</span>
          </div>
        )
      })}
    </div>
  ) : (
    <div className="cluv-dash-empty-box">
      <CalendarDays size={28} strokeWidth={1.6} className="cluv-text-muted" aria-hidden="true" />
      <h3 className="cluv-title-card cluv-mt-2">Belum cukup data tren</h3>
      <p className="cluv-caption cluv-text-muted cluv-dash-empty-desc">
        Lakukan minimal 3 pemindaian wajah di waktu berbeda agar grafik tren unik (non-duplikat)
        terbentuk akurat.
      </p>
      <Button variant="outline" size="sm" iconLeft={<ScanFace size={14} />} to="/face-scan" className="cluv-mt-3">
        Mulai Pemindaian
      </Button>
    </div>
  )

  const comparisonContent = loading ? (
    <div className="cluv-flex-row cluv-gap-4 cluv-items-center cluv-py-6">
      <Skeleton height={56} width={56} radius="50%" />
      <div className="cluv-flex-1">
        <SkeletonText lines={2} />
      </div>
      <Skeleton height={56} width={56} radius="50%" />
    </div>
  ) : hasComparisonData && comparison && baselineScan && latestScan ? (
    <div className="cluv-dash-compare-wrap">
      <div className="cluv-compare-box">
        <div className="cluv-compare-col">
          <span className="cluv-compare-label">Pembanding</span>
          <ScoreRing score={baselineScan.score} variant={getScoreVariant(baselineScan.score)} size="sm" />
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
              <TrendingUp size={14} aria-hidden="true" />
            ) : comparison.pillIcon === 'down' ? (
              <TrendingDown size={14} aria-hidden="true" />
            ) : (
              <Minus size={14} aria-hidden="true" />
            )}
            <span>{comparison.pillLabel}</span>
          </span>
          <ArrowRight size={16} className="cluv-text-muted" aria-hidden="true" />
          <span className="cluv-compare-note">{comparison.badgeNote}</span>
        </div>

        <div className="cluv-compare-col">
          <span className="cluv-compare-label">Terkini</span>
          <ScoreRing score={latestScan.score} variant={getScoreVariant(latestScan.score)} size="sm" />
          <span className="cluv-compare-date cluv-tabular-nums">
            {new Date(latestScan.created_at).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            })}
          </span>
        </div>
      </div>

      <p className="cluv-caption cluv-text-muted cluv-line-relaxed cluv-mt-3 cluv-mb-0">
        {comparison.narrative}
      </p>
      <p className="cluv-micro cluv-text-muted cluv-mt-2 cluv-mb-0">
        Observasi visual kosmetik AI — bukan pengganti konsultasi dokter.
      </p>
    </div>
  ) : (
    <div className="cluv-dash-empty-box">
      <HeartPulse size={28} strokeWidth={1.6} className="cluv-text-muted" aria-hidden="true" />
      <h3 className="cluv-title-card cluv-mt-2">Butuh minimal 2 scan unik</h3>
      <p className="cluv-caption cluv-text-muted cluv-dash-empty-desc">
        Lakukan pemindaian kedua di hari berbeda untuk membandingkan perubahan skor secara objektif.
      </p>
      <Button variant="outline" size="sm" iconLeft={<ScanFace size={14} />} to="/face-scan" className="cluv-mt-3">
        Pindai Wajah
      </Button>
    </div>
  )

  const tabItems: TabItem<AnalyticsTab>[] = [
    { value: 'tren', label: 'Grafik Tren', content: trendContent },
    { value: 'komparasi', label: 'Komparasi MCID', content: comparisonContent },
  ]

  return (
    <section className="cluv-bento-card">
      <div className="cluv-bento-header">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm">
            <CalendarDays size={18} aria-hidden="true" />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <h2 className="cluv-title-card">Perkembangan Kulit</h2>
          <p className="cluv-caption cluv-text-muted cluv-tabular-nums">
            {uniquePointCount} scan unik non-duplikat tercatat
          </p>
        </div>
        <div className="cluv-bento-header-action">
          <Button variant="outline" size="sm" iconRight={<ArrowUpRight size={14} />} to="/scan-history">
            Riwayat
          </Button>
        </div>
      </div>

      <div className="cluv-bento-body">
        <Tabs items={tabItems} defaultValue="tren" variant="segmented" fullWidth ariaLabel="Tampilan analitik kulit" />
      </div>

      <div className="cluv-bento-footer cluv-flex-wrap cluv-gap-2 cluv-tabular-nums">
        <Badge variant="teal" size="sm" icon={<ScanFace size={13} />}>
          {scanCounts.face_total} Wajah
        </Badge>
        <Badge variant="slate" size="sm" icon={<FlaskConical size={13} />}>
          {scanCounts.ingredient_total} Komposisi
        </Badge>
        <Button variant="ghost" size="sm" iconRight={<ChevronRight size={14} />} to="/scan-history" className="cluv-dash-footer-link">
          Semua Riwayat
        </Button>
      </div>
    </section>
  )
}
