import { BarChart3 } from 'lucide-react'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import type { DailySeriesPoint } from './types'

interface FinancialTrendChartProps {
  dailySeries: DailySeriesPoint[]
  wacRate: number
}

const CHART_W = 720
const CHART_H = 220
const PAD_L = 54
const PAD_R = 16
const PAD_T = 18
const PAD_B = 28

export function FinancialTrendChart({ dailySeries, wacRate }: FinancialTrendChartProps) {
  const recent = dailySeries.slice(-31)
  const isTrimmed = dailySeries.length > recent.length

  const points = recent.map((d) => ({
    date: d.date,
    revenueIdr: d.revenue_idr,
    accrualCostIdr: d.cost_usd * wacRate,
    calls: d.calls,
  }))

  const hasAnyActivity = points.some((p) => p.revenueIdr > 0 || p.accrualCostIdr > 0 || p.calls > 0)
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.revenueIdr, p.accrualCostIdr))
  )

  const plotW = CHART_W - PAD_L - PAD_R
  const plotH = CHART_H - PAD_T - PAD_B
  const slotW = points.length > 0 ? plotW / points.length : plotW
  const barW = Math.max(3, Math.min(12, slotW * 0.34))

  const totalSeriesRev = points.reduce((sum, p) => sum + p.revenueIdr, 0)
  const totalSeriesCost = points.reduce((sum, p) => sum + p.accrualCostIdr, 0)
  const totalSeriesCalls = points.reduce((sum, p) => sum + p.calls, 0)

  const labelStep = points.length > 14 ? 5 : points.length > 7 ? 2 : 1

  return (
    <section className="fin-section-card" aria-label="Grafik tren harian biaya akrual dan omzet">
      <div className="fin-section-head">
        <div>
          <h2 className="fin-section-title">
            <BarChart3 size={18} className="cluv-text-teal" aria-hidden="true" />
            <span>Tren Harian Akrual: Omzet vs Konsumsi Biaya AI (WIB)</span>
          </h2>
          <p className="fin-section-desc">
            Mem-plot konsumsi biaya token riil berbasis akrual (bukan setoran kas deposit) terhadap
            omzet harian.{isTrimmed ? ` Menampilkan ${recent.length} hari terakhir.` : ''}
          </p>
        </div>

        <div className="fin-trend-legend">
          <span className="fin-legend-item">
            <span className="fin-legend-dot is-rev" aria-hidden="true" />
            Omzet Lunas (IDR)
          </span>
          <span className="fin-legend-item">
            <span className="fin-legend-dot is-cost" aria-hidden="true" />
            Konsumsi Akrual COGS (IDR)
          </span>
        </div>
      </div>

      {!hasAnyActivity ? (
        <div className="fin-trend-empty">
          Belum ada aktivitas omzet maupun panggilan AI pada rentang waktu ini.
        </div>
      ) : (
        <>
          <div className="fin-trend-svg-wrap">
            <svg
              className="fin-trend-svg"
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              role="img"
              aria-label={`Grafik batang harian ${points.length} hari membandingkan omzet dan biaya konsumsi akrual`}
            >
              {[0, 0.5, 1].map((ratio) => {
                const y = PAD_T + plotH * (1 - ratio)
                const tickVal = Math.round(maxVal * ratio)
                const compactLabel =
                  tickVal >= 1_000_000
                    ? `${(tickVal / 1_000_000).toFixed(1)}jt`
                    : tickVal >= 1000
                      ? `${Math.round(tickVal / 1000)}rb`
                      : `${tickVal}`
                return (
                  <g key={ratio}>
                    <line x1={PAD_L} y1={y} x2={CHART_W - PAD_R} y2={y} className="fin-trend-gridline" />
                    <text x={PAD_L - 6} y={y + 3} textAnchor="end" className="fin-trend-axis-label">
                      {compactLabel}
                    </text>
                  </g>
                )
              })}

              {points.map((pt, idx) => {
                const centerX = PAD_L + idx * slotW + slotW / 2
                const revH = Math.max(pt.revenueIdr > 0 ? 2 : 0, (pt.revenueIdr / maxVal) * plotH)
                const costH = Math.max(
                  pt.accrualCostIdr > 0 ? 2 : 0,
                  (pt.accrualCostIdr / maxVal) * plotH
                )
                const shortDate = pt.date.slice(5)

                return (
                  <g key={pt.date || idx}>
                    <rect
                      x={centerX - barW - 1}
                      y={PAD_T + plotH - revH}
                      width={barW}
                      height={revH}
                      rx={2}
                      className="fin-trend-bar-rev"
                    >
                      <title>
                        {`${pt.date} — Omzet: ${formatIdrCurrency(Math.round(pt.revenueIdr))}`}
                      </title>
                    </rect>
                    <rect
                      x={centerX + 1}
                      y={PAD_T + plotH - costH}
                      width={barW}
                      height={costH}
                      rx={2}
                      className="fin-trend-bar-cost"
                    >
                      <title>
                        {`${pt.date} — Konsumsi Akrual: ${formatIdrCurrency(Math.round(pt.accrualCostIdr))} (${pt.calls} calls)`}
                      </title>
                    </rect>
                    {idx % labelStep === 0 && (
                      <text
                        x={centerX}
                        y={CHART_H - 8}
                        textAnchor="middle"
                        className="fin-trend-axis-label"
                      >
                        {shortDate}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="fin-trend-summary cluv-tabular-nums">
            <span>
              Total Omzet ({points.length} hari):{' '}
              <strong>{formatIdrCurrency(Math.round(totalSeriesRev))}</strong>
            </span>
            <span>
              Total Konsumsi Akrual: <strong>{formatIdrCurrency(Math.round(totalSeriesCost))}</strong>
            </span>
            <span>
              Total Eksekusi AI: <strong>{totalSeriesCalls.toLocaleString('id-ID')} calls</strong>
            </span>
          </div>
        </>
      )}
    </section>
  )
}
