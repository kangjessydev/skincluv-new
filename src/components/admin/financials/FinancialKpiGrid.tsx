import { ArrowDownRight, ArrowUpRight, Cpu, DollarSign, Percent, Sparkles } from 'lucide-react'
import { Badge, Card, type BadgeVariant } from '@/components/ui'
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

  let variant: BadgeVariant = 'neutral'
  if (delta.direction === 'up') variant = invertMeaning ? 'gold' : 'teal'
  else if (delta.direction === 'down') variant = invertMeaning ? 'teal' : 'rose'

  return (
    <Badge
      size="sm"
      variant={variant}
      className="tabular-nums"
      icon={
        delta.direction === 'up' ? (
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        ) : delta.direction === 'down' ? (
          <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
        ) : undefined
      }
    >
      {delta.text} {suffix}
    </Badge>
  )
}

export function FinancialKpiGrid({ financials }: FinancialKpiGridProps) {
  return (
    <section
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Ringkasan KPI finansial"
    >
      <Card size="sm" className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
        >
          <DollarSign className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Total Omzet Penjualan
            </span>
            <DeltaPill delta={financials.deltaRevenue} />
          </div>
          <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalRevenueIdr))}
          </span>
          <span className="block text-[11px] leading-relaxed text-muted-foreground tabular-nums">
            Dari {financials.paidInvoicesCount.toLocaleString('id-ID')} tagihan lunas
            {financials.prevRevenueIdr !== null && (
              <span>
                {' '}
                (vs {formatIdrCurrency(Math.round(financials.prevRevenueIdr))} periode lalu)
              </span>
            )}
          </span>
        </div>
      </Card>

      <Card size="sm" className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
        >
          <Cpu className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Biaya Konsumsi Akrual (COGS)
            </span>
            <DeltaPill delta={financials.deltaCost} invertMeaning />
          </div>
          <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalCostIdr))}
          </span>
          <span className="block text-[11px] leading-relaxed text-muted-foreground tabular-nums">
            {formatUsd(financials.totalCostUsd, 4)} ({financials.totalTokens.toLocaleString('id-ID')}{' '}
            tokens)
            {financials.prevCostUsd !== null && (
              <span> (vs {formatUsd(financials.prevCostUsd, 4)} periode lalu)</span>
            )}
          </span>
        </div>
      </Card>

      <Card size="sm" className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-success/25 bg-success-soft text-brand-foreground"
        >
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Laba Kotor AI (Gross Profit)
            </span>
            <DeltaPill delta={financials.deltaProfit} />
          </div>
          <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums">
            {formatIdrCurrency(Math.round(financials.grossProfitIdr))}
          </span>
          <span className="block text-[11px] leading-relaxed text-muted-foreground tabular-nums">
            {financials.grossMarginPercent === null
              ? 'Margin Bersih: N/A (Belum ada omzet)'
              : `Margin Bersih: ${financials.grossMarginPercent}%`}
            {financials.prevGrossProfitIdr !== null && (
              <span> (vs {formatIdrCurrency(Math.round(financials.prevGrossProfitIdr))})</span>
            )}
          </span>
        </div>
      </Card>

      <Card size="sm" className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-purple"
        >
          <Percent className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Rata-Rata Biaya per Call
            </span>
            <DeltaPill delta={financials.deltaCalls} suffix="Call" invertMeaning />
          </div>
          <span className="block text-xl font-bold tracking-tight text-foreground tabular-nums">
            Rp {financials.avgCostPerCallIdr}
          </span>
          <span className="block text-[11px] leading-relaxed text-muted-foreground tabular-nums">
            ~{financials.avgTokenPerCall.toLocaleString('id-ID')} tokens per eksekusi (
            {financials.totalCalls.toLocaleString('id-ID')} total call)
          </span>
        </div>
      </Card>
    </section>
  )
}
