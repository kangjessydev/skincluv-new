import { ArrowDownRight, ArrowUpRight, Cpu, DollarSign, Percent, Sparkles } from 'lucide-react'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { formatUsd, type MacroFinancialsResult } from './financialCalculations'
import type { DeltaResult } from './types'

interface FinancialKpiGridProps {
  financials: MacroFinancialsResult
}

function DeltaPill({
  delta,
  suffix = 'MoM',
  invertMeaning = false,
}: {
  delta: DeltaResult | null
  suffix?: string
  invertMeaning?: boolean
}) {
  if (!delta) return null

  let tone = 'is-neutral'
  if (delta.direction === 'up') tone = invertMeaning ? 'is-warning' : 'is-positive'
  else if (delta.direction === 'down') tone = invertMeaning ? 'is-positive' : 'is-negative'

  return (
    <span className={`fin-delta-pill cluv-tabular-nums ${tone}`}>
      {delta.direction === 'up' ? (
        <ArrowUpRight size={12} aria-hidden="true" />
      ) : delta.direction === 'down' ? (
        <ArrowDownRight size={12} aria-hidden="true" />
      ) : null}
      {delta.text} {suffix}
    </span>
  )
}

export function FinancialKpiGrid({ financials }: FinancialKpiGridProps) {
  return (
    <section className="fin-kpi-grid" aria-label="Ringkasan KPI finansial">
      <div className="fin-kpi-card">
        <div className="fin-kpi-icon is-revenue" aria-hidden="true">
          <DollarSign size={20} />
        </div>
        <div className="fin-kpi-body">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Total Omzet Penjualan</span>
            <DeltaPill delta={financials.deltaRevenue} />
          </div>
          <span className="fin-kpi-value cluv-tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalRevenueIdr))}
          </span>
          <span className="fin-kpi-sub cluv-tabular-nums">
            Dari {financials.paidInvoicesCount.toLocaleString('id-ID')} tagihan lunas
            {financials.prevRevenueIdr !== null && (
              <span className="fin-kpi-prev">
                {' '}
                (vs {formatIdrCurrency(Math.round(financials.prevRevenueIdr))} periode lalu)
              </span>
            )}
          </span>
        </div>
      </div>

      <div className="fin-kpi-card">
        <div className="fin-kpi-icon is-cost" aria-hidden="true">
          <Cpu size={20} />
        </div>
        <div className="fin-kpi-body">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Biaya Konsumsi Akrual (COGS)</span>
            <DeltaPill delta={financials.deltaCost} invertMeaning />
          </div>
          <span className="fin-kpi-value cluv-tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalCostIdr))}
          </span>
          <span className="fin-kpi-sub cluv-tabular-nums">
            {formatUsd(financials.totalCostUsd, 4)} ({financials.totalTokens.toLocaleString('id-ID')}{' '}
            tokens)
            {financials.prevCostUsd !== null && (
              <span className="fin-kpi-prev">
                {' '}
                (vs {formatUsd(financials.prevCostUsd, 4)} periode lalu)
              </span>
            )}
          </span>
        </div>
      </div>

      <div className="fin-kpi-card">
        <div className="fin-kpi-icon is-profit" aria-hidden="true">
          <Sparkles size={20} />
        </div>
        <div className="fin-kpi-body">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Laba Kotor AI (Gross Profit)</span>
            <DeltaPill delta={financials.deltaProfit} />
          </div>
          <span className="fin-kpi-value cluv-tabular-nums">
            {formatIdrCurrency(Math.round(financials.grossProfitIdr))}
          </span>
          <span className="fin-kpi-sub cluv-tabular-nums">
            {financials.grossMarginPercent === null
              ? 'Margin Bersih: N/A (Belum ada omzet)'
              : `Margin Bersih: ${financials.grossMarginPercent}%`}
            {financials.prevGrossProfitIdr !== null && (
              <span className="fin-kpi-prev">
                {' '}
                (vs {formatIdrCurrency(Math.round(financials.prevGrossProfitIdr))})
              </span>
            )}
          </span>
        </div>
      </div>

      <div className="fin-kpi-card">
        <div className="fin-kpi-icon is-unit" aria-hidden="true">
          <Percent size={20} />
        </div>
        <div className="fin-kpi-body">
          <div className="fin-kpi-top">
            <span className="fin-kpi-label">Rata-Rata Biaya per Call</span>
            <DeltaPill delta={financials.deltaCalls} suffix="Call" invertMeaning />
          </div>
          <span className="fin-kpi-value cluv-tabular-nums">Rp {financials.avgCostPerCallIdr}</span>
          <span className="fin-kpi-sub cluv-tabular-nums">
            ~{financials.avgTokenPerCall.toLocaleString('id-ID')} tokens per eksekusi (
            {financials.totalCalls.toLocaleString('id-ID')} total call)
          </span>
        </div>
      </div>
    </section>
  )
}
