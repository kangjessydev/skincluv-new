// src/components/dashboard/SkinTrendCard.tsx
// Non-repeat face scan trend bar chart gated strictly at >= 3 unique points (Invariant 9).

import { ArrowUpRight, CalendarDays, FlaskConical, ScanFace, ShieldCheck } from 'lucide-react'
import { Badge, Button, Skeleton } from '@/components/ui'
import type {
  DashboardFaceTrendPoint,
  DashboardProductSummary,
  DashboardScanCounts,
} from '@/hooks/useDashboardData'

export interface SkinTrendCardProps {
  loading: boolean
  faceTrend: DashboardFaceTrendPoint[]
  scanCounts: DashboardScanCounts
  productSummary: DashboardProductSummary
}

export function SkinTrendCard({
  loading,
  faceTrend,
  scanCounts,
  productSummary,
}: SkinTrendCardProps) {
  const uniquePointCount = faceTrend.length
  const hasEnoughTrendData = uniquePointCount >= 3

  return (
    <section className="cluv-bento-card">
      <div className="cluv-bento-header">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm">
            <CalendarDays size={18} />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <h2 className="cluv-title-card">Tren Analisis Kulit</h2>
          <p className="cluv-caption cluv-text-muted cluv-tabular-nums">
            {hasEnoughTrendData
              ? `${uniquePointCount} scan unik terakhir · skor wajah`
              : `${uniquePointCount} scan wajah unik — butuh minimal 3 untuk melihat tren`}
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
          <div className="cluv-flex-row cluv-gap-3 cluv-items-end cluv-bars-skeleton">
            {[60, 80, 45, 95, 70, 88, 75].map((h, i) => (
              <Skeleton key={i} height={`${h}%`} width="100%" radius="8px 8px 0 0" />
            ))}
          </div>
        ) : hasEnoughTrendData ? (
          <div className="cluv-bars-row">
            {faceTrend.map((point, index, arr) => {
              const isLatest = index === arr.length - 1
              const scoreVal = Math.min(100, Math.max(0, Math.round(point.score ?? 0)))
              const dateLabel = new Date(point.created_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
              })
              return (
                <div key={point.id} className="cluv-bar-col">
                  <div className="cluv-bar-track">
                    <div
                      className={`cluv-bar-pillar ${isLatest ? 'is-latest' : ''}`}
                      style={{ height: `${scoreVal}%` }}
                    />
                    {isLatest && (
                      <span className="cluv-bar-tooltip cluv-tabular-nums">{scoreVal}</span>
                    )}
                  </div>
                  <span className="cluv-bar-label">
                    {dateLabel.split(' ')[0]} {dateLabel.split(' ')[1] ?? ''}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="cluv-text-center cluv-py-6">
            <CalendarDays size={32} strokeWidth={1.5} className="cluv-text-muted cluv-mx-auto" />
            <h3 className="cluv-title-card cluv-mt-2">Belum cukup data tren</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-empty-desc">
              Lakukan setidaknya 3 Analisis Kulit AI di momen berbeda untuk melihat grafik
              perkembangan kulitmu.
            </p>
            <Button
              variant="primary"
              size="sm"
              iconLeft={<ScanFace size={15} />}
              to="/face-scan"
              className="cluv-mt-4"
            >
              Mulai Analisis
            </Button>
          </div>
        )}
      </div>

      <div className="cluv-bento-footer cluv-flex-wrap cluv-gap-2 cluv-tabular-nums">
        <Badge variant="teal" size="sm" icon={<ScanFace size={13} />}>
          {scanCounts.face_total} Wajah
        </Badge>
        <Badge variant="slate" size="sm" icon={<FlaskConical size={13} />}>
          {scanCounts.ingredient_total} Komposisi
        </Badge>
        {productSummary.total_products_scanned > 0 && (
          <Badge variant="teal" size="sm" icon={<ShieldCheck size={13} />}>
            {productSummary.safe_products_count}/{productSummary.total_products_scanned} Sesuai
          </Badge>
        )}
      </div>
    </section>
  )
}
