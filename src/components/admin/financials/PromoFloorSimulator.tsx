import { useEffect, useId, useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { Alert, Card, Field, Select } from '@/components/ui'
import { cn } from '@/lib/utils'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'

interface PromoFloorSimulatorProps {
  tiers: PricingTier[]
  tiersLoading: boolean
  totalCostIdr: number
  paidInvoicesCount: number
}

const QUICK_DISCOUNTS = [20, 30, 50, 70, 80] as const

export function PromoFloorSimulator({
  tiers,
  tiersLoading,
  totalCostIdr,
  paidInvoicesCount,
}: PromoFloorSimulatorProps) {
  const paidTiers = useMemo(() => tiers.filter((t) => t.price_idr > 0), [tiers])
  const [selectedSlug, setSelectedSlug] = useState('')
  const [discountPercent, setDiscountPercent] = useState(30)
  const tierSelectId = useId()
  const rangeId = useId()

  useEffect(() => {
    if (paidTiers.length === 0) return
    if (!paidTiers.some((t) => t.slug === selectedSlug)) {
      const preferred =
        paidTiers.find((t) => t.slug === 'pro' || t.slug === 'premium') || paidTiers[0]
      setSelectedSlug(preferred.slug)
    }
  }, [paidTiers, selectedSlug])

  const selectedTier = paidTiers.find((t) => t.slug === selectedSlug) || paidTiers[0] || null
  const basePriceIdr = selectedTier?.price_idr ?? 0
  const discountedPriceIdr = Math.round(basePriceIdr * (1 - discountPercent / 100))

  const hasInvoiceSample = paidInvoicesCount > 0
  const cogsPerPaidUserIdr = hasInvoiceSample ? Math.round(totalCostIdr / paidInvoicesCount) : 0
  const netProfitPerUser = discountedPriceIdr - cogsPerPaidUserIdr
  const marginPct =
    discountedPriceIdr > 0 ? Number(((netProfitPerUser / discountedPriceIdr) * 100).toFixed(1)) : null

  const verdict =
    !selectedTier || marginPct === null
      ? {
          variant: 'warning' as const,
          title: 'Data Simulasi Tidak Mencukupi',
          text: 'Pastikan paket berbayar aktif di database memiliki harga > Rp 0.',
        }
      : netProfitPerUser < 0
        ? {
            variant: 'danger' as const,
            title: 'Rugi / Di Bawah Modal',
            text: `Dengan diskon ${discountPercent}%, harga promo lebih rendah dari rata-rata biaya AI per pelanggan lunas.`,
          }
        : marginPct < 30
          ? {
              variant: 'warning' as const,
              title: 'Margin Tipis',
              text: `Sisa margin ${marginPct}% perlu dipantau bila intensitas penggunaan AI meningkat.`,
            }
          : {
              variant: 'success' as const,
              title: 'Sehat',
              text: hasInvoiceSample
                ? `Dengan diskon ${discountPercent}%, laba kotor tersisa ${marginPct}% di atas rata-rata biaya server per invoice.`
                : `Harga promo ${formatIdrCurrency(discountedPriceIdr)} masih tercatat positif (belum ada sampel invoice lunas pada periode aktif).`,
            }

  return (
    <Card size="none" className="overflow-hidden" aria-label="Simulator batas diskon aman">
      <div className="border-b border-border p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
          <Calculator className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden="true" />
          <span>Kalkulator Batas Diskon Aman (Floor Price)</span>
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Simulasi promo langsung terhadap harga Paket Akses aktif di database dan rata-rata COGS AI
          per transaksi lunas pada periode aktif.
        </p>
      </div>

      <div className="p-5">
        {tiersLoading ? (
          <p className="text-xs text-muted-foreground">
            Memuat daftar Paket Akses aktif dari database...
          </p>
        ) : !selectedTier ? (
          <p className="text-xs text-muted-foreground">
            Belum ada Paket Akses berbayar aktif untuk disimulasikan.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <Field id={tierSelectId} label="Pilih Paket Akses Acuan (DB Live)">
                <Select
                  id={tierSelectId}
                  value={selectedTier.slug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                >
                  {paidTiers.map((tier) => (
                    <option key={tier.slug} value={tier.slug}>
                      {formatTierDisplayName(tier.slug, tier.name)} —{' '}
                      {formatIdrCurrency(tier.price_idr)}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                  <label htmlFor={rangeId}>Potongan Diskon Promo:</label>
                  <strong className="text-sm text-primary tabular-nums">{discountPercent}%</strong>
                </div>
                <input
                  id={rangeId}
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number.parseInt(e.target.value, 10) || 0)}
                  className="h-2 w-full cursor-pointer accent-primary"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>0% Normal</span>
                  <span>50% Flash Sale</span>
                  <span>90% Ekstrem</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preset persentase diskon">
                {QUICK_DISCOUNTS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDiscountPercent(d)}
                    className={cn(
                      'inline-flex h-8 cursor-pointer items-center rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      discountPercent === d
                        ? 'border-brand-line bg-brand-soft text-brand-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    Diskon {d}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/40 p-4">
              <span className="text-xs font-semibold text-muted-foreground">
                Simulasi {formatTierDisplayName(selectedTier.slug, selectedTier.name)} (Normal:{' '}
                {formatIdrCurrency(basePriceIdr)})
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatIdrCurrency(discountedPriceIdr)}
                </span>
                <span className="text-xs text-muted-foreground">/ 30 hari setelah diskon</span>
              </div>

              <div className="space-y-1.5 border-t border-border/70 pt-3 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Rata-rata COGS AI per invoice lunas:
                  </span>
                  <strong className="font-semibold text-foreground">
                    {hasInvoiceSample
                      ? formatIdrCurrency(cogsPerPaidUserIdr)
                      : 'Rp 0 (belum ada sampel lunas)'}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Estimasi Laba Kotor per Pembeli:</span>
                  <strong className="font-semibold text-foreground">
                    {formatIdrCurrency(netProfitPerUser)}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Gross Profit Margin:</span>
                  <strong className="font-semibold text-foreground">
                    {marginPct === null ? 'N/A' : `${marginPct}%`}
                  </strong>
                </div>
              </div>

              <Alert variant={verdict.variant} compact className="mt-auto">
                <strong>{verdict.title}:</strong> {verdict.text}
              </Alert>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
