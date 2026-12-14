import { ArrowDownRight, ArrowUpRight, Scale } from 'lucide-react'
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
    <section className="fin-section-card" aria-label="Dual-Track Accounting">
      <div className="fin-section-head">
        <div>
          <h2 className="fin-section-title">
            <Scale size={18} className="cluv-text-teal" aria-hidden="true" />
            <span>Dual-Track Accounting: Kas Fisik Treasury vs Konsumsi Akrual COGS</span>
          </h2>
          <p className="fin-section-desc">
            Setoran kas deposit ke provider dicatat sebagai aset prabayar (arus kas), bukan beban
            berjalan. Beban riil dihitung dari pemakaian API dengan valuasi Weighted Average Cost
            (WAC: {formatIdrCurrency(Math.round(financials.wacRate))}/USD).
          </p>
        </div>
        <span className="cluv-badge is-sm is-neutral">Sesuai RFC 015 &amp; Invarian 17</span>
      </div>

      <div className="fin-track-grid">
        {/* Trek 1: Kas Fisik Treasury */}
        <div className="fin-track-col">
          <div className="fin-track-top">
            <span className="fin-track-tag is-treasury">TREK 1: KAS FISIK TREASURY</span>
            <span className="fin-track-subtag">Cash Outflow</span>
          </div>
          <div className="fin-track-val cluv-tabular-nums">
            {formatIdrCurrency(Math.round(financials.depositPaidIdr))}
          </div>
          <div className="fin-track-sub cluv-tabular-nums">
            +{formatUsd(financials.depositCreditedUsd)} kredit masuk
            {financials.depositCreditedTokens > 0 &&
              ` · +${financials.depositCreditedTokens.toLocaleString('id-ID')} token`}
          </div>
          <div className="fin-track-meta">
            <div className="fin-track-row">
              <span>Perubahan Periode:</span>
              <strong className="cluv-tabular-nums">
                {deltaDeposits ? (
                  <>
                    {deltaDeposits.direction === 'up' ? (
                      <ArrowUpRight size={12} aria-hidden="true" />
                    ) : deltaDeposits.direction === 'down' ? (
                      <ArrowDownRight size={12} aria-hidden="true" />
                    ) : null}
                    {deltaDeposits.text}
                  </>
                ) : (
                  '-'
                )}
              </strong>
            </div>
            <div className="fin-track-row">
              <span>Jumlah Setoran:</span>
              <strong className="cluv-tabular-nums">
                {financials.depositsCount.toLocaleString('id-ID')} deposit
              </strong>
            </div>
          </div>
          <div className="fin-track-note is-warning">
            Arus kas keluar dicatat sebagai deposit prabayar, tidak langsung mengurangi laba kotor.
          </div>
        </div>

        {/* Trek 2: Konsumsi Akrual COGS */}
        <div className="fin-track-col">
          <div className="fin-track-top">
            <span className="fin-track-tag is-accrual">TREK 2: KONSUMSI AKRUAL (COGS)</span>
            <span className="fin-track-subtag">Beban Pokok Riil</span>
          </div>
          <div className="fin-track-val cluv-tabular-nums">
            {formatIdrCurrency(Math.round(financials.totalCostIdr))}
          </div>
          <div className="fin-track-sub cluv-tabular-nums">
            {formatUsd(financials.totalCostUsd, 4)} ({financials.totalTokens.toLocaleString('id-ID')}{' '}
            tokens)
          </div>
          <div className="fin-track-meta">
            <div className="fin-track-row">
              <span>Perubahan Periode:</span>
              <strong className="cluv-tabular-nums">
                {deltaCost ? (
                  <>
                    {deltaCost.direction === 'up' ? (
                      <ArrowUpRight size={12} aria-hidden="true" />
                    ) : deltaCost.direction === 'down' ? (
                      <ArrowDownRight size={12} aria-hidden="true" />
                    ) : null}
                    {deltaCost.text}
                  </>
                ) : (
                  '-'
                )}
              </strong>
            </div>
            <div className="fin-track-row">
              <span>Kurs Valuasi WAC:</span>
              <strong className="cluv-tabular-nums">
                {formatIdrCurrency(Math.round(financials.wacRate))} / USD
              </strong>
            </div>
          </div>
          <div className="fin-track-note is-success">
            Beban riil pembentuk Laba Kotor: {formatIdrCurrency(Math.round(financials.grossProfitIdr))}
            {financials.grossMarginPercent !== null ? ` (${financials.grossMarginPercent}% margin)` : ''}.
          </div>
        </div>

        {/* Trek 3: Cadangan Saldo Rollover */}
        <div className="fin-track-col">
          <div className="fin-track-top">
            <span className="fin-track-tag is-rollover">TREK 3: CADANGAN ROLLOVER</span>
            <span className="fin-track-subtag">Prepaid Runway</span>
          </div>
          <div className="fin-track-val cluv-tabular-nums">
            {providerAnalytics.usdProviderCount > 0
              ? formatUsd(providerAnalytics.totalRemainingUsd)
              : `${providerAnalytics.totalRemainingTokens.toLocaleString('id-ID')} Token`}
          </div>
          <div className="fin-track-sub cluv-tabular-nums">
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
          <div className="fin-track-meta">
            <div className="fin-track-row">
              <span>Burn Rate Harian:</span>
              <strong className="cluv-tabular-nums">{formatUsd(financials.dailyBurnUsd, 3)} / hari</strong>
            </div>
            <div className="fin-track-row">
              <span>Rata-Rata Token:</span>
              <strong className="cluv-tabular-nums">
                ~{financials.dailyTokens.toLocaleString('id-ID')} / hari
              </strong>
            </div>
          </div>
          <div className="fin-track-note is-info">
            Saldo prabayar USD dan paket token dipisah agar valuasi IDR tetap presisi.
          </div>
        </div>
      </div>
    </section>
  )
}
