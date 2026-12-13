// src/components/checkout/CheckoutOrderReview.tsx
// Mode 1 Checkout UI: live DB tier price review, accessible radio group & zero secret exposure.

import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  Crown,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import { Alert, Badge, Button, Skeleton } from '@/components/ui'
import { PAYMENT_CHANNELS } from '@/utils/tripayHelpers'

export interface CheckoutOrderReviewProps {
  isGlow: boolean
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
  badgeVariant: 'teal' | 'slate' | 'gold'
}> = [
  { category: 'qris', title: 'QRIS & E-WALLET', badgeVariant: 'teal' },
  { category: 'va', title: 'VIRTUAL ACCOUNT (BANK TRANSFER)', badgeVariant: 'slate' },
  { category: 'retail', title: 'GERAI RETAIL', badgeVariant: 'gold' },
]

export function CheckoutOrderReview({
  isGlow,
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
  const planTitle = isGlow ? 'Skincluv GLOW (Akses 30 Hari)' : 'Skincluv PRO (Akses 30 Hari)'
  const planDesc = isGlow
    ? '100 Kuota Universal AI / 30 Hari'
    : '500 Kuota Universal AI & Skinsistant AI'
  const priceText = tierPrice !== null ? `Rp ${tierPrice.toLocaleString('id-ID')}` : null

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <div className="cluv-hide-mobile cluv-mb-4">
        <Link
          to="/paket"
          className="cluv-link is-muted cluv-flex-row cluv-items-center cluv-gap-2"
        >
          <ArrowLeft size={16} />
          <span>Pilihan Paket</span>
        </Link>
      </div>

      <div className="cluv-hide-mobile cluv-mb-6">
        <h1 className="cluv-title-page">Checkout &amp; Review Pesanan</h1>
        <p className="cluv-caption cluv-text-muted">
          Periksa rincian pesanan dan pilih metode pembayaran favoritmu.
        </p>
      </div>

      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-card">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-4">
            <ShoppingBag size={18} className="cluv-text-teal cluv-flex-shrink-0" />
            <h2 className="cluv-title-card cluv-m-0">Rincian Pesanan</h2>
          </div>

          <div className="cluv-flex-between cluv-items-center cluv-pb-4 cluv-border-b cluv-gap-3">
            <div className="cluv-flex-row cluv-items-center cluv-gap-3">
              <div className={`cluv-card-icon-wrap is-sm ${isGlow ? 'is-teal' : 'is-gold'}`}>
                {isGlow ? <Sparkles size={20} /> : <Crown size={20} />}
              </div>
              <div>
                <h3 className="cluv-font-bold cluv-text-dark cluv-m-0 cluv-body">{planTitle}</h3>
                <p className="cluv-caption cluv-text-muted cluv-m-0">{planDesc}</p>
              </div>
            </div>
            <div className="cluv-price-val cluv-text-teal cluv-font-bold cluv-m-0 cluv-tabular-nums">
              {tierLoading ? <Skeleton width={96} height={24} /> : priceText ?? '-'}
            </div>
          </div>

          {tierError && (
            <Alert variant="danger" title="Gagal memuat tarif paket" className="cluv-mt-4">
              <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-flex-wrap cluv-gap-2">
                <span>{tierError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RefreshCw size={14} />}
                  onClick={onRetryTier}
                >
                  Muat Ulang
                </Button>
              </div>
            </Alert>
          )}

          <div className="cluv-mt-4 cluv-flex-col cluv-gap-1">
            <span className="cluv-micro cluv-text-muted cluv-uppercase cluv-font-bold">
              Pemesan:
            </span>
            <strong className="cluv-body cluv-font-bold cluv-text-dark">
              {fullName?.trim() || 'Pelanggan Skincluv'}
            </strong>
            <span className="cluv-caption cluv-text-teal">{userEmail || '-'}</span>
          </div>
        </div>

        <div className="cluv-card">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-4">
            <CreditCard size={18} className="cluv-text-teal cluv-flex-shrink-0" />
            <h2 className="cluv-title-card cluv-m-0">Pilih Metode Pembayaran</h2>
          </div>

          <fieldset className="cluv-channel-fieldset cluv-channel-group">
            <legend className="cluv-sr-only">Pilih Metode Pembayaran</legend>
            {CHANNEL_GROUPS.map((group) => (
              <div key={group.category} className="cluv-flex-col cluv-gap-2">
                <div className="cluv-channel-category">
                  {group.category === 'qris' ? (
                    <QrCode size={14} />
                  ) : group.category === 'retail' ? (
                    <Store size={14} />
                  ) : (
                    <CreditCard size={14} />
                  )}
                  <span>{group.title}</span>
                </div>
                {PAYMENT_CHANNELS.filter((c) => c.category === group.category).map((ch) => (
                  <label
                    key={ch.code}
                    className={`cluv-channel-option ${
                      selectedMethod === ch.code ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={ch.code}
                      checked={selectedMethod === ch.code}
                      onChange={() => onSelectMethod(ch.code)}
                    />
                    <div className="cluv-channel-label">
                      <span>{ch.name}</span>
                      <Badge variant={group.badgeVariant} size="sm">
                        {ch.iconLabel}
                      </Badge>
                    </div>
                  </label>
                ))}
              </div>
            ))}
          </fieldset>
        </div>

        <div className="cluv-card">
          <div className="cluv-receipt-box">
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Subtotal Paket:</span>
              <strong className="cluv-price-val cluv-text-teal cluv-m-0 cluv-tabular-nums">
                {tierLoading ? <Skeleton width={96} height={22} /> : priceText ?? '-'}
              </strong>
            </div>
            <div className="cluv-micro cluv-text-muted cluv-mt-1">
              *Biaya administrasi bank/e-Wallet akan dihitung resmi oleh Tripay di halaman
              berikutnya.
            </div>
          </div>

          <div className="cluv-card-note cluv-mt-4">
            <ShieldCheck size={20} className="cluv-text-teal cluv-flex-shrink-0" />
            <div>
              <strong className="cluv-font-bold cluv-text-teal">
                Pembayaran Aman &amp; Transparan:
              </strong>
              <p className="cluv-caption cluv-line-relaxed cluv-mt-1 cluv-m-0">
                Ini <strong>bukan langganan berulang</strong>. Ini{' '}
                <strong>Paket Akses 30 Hari</strong> — sekali bayar, kuota langsung aktif. Saldo{' '}
                <strong>tidak akan</strong> terpotong otomatis di akhir periode.
              </p>
            </div>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Tagihan belum dapat dibuat" className="cluv-mt-4">
              {errorMessage}
            </Alert>
          )}

          <Button
            variant="primary"
            size="md"
            block
            loading={isSubmitting}
            disabled={isSubmitting || tierLoading || Boolean(tierError) || tierPrice === null}
            iconRight={!isSubmitting ? <ChevronRight size={16} /> : undefined}
            onClick={onSubmit}
            className="cluv-mt-5"
          >
            {isSubmitting ? 'Memproses Tagihan…' : 'Lanjut ke Pembayaran Tripay'}
          </Button>
        </div>
      </div>
    </div>
  )
}
