import { Building, Clock, Plus, Wallet } from 'lucide-react'
import { Alert } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { formatUsd, type ProviderRunwaySummary } from './financialCalculations'
import { BILLING_TYPE_LABEL_MAP, type ProviderRunwayCardModel } from './types'

interface ProviderRunwaySectionProps {
  analytics: ProviderRunwaySummary
  totalDepositsCount: number
  wacRate: number
  onOpenVendorModal: () => void
  onOpenCreateDeposit: () => void
}

function getRunwayBadgeClass(status: ProviderRunwayCardModel['runwayStatus']): string {
  if (status === 'critical' || status === 'exhausted') return 'is-critical'
  if (status === 'warning') return 'is-warning'
  if (status === 'healthy') return 'is-healthy'
  return 'is-idle'
}

export function ProviderRunwaySection({
  analytics,
  totalDepositsCount,
  wacRate,
  onOpenVendorModal,
  onOpenCreateDeposit,
}: ProviderRunwaySectionProps) {
  return (
    <section className="fin-section-card" aria-label="Rekonsiliasi saldo dan runway multi-provider">
      <div className="fin-section-head">
        <div>
          <h2 className="fin-section-title">
            <Wallet size={18} className="cluv-text-teal" aria-hidden="true" />
            <span>Rekonsiliasi Saldo &amp; Runway Multi-Provider AI</span>
          </h2>
          <p className="fin-section-desc">
            Memisahkan saldo kredit USD dari paket token dan tagihan postpaid agar estimasi runway 7
            hari serta valuasi rupiah bebas distorsi konversi.
          </p>
        </div>

        <div className="fin-header-actions">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={onOpenVendorModal}
            title="Daftarkan vendor operasional atau LLM baru"
          >
            <Building size={14} aria-hidden="true" />
            <span>Daftarkan Vendor</span>
          </button>
          <button type="button" className="cluv-btn is-primary is-sm" onClick={onOpenCreateDeposit}>
            <Plus size={14} aria-hidden="true" />
            <span>Catat Deposit Provider</span>
          </button>
        </div>
      </div>

      {/* Macro Strip */}
      <div className="fin-macro-grid">
        <div className="fin-macro-item">
          <span className="fin-macro-label">Total Modal Disetor (IDR)</span>
          <span className="fin-macro-val cluv-tabular-nums">
            {formatIdrCurrency(Math.round(analytics.totalDepositPaidIdr))}
          </span>
          <span className="fin-macro-sub cluv-tabular-nums">
            Dari {totalDepositsCount.toLocaleString('id-ID')} catatan deposit tersimpan
          </span>
        </div>

        <div className="fin-macro-item">
          <span className="fin-macro-label">Total Kredit Masuk (USD)</span>
          <span className="fin-macro-val cluv-tabular-nums">
            {formatUsd(analytics.totalCreditedUsd)}
          </span>
          <span className="fin-macro-sub cluv-tabular-nums">
            {analytics.totalCreditedTokens > 0
              ? `+${analytics.totalCreditedTokens.toLocaleString('id-ID')} kuota token pack`
              : 'Akumulasi saldo konsol prepaid USD'}
          </span>
        </div>

        <div className="fin-macro-item">
          <span className="fin-macro-label">Total Pemakaian Riil (USD)</span>
          <span className="fin-macro-val cluv-tabular-nums">
            {formatUsd(analytics.totalUsedUsd, 4)}
          </span>
          <span className="fin-macro-sub cluv-tabular-nums">
            ~{formatIdrCurrency(Math.round(analytics.totalUsedUsd * wacRate))} (kurs WAC)
          </span>
        </div>

        <div className="fin-macro-item">
          <span className="fin-macro-label">Sisa Saldo USD Prabayar</span>
          <span className="fin-macro-val cluv-tabular-nums">
            {formatUsd(analytics.totalRemainingUsd)}
          </span>
          <span className="fin-macro-sub cluv-tabular-nums">
            ~{formatIdrCurrency(Math.round(analytics.totalRemainingIdr))}
            {analytics.tokenProviderCount > 0
              ? ` · ${analytics.totalRemainingTokens.toLocaleString('id-ID')} token pack`
              : ' (hanya provider prepaid USD)'}
          </span>
        </div>
      </div>

      {analytics.hasCriticalAlert && (
        <div className="cluv-mb-4">
          <Alert variant="warning" compact title="Perhatian Runway Kritis">
            Terdapat provider prabayar dengan saldo minus, habis, atau tersisa kurang dari 7 hari.
            Segera jadwalkan top-up kas sebelum layanan API terhenti.
          </Alert>
        </div>
      )}

      {/* Provider Cards */}
      <div className="fin-provider-grid">
        {analytics.cards.map((card) => {
          const { item } = card
          const isUsd = item.billing_type === 'prepaid_usd'
          const isToken = item.billing_type === 'prepaid_tokens'
          const progressTone =
            card.runwayStatus === 'critical' || card.runwayStatus === 'exhausted'
              ? 'critical'
              : card.runwayStatus === 'warning'
                ? 'warning'
                : 'healthy'
          const remUsd = item.remaining_usd ?? item.total_credited_usd - item.total_cost_usd
          const remTokens = item.remaining_tokens ?? item.total_credited_tokens - item.total_tokens_used

          return (
            <article
              key={item.provider_id}
              className={`fin-provider-card ${
                progressTone === 'critical' && (item.total_cost_usd > 0 || item.total_tokens_used > 0)
                  ? 'is-critical'
                  : ''
              }`}
            >
              <div className="fin-provider-head">
                <div>
                  <h3 className="fin-provider-name">{item.provider_name}</h3>
                  <div className="fin-provider-tags">
                    <span className="fin-provider-id">{item.provider_id}</span>
                    <span className="fin-provider-cat">{item.category.toUpperCase()}</span>
                  </div>
                </div>
                <span className={`fin-billing-badge is-${item.billing_type}`}>
                  {BILLING_TYPE_LABEL_MAP[item.billing_type]}
                </span>
              </div>

              <div className="fin-balance-row">
                <div>
                  <span className="fin-balance-cap">
                    {isToken
                      ? 'Sisa Kuota Token'
                      : isUsd
                        ? 'Sisa Saldo USD'
                        : 'Konsumsi Tercatat'}
                  </span>
                  <div
                    className={`fin-balance-amt cluv-tabular-nums ${
                      (isUsd && remUsd < 0) || (isToken && remTokens < 0) ? 'is-negative' : ''
                    }`}
                  >
                    {isToken
                      ? `${remTokens.toLocaleString('id-ID')} token`
                      : isUsd
                        ? formatUsd(remUsd)
                        : formatUsd(item.total_cost_usd, 4)}
                  </div>
                  <span className="fin-balance-sub cluv-tabular-nums">
                    {isUsd && card.remainingIdr !== null
                      ? `~${formatIdrCurrency(Math.round(card.remainingIdr))} (kurs ${formatIdrCurrency(Math.round(card.effectiveRate))})`
                      : isToken
                        ? `Modal disetor: ${formatIdrCurrency(Math.round(item.total_paid_idr))}`
                        : 'Non-prepaid USD (tidak dihitung ke cadangan USD)'}
                  </span>
                </div>

                <span className={`fin-runway-badge ${getRunwayBadgeClass(card.runwayStatus)}`}>
                  <Clock size={12} aria-hidden="true" />
                  {card.runwayLabel}
                </span>
              </div>

              {(isUsd || isToken) && (
                <div className="fin-progress-wrap">
                  <div className="fin-progress-labels cluv-tabular-nums">
                    <span>
                      {isToken
                        ? `Deposit: ${item.total_credited_tokens.toLocaleString('id-ID')} token`
                        : `Deposit: ${formatUsd(item.total_credited_usd)} (${formatIdrCurrency(Math.round(item.total_paid_idr))})`}
                    </span>
                    <span>
                      {isToken
                        ? `Terpakai: ${item.total_tokens_used.toLocaleString('id-ID')}`
                        : `Terpakai: ${formatUsd(item.total_cost_usd, 4)}`}
                    </span>
                  </div>
                  <progress
                    className={`fin-progress is-${progressTone}`}
                    value={card.percentUsed}
                    max={100}
                    aria-label={`Pemakaian kuota ${item.provider_name}: ${card.percentUsed}%`}
                  />
                </div>
              )}

              <div className="fin-metrics-grid">
                <div className="fin-metric-cell">
                  <span className="fin-metric-lbl">Burn Rate 7 Hari</span>
                  <span className="fin-metric-val cluv-tabular-nums">
                    {isToken
                      ? `${Math.round(card.dailyBurnTokens).toLocaleString('id-ID')} tok/hr`
                      : `${formatUsd(card.dailyBurnUsd, 4)} / hari`}
                  </span>
                </div>
                <div className="fin-metric-cell">
                  <span className="fin-metric-lbl">Total Call AI</span>
                  <span className="fin-metric-val cluv-tabular-nums">
                    {item.calls_total.toLocaleString('id-ID')} calls
                  </span>
                </div>
                <div className="fin-metric-cell">
                  <span className="fin-metric-lbl">Konsumsi 30 Hari</span>
                  <span className="fin-metric-val cluv-tabular-nums">
                    {isToken
                      ? `${item.burn_30d_tokens.toLocaleString('id-ID')} tok`
                      : formatUsd(item.burn_30d_usd, 3)}
                  </span>
                </div>
                <div className="fin-metric-cell">
                  <span className="fin-metric-lbl">Kurs Efektif</span>
                  <span className="fin-metric-val cluv-tabular-nums">
                    {isUsd
                      ? `${formatIdrCurrency(Math.round(card.effectiveRate))}/$`
                      : 'N/A (Non-USD)'}
                  </span>
                </div>
              </div>

              {(item.total_credited_tokens > 0 || item.total_tokens_used > 0) && (
                <div className="fin-token-strip cluv-tabular-nums">
                  <span>
                    Token Terpakai: <strong>{item.total_tokens_used.toLocaleString('id-ID')}</strong>
                  </span>
                  {item.total_credited_tokens > 0 && (
                    <span>/ Deposit: {item.total_credited_tokens.toLocaleString('id-ID')} token</span>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
