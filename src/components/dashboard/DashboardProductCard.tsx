// src/components/dashboard/DashboardProductCard.tsx
// Ringkasan analisis komposisi produk (tanpa klaim terlarang "Formula Aman", Invarian 13 & 19).

import { ArrowUpRight, FlaskConical, ShieldCheck } from 'lucide-react'
import { Button, Skeleton } from '@/components/ui'
import type { DashboardProductSummary } from '@/hooks/useDashboardData'

export interface DashboardProductCardProps {
  loading: boolean
  productSummary: DashboardProductSummary
}

export function DashboardProductCard({
  loading,
  productSummary,
}: DashboardProductCardProps) {
  const { total_products_scanned, safe_products_count, avg_safety_score } = productSummary
  const hasProducts = total_products_scanned > 0
  const formattedAvg =
    typeof avg_safety_score === 'number' && Number.isFinite(avg_safety_score)
      ? Math.round(avg_safety_score)
      : null

  return (
    <section className="cluv-bento-card">
      <div className="cluv-bento-header">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm is-teal">
            <FlaskConical size={18} aria-hidden="true" />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <h2 className="cluv-title-card">Ringkasan Produk</h2>
          <p className="cluv-caption cluv-text-muted">
            Kesesuaian komposisi terhadap profil kulitmu
          </p>
        </div>
      </div>

      <div className="cluv-bento-body">
        {loading ? (
          <div className="cluv-dash-stat-grid">
            <Skeleton height={72} width="100%" radius="12px" />
            <Skeleton height={72} width="100%" radius="12px" />
          </div>
        ) : hasProducts ? (
          <div className="cluv-dash-product-body">
            <div className="cluv-dash-stat-grid">
              <div className="cluv-dash-stat-box">
                <span className="cluv-micro cluv-text-muted">Produk Dipindai</span>
                <strong className="cluv-dash-stat-num cluv-tabular-nums">
                  {total_products_scanned}
                </strong>
              </div>
              <div className="cluv-dash-stat-box is-tinted">
                <span className="cluv-micro cluv-text-muted">Formula Sesuai</span>
                <strong className="cluv-dash-stat-num cluv-tabular-nums">
                  {safe_products_count}
                </strong>
              </div>
            </div>

            <div className="cluv-dash-avg-row">
              <ShieldCheck size={16} className="cluv-text-teal cluv-flex-shrink-0" aria-hidden="true" />
              <span className="cluv-caption cluv-text-muted">
                Rata-rata skor kesesuaian formula:{' '}
                <strong className="cluv-tabular-nums cluv-text-dark">
                  {formattedAvg !== null ? `${formattedAvg}/100` : 'Belum tersedia'}
                </strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="cluv-dash-empty-box">
            <FlaskConical size={28} strokeWidth={1.6} className="cluv-text-muted" aria-hidden="true" />
            <h3 className="cluv-title-card cluv-mt-2">Belum ada produk dipindai</h3>
            <p className="cluv-caption cluv-text-muted cluv-dash-empty-desc">
              Foto label komposisi skincare untuk memeriksa potensi iritan dan kecocokannya dengan
              profil kulitmu.
            </p>
          </div>
        )}
      </div>

      <div className="cluv-bento-footer">
        <Button
          variant="outline"
          size="sm"
          block
          iconLeft={<FlaskConical size={15} />}
          iconRight={<ArrowUpRight size={14} />}
          to="/ingredient-scan"
        >
          Analisis Komposisi Produk
        </Button>
      </div>
    </section>
  )
}
