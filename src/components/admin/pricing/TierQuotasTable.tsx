import { SlidersHorizontal } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { InlineCommitInput } from './InlineCommitInput'
import {
  MAX_SAFE_REWRITE_LIMIT,
  MAX_WIDGET_SKU_LIMIT,
  MIN_SAFE_REWRITE_LIMIT,
  extractTierQuotas,
  type AdminTier,
  type TierQuotaUpdate,
} from './types'

interface TierQuotasTableProps {
  tiers: AdminTier[]
  onCommitQuotas: (tier: AdminTier, updates: TierQuotaUpdate) => Promise<boolean>
}

export function TierQuotasTable({ tiers, onCommitQuotas }: TierQuotasTableProps) {
  return (
    <Card size="none" className="overflow-hidden" aria-label="Kuota Runtime Paket Sintesis">
      <div className="flex items-start gap-3 border-b border-border p-5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-purple"
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Kuota Runtime Sintesis per Paket
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Nilai <strong className="text-foreground">Tulis Ulang AI / Bulan</strong> dibaca
            langsung oleh Edge Function <code>safeRewrite.ts</code> (batas{' '}
            {MIN_SAFE_REWRITE_LIMIT}–{MAX_SAFE_REWRITE_LIMIT}). Nilai{' '}
            <strong className="text-foreground">Batas SKU Widget</strong> mengatur kapasitas katalog
            Hosted Widget (0 = nonaktif, maks {MAX_WIDGET_SKU_LIMIT} SKU).
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted/55">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Paket
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Tulis Ulang AI / Bulan
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Batas SKU Widget Brand
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Hosted Widget
              </th>
            </tr>
          </thead>
          <tbody>
            {tiers.length === 0 ? (
              <tr className="border-t border-border">
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-muted-foreground">
                  Belum ada paket Sintesis ditemukan.
                </td>
              </tr>
            ) : (
              tiers.map((tier) => {
                const quotas = extractTierQuotas(tier)
                return (
                  <tr key={tier.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">{tier.name}</div>
                      <code className="text-[11px] text-muted-foreground">{tier.slug}</code>
                    </td>

                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2">
                        <InlineCommitInput
                          type="number"
                          min={MIN_SAFE_REWRITE_LIMIT}
                          max={MAX_SAFE_REWRITE_LIMIT}
                          value={quotas.safeRewriteMonthlyLimit}
                          ariaLabel={`Kuota tulis ulang AI bulanan ${tier.name}`}
                          className="w-24 font-bold tabular-nums"
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitQuotas(tier, { safe_rewrite_monthly_limit: val })
                          }}
                        />
                        <span className="text-xs text-muted-foreground">x / bulan</span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2">
                        <InlineCommitInput
                          type="number"
                          min={0}
                          max={MAX_WIDGET_SKU_LIMIT}
                          value={quotas.maxWidgetSkus}
                          ariaLabel={`Batas SKU widget brand ${tier.name}`}
                          className="w-24 font-bold tabular-nums"
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitQuotas(tier, { max_widget_skus: val })
                          }}
                        />
                        <span className="text-xs text-muted-foreground">SKU</span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <Badge
                        size="sm"
                        variant={quotas.hostedWidgetEnabled ? 'teal' : 'neutral'}
                      >
                        {quotas.hostedWidgetEnabled ? 'Termasuk Widget' : 'Tanpa Widget'}
                      </Badge>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
