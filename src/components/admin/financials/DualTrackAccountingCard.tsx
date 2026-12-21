import { ArrowDownRight, ArrowUpRight, Scale } from 'lucide-react'
import { Alert, Badge, Card } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import {
  formatUsd,
  type MacroFinancialsResult,
  type ProviderRunwaySummary,
} from './financialCalculations'

interface DualTrackAccountingCardProps {
  financials: MacroFinancialsResult
  providerAnalytics: ProviderRunwaySummary
}

export function DualTrackAccountingCard({
  financials,
  providerAnalytics,
}: DualTrackAccountingCardProps) {
  const { deltaDeposits, deltaCost } = financials

  return (
    <Card size="none" className="overflow-hidden" aria-label="Dual-Track Accounting">
      <div className="flex flex-col gap-2 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
            <Scale className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden="true" />
            <span>Dual-Track Accounting: Kas Fisik Treasury vs Konsumsi Akrual COGS</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Setoran kas deposit ke provider dicatat sebagai aset prabayar (arus kas), bukan beban
            berjalan. Beban riil dihitung dari pemakaian API dengan valuasi Weighted Average Cost
            (WAC: {formatIdrCurrency(Math.round(financials.wacRate))}/USD).
          </p>
        </div>
        <Badge size="sm" variant="neutral" className="w-fit shrink-0">
          Saldo Kas vs Biaya Terpakai
        </Badge>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {/* Trek 1 */}
        <div className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Badge variant="gold" size="sm">
              TREK 1: KAS FISIK TREASURY
            </Badge>
            <span className="text-[11px] font-medium text-muted-foreground">Cash Outflow</span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {formatIdrCurrency(Math.round(financials.depositPaidIdr))}
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">
            +{formatUsd(financials.depositCreditedUsd)} kredit masuk
            {financials.depositCreditedTokens > 0 &&
              ` · +${financials.depositCreditedTokens.toLocaleString('id-ID')} token`}
          </div>
          <div className="space-y-1.5 border-t border-border/70 pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Perubahan Periode:</span>
              <strong className="inline-flex items-center gap-0.5 font-semibold text-foreground tabular-nums">
                {deltaDeposits ? (
                  <>
                    {deltaDeposits.direction === 'up' ? (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    ) : deltaDeposits.direction === 'down' ? (
                      <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {deltaDeposits.text}
                  </>
                ) : (
                  '-'
                )}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Jumlah Setoran:</span>
              <strong className="font-semibold text-foreground tabular-nums">
                {financials.depositsCount.toLocaleString('id-ID')} deposit
              </strong>
            </div>
          </div>
          <Alert variant="warning" compact className="mt-auto">
            Arus kas keluar dicatat sebagai deposit prabayar, tidak langsung mengurangi laba kotor.
          </Alert>
        </div>

        {/* Trek 2 */}
        <div className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Badge variant="teal" size="sm">
              TREK 2: KONSUMSI AKRUAL (COGS)
            </Badge>
            <span className="text-[11px] font-medium text-muted-foreground">Beban Pokok Riil</span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalCostIdr))}
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">
            {formatUsd(financials.totalCostUsd, 4)} ({financials.totalTokens.toLocaleString('id-ID')}{' '}
            tokens)
          </div>
          <div className="space-y-1.5 border-t border-border/70 pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Perubahan Periode:</span>
              <strong className="inline-flex items-center gap-0.5 font-semibold text-foreground tabular-nums">
                {deltaCost ? (
                  <>
                    {deltaCost.direction === 'up' ? (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    ) : deltaCost.direction === 'down' ? (
                      <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {deltaCost.text}
                  </>
                ) : (
                  '-'
                )}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Kurs Valuasi WAC:</span>
              <strong className="font-semibold text-foreground tabular-nums">
                {formatIdrCurrency(Math.round(financials.wacRate))} / USD
              </strong>
            </div>
          </div>
          <Alert variant="success" compact className="mt-auto">
            Beban riil pembentuk Laba Kotor: {formatIdrCurrency(Math.round(financials.grossProfitIdr))}
            {financials.grossMarginPercent !== null
              ? ` (${financials.grossMarginPercent}% margin)`
              : ''}
            .
          </Alert>
        </div>

        {/* Trek 3 */}
        <div className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Badge variant="info" size="sm">
              TREK 3: CADANGAN ROLLOVER
            </Badge>
            <span className="text-[11px] font-medium text-muted-foreground">Prepaid Runway</span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {providerAnalytics.usdProviderCount > 0
              ? formatUsd(providerAnalytics.totalRemainingUsd)
              : `${providerAnalytics.totalRemainingTokens.toLocaleString('id-ID')} Token`}
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">
            {providerAnalytics.usdProviderCount > 0
              ? `~${formatIdrCurrency(Math.round(providerAnalytics.totalRemainingIdr))} saldo USD prabayar`
              : 'Saldo paket token prabayar aktif'}
            {providerAnalytics.usdProviderCount > 0 && providerAnalytics.tokenProviderCount > 0 && (
              <span>
                {' '}
                · +{providerAnalytics.totalRemainingTokens.toLocaleString('id-ID')} token pack
              </span>
            )}
          </div>
          <div className="space-y-1.5 border-t border-border/70 pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Burn Rate Harian:</span>
              <strong className="font-semibold text-foreground tabular-nums">
                {formatUsd(financials.dailyBurnUsd, 3)} / hari
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Rata-Rata Token:</span>
              <strong className="font-semibold text-foreground tabular-nums">
                ~{financials.dailyTokens.toLocaleString('id-ID')} / hari
              </strong>
            </div>
          </div>
          <Alert variant="info" compact className="mt-auto">
            Saldo prabayar USD dan paket token dipisah agar valuasi IDR tetap presisi.
          </Alert>
        </div>
      </div>
    </Card>
  )
}
