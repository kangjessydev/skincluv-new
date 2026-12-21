import { CheckCircle2, Cpu } from 'lucide-react'
import { Badge, Card, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { computeFeatureProfitability } from './financialCalculations'
import type { FeatureBreakdownItem } from './types'

interface FeatureEconomicsTableProps {
  features: FeatureBreakdownItem[]
  wacRate: number
  periodLabel: string
}

function getToneVariant(tone: string): BadgeVariant {
  if (tone === 'healthy' || tone === 'profit') return 'teal'
  if (tone === 'warning' || tone === 'thin') return 'gold'
  if (tone === 'danger' || tone === 'loss') return 'rose'
  return 'neutral'
}

export function FeatureEconomicsTable({
  features,
  wacRate,
  periodLabel,
}: FeatureEconomicsTableProps) {
  const columns: readonly DataTableColumn<FeatureBreakdownItem>[] = [
    {
      key: 'name',
      header: 'Nama Fitur',
      render: (f) => <strong className="font-semibold text-foreground">{f.name}</strong>,
    },
    {
      key: 'slug',
      header: 'Slug',
      render: (f) => (
        <span className="font-mono text-xs text-muted-foreground">{f.slug}</span>
      ),
    },
    {
      key: 'calls',
      header: 'Total Call',
      numeric: true,
      render: (f) => (
        <>
          <strong className="font-semibold">{f.calls.toLocaleString('id-ID')}</strong> kali
        </>
      ),
    },
    {
      key: 'tokens',
      header: 'Rata-Rata & Rentang Token',
      numeric: true,
      render: (f) => {
        const metrics = computeFeatureProfitability(f, wacRate)
        return (
          <div>
            <div>
              <strong className="font-semibold">
                {metrics.avgTokens.toLocaleString('id-ID')}
              </strong>{' '}
              tokens
            </div>
            {f.calls > 0 && (
              <div className="text-[11px] text-muted-foreground">
                Rentang: {f.min_tokens.toLocaleString('id-ID')}–
                {f.max_tokens.toLocaleString('id-ID')} (In: ~
                {metrics.avgInput.toLocaleString('id-ID')} / Out: ~
                {metrics.avgOutput.toLocaleString('id-ID')})
              </div>
            )}
          </div>
        )
      },
    },
    {
      key: 'avg_cost',
      header: 'Biaya Riil / Call',
      numeric: true,
      className: 'whitespace-nowrap',
      render: (f) => {
        const metrics = computeFeatureProfitability(f, wacRate)
        return <strong className="font-bold">Rp {metrics.avgCostIdr}</strong>
      },
    },
    {
      key: 'credit_cost',
      header: 'Tarif AI Credits',
      numeric: true,
      className: 'whitespace-nowrap',
      render: (f) => (
        <Badge size="sm" variant="gold" className="tabular-nums">
          {f.credit_cost} AI Credits
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status Unit',
      render: (f) => {
        const metrics = computeFeatureProfitability(f, wacRate)
        return (
          <Badge
            size="sm"
            variant={getToneVariant(metrics.statusTone)}
            className="tabular-nums"
            icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
          >
            {metrics.statusLabel}
          </Badge>
        )
      },
    },
  ]

  return (
    <Card size="none" className="overflow-hidden" aria-label="Ekonomi fitur AI">
      <div className="border-b border-border p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
          <Cpu className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden="true" />
          <span>Ekonomi Fitur AI (Cost per Feature) &bull; {periodLabel}</span>
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Modal token riil per eksekusi fitur pada periode aktif (valuasi kurs WAC:{' '}
          {formatIdrCurrency(Math.round(wacRate))}/USD).
        </p>
      </div>

      <div className="p-4">
        <DataTable
          caption="Ekonomi fitur AI"
          columns={columns}
          data={features}
          rowKey={(f) => f.feature_id || f.slug}
          emptyState="Belum ada data eksekusi AI yang tercatat pada periode ini."
          mobileCardRender={(f) => {
            const metrics = computeFeatureProfitability(f, wacRate)
            return (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-foreground">{f.name}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{f.slug}</div>
                  </div>
                  <Badge size="sm" variant={getToneVariant(metrics.statusTone)}>
                    {metrics.statusLabel}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-2.5 text-xs tabular-nums">
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Total Call</span>
                    <strong className="font-semibold text-foreground">
                      {f.calls.toLocaleString('id-ID')}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Biaya / Call</span>
                    <strong className="font-semibold text-foreground">
                      Rp {metrics.avgCostIdr}
                    </strong>
                  </div>
                </div>
              </div>
            )
          }}
        />
      </div>
    </Card>
  )
}
