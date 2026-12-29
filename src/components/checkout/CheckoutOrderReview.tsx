// src/components/checkout/CheckoutOrderReview.tsx
// Mode 1 Checkout UI: live DB tier price review, auto-disable VA/Retail < Rp 50k & BI QRIS rule.

import { useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  CreditCard,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import { Alert, Badge, Button, Card, PageHeader, Separator, Skeleton } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  isChannelAllowedForAmount,
  MIN_VA_RETAIL_AMOUNT_IDR,
  PAYMENT_CHANNELS,
} from '@/utils/tripayHelpers'

export interface CheckoutOrderReviewProps {
  planTitle: string
  planDesc: string
  isHighlight?: boolean
  tierPrice: number | null
  tierLoading: boolean
  tierError: string | null
  onRetryTier: () => void
  fullName?: string | null
  userEmail?: string | null
  selectedMethod: string
  onSelectMethod: (code: string) => void
  isSubmitting: boolean
  errorMessage: string | null
  onSubmit: () => void
}

const CHANNEL_GROUPS: Array<{
  category: 'qris' | 'va' | 'retail'
  title: string
  badgeVariant: 'brand' | 'secondary' | 'gold'
}> = [
  { category: 'qris', title: 'QRIS & E-WALLET', badgeVariant: 'brand' },
  { category: 'va', title: 'VIRTUAL ACCOUNT (MIN. RP 50.000)', badgeVariant: 'secondary' },
  { category: 'retail', title: 'GERAI RETAIL (MIN. RP 50.000)', badgeVariant: 'gold' },
]

