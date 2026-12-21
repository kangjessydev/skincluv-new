import { Building, Clock, Plus, Wallet } from 'lucide-react'
import { Alert, Badge, Button, Card, type BadgeVariant } from '@/components/ui'
import { cn } from '@/lib/utils'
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

function getRunwayVariant(status: ProviderRunwayCardModel['runwayStatus']): BadgeVariant {
  if (status === 'critical' || status === 'exhausted') return 'rose'
  if (status === 'warning') return 'gold'
  if (status === 'healthy') return 'teal'
  return 'neutral'
}

function getBillingVariant(billingType: string): BadgeVariant {
  if (billingType === 'prepaid_usd') return 'teal'
  if (billingType === 'prepaid_tokens') return 'purple'
  return 'info'
}

export function ProviderRunwaySection({
  analytics,
  totalDepositsCount,
  wacRate,
  onOpenVendorModal,
  onOpenCreateDeposit,
}: ProviderRunwaySectionProps) {
  return (
    <Card size="none" className="overflow-hidden" aria-label="Rekonsiliasi saldo dan runway multi-provider">
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
            <Wallet className="h-[18px] w-[18px] shrink-0 text-primary" aria-hidden="true" />
            <span>Rekonsiliasi Saldo &amp; Runway Multi-Provider AI</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Memisahkan saldo kredit USD dari paket token dan tagihan postpaid agar estimasi runway 7
            hari serta valuasi rupiah bebas distorsi konversi.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenVendorModal}
            title="Daftarkan vendor operasional atau LLM baru"
            iconLeft={<Building className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Daftarkan Vendor
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenCreateDeposit}
            iconLeft={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Catat Deposit Provider
          </Button>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Total Modal Disetor (IDR)
            </span>
            <span className="block text-lg font-bold text-foreground tabular-nums">
              {formatIdrCurrency(Math.round(analytics.totalDepositPaidIdr))}
            </span>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              Dari {totalDepositsCount.toLocaleString('id-ID')} catatan deposit tersimpan
            </span>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Total Kredit Masuk (USD)
            </span>
            <span className="block text-lg font-bold text-foreground tabular-nums">
              {formatUsd(analytics.totalCreditedUsd)}
            </span>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              {analytics.totalCreditedTokens > 0
                ? `+${analytics.totalCreditedTokens.toLocaleString('id-ID')} kuota token pack`
                : 'Akumulasi saldo konsol prepaid USD'}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Total Pemakaian Riil (USD)
            </span>
            <span className="block text-lg font-bold text-foreground tabular-nums">
              {formatUsd(analytics.totalUsedUsd, 4)}
            </span>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              ~{formatIdrCurrency(Math.round(analytics.totalUsedUsd * wacRate))} (kurs WAC)
            </span>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Sisa Saldo USD Prabayar
            </span>
            <span className="block text-lg font-bold text-foreground tabular-nums">
              {formatUsd(analytics.totalRemainingUsd)}
            </span>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              ~{formatIdrCurrency(Math.round(analytics.totalRemainingIdr))}
              {analytics.tokenProviderCount > 0
                ? ` · ${analytics.totalRemainingTokens.toLocaleString('id-ID')} token pack`
                : ' (hanya provider prepaid USD)'}
            </span>
          </div>
        </div>

        {analytics.hasCriticalAlert && (
          <Alert variant="warning" compact title="Perhatian Runway Kritis">
            Terdapat provider prabayar dengan saldo minus, habis, atau tersisa kurang dari 7 hari.
            Segera jadwalkan top-up kas sebelum layanan API terhenti.
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {analytics.cards.map((card) => {
            const { item } = card
            const isUsd = item.billing_type === 'prepaid_usd'
            const isToken = item.billing_type === 'prepaid_tokens'
            const isCriticalTone =
              card.runwayStatus === 'critical' || card.runwayStatus === 'exhausted'
            const isWarningTone = card.runwayStatus === 'warning'
            const remUsd = item.remaining_usd ?? item.total_credited_usd - item.total_cost_usd
            const remTokens =
              item.remaining_tokens ?? item.total_credited_tokens - item.total_tokens_used

            return (
              <article
                key={item.provider_id}
                className={cn(
                  'flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs',
                  isCriticalTone && (item.total_cost_usd > 0 || item.total_tokens_used > 0)
                    ? 'border-destructive/40'
                    : 'border-border'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-foreground">{item.provider_name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="font-mono">{item.provider_id}</span>
                      <span>·</span>
                      <span className="font-semibold uppercase">{item.category}</span>
                    </div>
                  </div>
                  <Badge size="sm" variant={getBillingVariant(item.billing_type)}>
                    {BILLING_TYPE_LABEL_MAP[item.billing_type]}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="block text-[11px] font-medium text-muted-foreground">
                      {isToken
                        ? 'Sisa Kuota Token'
                        : isUsd
                          ? 'Sisa Saldo USD'
                          : 'Konsumsi Tercatat'}
                    </span>
                    <div
                      className={cn(
                        'text-xl font-bold tracking-tight tabular-nums',
                        (isUsd && remUsd < 0) || (isToken && remTokens < 0)
                          ? 'text-destructive'
                          : 'text-foreground'
                      )}
                    >
                      {isToken
                        ? `${remTokens.toLocaleString('id-ID')} token`
                        : isUsd
                          ? formatUsd(remUsd)
                          : formatUsd(item.total_cost_usd, 4)}
                    </div>
                    <span className="block text-[11px] text-muted-foreground tabular-nums">
                      {isUsd && card.remainingIdr !== null
                        ? `~${formatIdrCurrency(Math.round(card.remainingIdr))} (kurs ${formatIdrCurrency(Math.round(card.effectiveRate))})`
                        : isToken
                          ? `Modal disetor: ${formatIdrCurrency(Math.round(item.total_paid_idr))}`
                          : 'Non-prepaid USD (tidak dihitung ke cadangan USD)'}
                    </span>
                  </div>

                  <Badge
                    size="sm"
                    variant={getRunwayVariant(card.runwayStatus)}
                    icon={<Clock className="h-3 w-3" aria-hidden="true" />}
                  >
                    {card.runwayLabel}
                  </Badge>
                </div>

                {(isUsd || isToken) && (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground tabular-nums">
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
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        aria-label={`Pemakaian kuota ${item.provider_name}: ${card.percentUsed}%`}
                        className={cn(
                          'h-full rounded-full transition-[width] duration-300',
                          isCriticalTone
                            ? 'bg-destructive'
                            : isWarningTone
                              ? 'bg-gold'
                              : 'bg-primary'
                        )}
                        style={{ width: `${Math.max(0, Math.min(100, card.percentUsed))}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-xs">
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Burn Rate 7 Hari</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {isToken
                        ? `${Math.round(card.dailyBurnTokens).toLocaleString('id-ID')} tok/hr`
                        : `${formatUsd(card.dailyBurnUsd, 4)} / hari`}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Total Call AI</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.calls_total.toLocaleString('id-ID')} calls
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Konsumsi 30 Hari</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {isToken
                        ? `${item.burn_30d_tokens.toLocaleString('id-ID')} tok`
                        : formatUsd(item.burn_30d_usd, 3)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">Kurs Efektif</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {isUsd
                        ? `${formatIdrCurrency(Math.round(card.effectiveRate))}/$`
                        : 'N/A (Non-USD)'}
                    </span>
                  </div>
                </div>

                {(item.total_credited_tokens > 0 || item.total_tokens_used > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground tabular-nums">
                    <span>
                      Token Terpakai:{' '}
                      <strong className="font-semibold text-foreground">
                        {item.total_tokens_used.toLocaleString('id-ID')}
                      </strong>
                    </span>
                    {item.total_credited_tokens > 0 && (
                      <span>
                        / Deposit: {item.total_credited_tokens.toLocaleString('id-ID')} token
                      </span>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
