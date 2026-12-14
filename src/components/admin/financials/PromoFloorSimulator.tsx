import { useEffect, useId, useMemo, useState } from 'react'
import { AlertTriangle, Calculator, CheckCircle2 } from 'lucide-react'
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
          tone: 'warning' as const,
          title: 'Data Simulasi Tidak Mencukupi',
          text: 'Pastikan paket berbayar aktif di database memiliki harga > Rp 0.',
        }
      : netProfitPerUser < 0
        ? {
            tone: 'danger' as const,
            title: 'Rugi / Di Bawah Modal',
            text: `Dengan diskon ${discountPercent}%, harga promo lebih rendah dari rata-rata biaya AI per pelanggan lunas.`,
          }
        : marginPct < 30
          ? {
              tone: 'warning' as const,
              title: 'Margin Tipis',
              text: `Sisa margin ${marginPct}% perlu dipantau bila intensitas penggunaan AI meningkat.`,
            }
          : {
              tone: 'success' as const,
              title: 'Sehat',
              text: hasInvoiceSample
                ? `Dengan diskon ${discountPercent}%, laba kotor tersisa ${marginPct}% di atas rata-rata biaya server per invoice.`
                : `Harga promo ${formatIdrCurrency(discountedPriceIdr)} masih tercatat positif (belum ada sampel invoice lunas pada periode aktif).`,
            }

  return (
    <section className="fin-section-card" aria-label="Simulator batas diskon aman">
      <div className="fin-section-head">
        <div>
          <h2 className="fin-section-title">
            <Calculator size={18} className="cluv-text-teal" aria-hidden="true" />
            <span>Kalkulator Batas Diskon Aman (Floor Price)</span>
          </h2>
          <p className="fin-section-desc">
            Simulasi promo langsung terhadap harga Paket Akses aktif di database dan rata-rata COGS
            AI per transaksi lunas pada periode aktif.
          </p>
        </div>
      </div>

      {tiersLoading ? (
        <div className="admin-td-muted">Memuat daftar Paket Akses aktif dari database...</div>
      ) : !selectedTier ? (
        <div className="admin-td-muted">Belum ada Paket Akses berbayar aktif untuk disimulasikan.</div>
      ) : (
        <div className="fin-sim-grid">
          <div className="fin-sim-controls">
            <div className="cluv-field">
              <label htmlFor={tierSelectId} className="admin-field-label">
                Pilih Paket Akses Acuan (DB Live)
              </label>
              <select
                id={tierSelectId}
                className="cluv-select"
                value={selectedTier.slug}
                onChange={(e) => setSelectedSlug(e.target.value)}
              >
                {paidTiers.map((tier) => (
                  <option key={tier.slug} value={tier.slug}>
                    {formatTierDisplayName(tier.slug, tier.name)} —{' '}
                    {formatIdrCurrency(tier.price_idr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="fin-sim-range-head">
                <label htmlFor={rangeId}>Potongan Diskon Promo:</label>
                <strong className="cluv-tabular-nums">{discountPercent}%</strong>
              </div>
              <input
                id={rangeId}
                type="range"
                min={0}
                max={90}
                step={5}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number.parseInt(e.target.value, 10) || 0)}
                className="fin-sim-range"
              />
              <div className="fin-sim-ticks">
                <span>0% Normal</span>
                <span>50% Flash Sale</span>
                <span>90% Ekstrem</span>
              </div>
            </div>

            <div className="fin-quick-btns" role="group" aria-label="Preset persentase diskon">
              {QUICK_DISCOUNTS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`fin-quick-btn ${discountPercent === d ? 'is-active' : ''}`}
                  onClick={() => setDiscountPercent(d)}
                >
                  Diskon {d}%
                </button>
              ))}
            </div>
          </div>

          <div className="fin-sim-result">
            <span className="fin-sim-kicker">
              Simulasi {formatTierDisplayName(selectedTier.slug, selectedTier.name)} (Normal:{' '}
              {formatIdrCurrency(basePriceIdr)})
            </span>
            <div className="fin-sim-price-row">
              <span className="fin-sim-price cluv-tabular-nums">
                {formatIdrCurrency(discountedPriceIdr)}
              </span>
              <span className="admin-td-muted">/ 30 hari setelah diskon</span>
            </div>

            <div className="fin-sim-breakdown cluv-tabular-nums">
              <div className="fin-sim-row">
                <span>Rata-rata COGS AI per invoice lunas:</span>
                <strong>
                  {hasInvoiceSample
                    ? formatIdrCurrency(cogsPerPaidUserIdr)
                    : 'Rp 0 (belum ada sampel lunas)'}
                </strong>
              </div>
              <div className="fin-sim-row">
                <span>Estimasi Laba Kotor per Pembeli:</span>
                <strong>{formatIdrCurrency(netProfitPerUser)}</strong>
              </div>
              <div className="fin-sim-row">
                <span>Gross Profit Margin:</span>
                <strong>{marginPct === null ? 'N/A' : `${marginPct}%`}</strong>
              </div>
            </div>

            <div className={`fin-verdict is-${verdict.tone}`}>
              {verdict.tone === 'success' ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} aria-hidden="true" />
              )}
              <span>
                <strong>{verdict.title}:</strong> {verdict.text}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