export function CheckoutOrderReview({
  planTitle,
  planDesc,
  isHighlight = false,
  tierPrice,
  tierLoading,
  tierError,
  onRetryTier,
  fullName,
  userEmail,
  selectedMethod,
  onSelectMethod,
  isSubmitting,
  errorMessage,
  onSubmit,
}: CheckoutOrderReviewProps) {
  const [showDisabledMethods, setShowDisabledMethods] = useState(false)
  const isBelowVaRetailMin =
    typeof tierPrice === 'number' && tierPrice > 0 && tierPrice < MIN_VA_RETAIL_AMOUNT_IDR
  const priceText = tierPrice !== null ? `Rp ${tierPrice.toLocaleString('id-ID')}` : null
  const visibleGroups =
    isBelowVaRetailMin && !showDisabledMethods
      ? CHANNEL_GROUPS.filter((g) => g.category === 'qris')
      : CHANNEL_GROUPS

  useEffect(() => {
    if (isBelowVaRetailMin && !isChannelAllowedForAmount(selectedMethod, tierPrice)) {
      onSelectMethod('QRIS')
    }
  }, [isBelowVaRetailMin, selectedMethod, tierPrice, onSelectMethod])

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        backTo="/paket"
        backLabel="Pilihan Paket"
        title="Checkout & Review Pesanan"
        subtitle="Periksa rincian pesanan dan pilih metode pembayaran favoritmu."
      />

      <div className="flex flex-col gap-4">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-foreground">Rincian Pesanan</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                  isHighlight
                    ? 'border-gold-line bg-gold-soft text-gold'
                    : 'border-brand-line bg-brand-soft text-primary'
                )}
              >
                {isHighlight ? (
                  <Store className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-foreground">{planTitle}</h3>
                <p className="text-xs text-muted-foreground">{planDesc}</p>
              </div>
            </div>
            <div className="font-display text-xl font-extrabold text-primary tabular-nums">
              {tierLoading ? <Skeleton width={96} height={24} /> : priceText ?? '-'}
            </div>
          </div>

          <Separator />

          {tierError && (
            <Alert variant="danger" title="Gagal memuat tarif paket">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{tierError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={onRetryTier}
                >
                  Muat Ulang
                </Button>
              </div>
            </Alert>
          )}

          <div className="flex flex-col gap-0.5 text-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Pemesan:
            </span>
            <strong className="font-bold text-foreground">
              {fullName?.trim() || 'Pelanggan Skincluv'}
            </strong>
            <span className="text-xs text-primary">{userEmail || '-'}</span>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-foreground">Pilih Metode Pembayaran</h2>
          </div>

          {isBelowVaRetailMin && (
            <Alert variant="info" compact>
              Untuk transaksi di bawah <strong>Rp 50.000</strong>, pembayaran langsung memakai{' '}
              <strong>QRIS &amp; e-wallet</strong> supaya praktis dan tanpa biaya tambahan.
            </Alert>
          )}

          <fieldset className="space-y-4 border-0 p-0">
            <legend className="sr-only">Pilih Metode Pembayaran</legend>
            {visibleGroups.map((group) => {
              const groupDisabled = isBelowVaRetailMin && group.category !== 'qris'
              return (
                <div key={group.category} className={cn('space-y-2', groupDisabled && 'opacity-50')}>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {group.category === 'qris' ? (
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : group.category === 'retail' ? (
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{group.title}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {PAYMENT_CHANNELS.filter((c) => c.category === group.category).map((ch) => {
                      const isSelected = selectedMethod === ch.code && !groupDisabled
                      return (
                        <label
                          key={ch.code}
                          className={cn(
                            'flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
                            groupDisabled
                              ? 'cursor-not-allowed border-border bg-muted/40'
                              : isSelected
                                ? 'cursor-pointer border-primary bg-brand-soft/50 ring-1 ring-primary/20'
                                : 'cursor-pointer border-border bg-card hover:bg-muted/40'
                          )}
                        >
                          <input
                            type="radio"
                            name="payment_method"
                            value={ch.code}
                            checked={isSelected}
                            disabled={groupDisabled}
                            onChange={() => onSelectMethod(ch.code)}
                            className="h-4 w-4 shrink-0 accent-primary disabled:cursor-not-allowed"
                          />
                          <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-foreground">
                              {ch.name}
                            </span>
                            <Badge variant={group.badgeVariant} size="sm">
                              {groupDisabled ? 'Min. Rp 50rb' : ch.iconLabel}
                            </Badge>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </fieldset>

          {isBelowVaRetailMin && (
            <button
              type="button"
              onClick={() => setShowDisabledMethods((prev) => !prev)}
              aria-expanded={showDisabledMethods}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>
                {showDisabledMethods
                  ? 'Sembunyikan metode lain'
                  : 'Lihat metode lain (khusus transaksi ≥ Rp 50.000)'}
              </span>
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', showDisabledMethods && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="space-y-1.5 rounded-xl border border-border bg-muted/35 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">Subtotal Paket:</span>
              <strong className="font-display text-xl font-extrabold text-primary tabular-nums">
                {tierLoading ? <Skeleton width={96} height={22} /> : priceText ?? '-'}
              </strong>
            </div>
            <p className="text-[11px] text-muted-foreground">
              *Tanpa biaya tambahan untuk pembayaran QRIS.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="text-xs leading-relaxed text-foreground/85">
              <strong className="font-bold text-brand-foreground">
                Pembayaran Aman &amp; Transparan:
              </strong>
              <p className="mt-0.5">
                Ini <strong>bukan langganan berulang</strong>. Ini{' '}
                <strong>Paket Akses 30 Hari</strong> — sekali bayar, kuota langsung aktif tanpa
                auto-debit.
              </p>
            </div>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Tagihan belum dapat dibuat">
              {errorMessage}
            </Alert>
          )}

          <Button
            variant="primary"
            size="lg"
            block
            loading={isSubmitting}
            disabled={isSubmitting || tierLoading || Boolean(tierError) || tierPrice === null}
            iconRight={!isSubmitting ? <ChevronRight className="h-4 w-4" aria-hidden="true" /> : undefined}
            onClick={onSubmit}
          >
            {isSubmitting ? 'Memproses Tagihan…' : 'Lanjut ke Pembayaran Tripay'}
          </Button>
        </Card>
      </div>
    </div>
  )
}
