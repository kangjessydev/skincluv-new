// src/components/checkout/CheckoutInvoiceDetail.tsx
// Mode 2 Checkout UI: full invoice state machine, accurate GLOW/PRO label & Tripay gateway actions.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, RefreshCw } from 'lucide-react'
import { Alert, Badge, Button } from '@/components/ui'
import {
  formatInvoiceCountdown,
  isSafeTripayUrl,
  resolveInvoicePlan,
  resolveInvoiceStatus,
  type InvoiceRecord,
  type SafeTripayDetail,
} from '@/utils/tripayHelpers'
import { CheckoutPaymentInstructionsBox } from './CheckoutPaymentInstructionsBox'

export interface CheckoutInvoiceDetailProps {
  invoice: InvoiceRecord
  tripayDetail: SafeTripayDetail | null
  settlementError: boolean
  isCheckingStatus: boolean
  checkError: string | null
  onCheckStatus: () => void
}

export function CheckoutInvoiceDetail({
  invoice,
  tripayDetail,
  settlementError,
  isCheckingStatus,
  checkError,
  onCheckStatus,
}: CheckoutInvoiceDetailProps) {
  const [countdown, setCountdown] = useState(() => formatInvoiceCountdown(invoice.expired_at))

  useEffect(() => {
    setCountdown(formatInvoiceCountdown(invoice.expired_at))
    if (!invoice.expired_at) return
    const timer = setInterval(() => {
      const next = formatInvoiceCountdown(invoice.expired_at)
      setCountdown(next)
      if (next.isExpired) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [invoice.expired_at])

  const status = resolveInvoiceStatus(invoice.status, invoice.expired_at, settlementError)
  const planMeta = resolveInvoicePlan(invoice)
  const totalAmount = invoice.total_amount_idr || invoice.amount_idr

  const rawQrUrl = tripayDetail?.qr_url || invoice.qr_url
  const safeQrUrl = isSafeTripayUrl(rawQrUrl) ? rawQrUrl!.trim() : null
  const safeCheckoutUrl = isSafeTripayUrl(invoice.checkout_url)
    ? invoice.checkout_url!.trim()
    : null
  const payCode =
    typeof tripayDetail?.pay_code === 'string' && tripayDetail.pay_code.trim()
      ? tripayDetail.pay_code.trim()
      : null

  const method =
    tripayDetail?.payment_method ||
    tripayDetail?.payment_name ||
    (safeQrUrl ? 'QRIS' : 'Gateway Pembayaran Tripay')
  const upperMethod = method.toUpperCase()
  const isQris = upperMethod.includes('QRIS') || Boolean(safeQrUrl)
  const isRetail = upperMethod.includes('MART') || upperMethod.includes('INDOMARET')

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <div className="cluv-hide-mobile cluv-mb-4">
        <Link
          to="/transactions"
          className="cluv-link is-muted cluv-flex-row cluv-items-center cluv-gap-2"
        >
          <ArrowLeft size={16} />
          <span>Riwayat Tagihan</span>
        </Link>
      </div>

      <div className="cluv-hide-mobile cluv-mb-6">
        <h1 className="cluv-title-page">Detail Tagihan Pembayaran</h1>
      </div>

      <div className="cluv-card">
        <div className="cluv-flex-between cluv-items-center cluv-flex-wrap cluv-gap-2 cluv-pb-4 cluv-border-b cluv-mb-5">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2">
            <span className="cluv-caption cluv-font-bold cluv-text-dark">Status:</span>
            {status === 'PAID' && (
              <Badge variant="teal" size="sm" icon={<CheckCircle2 size={13} />}>
                LUNAS
              </Badge>
            )}
            {status === 'SETTLEMENT_PENDING' && (
              <Badge variant="gold" size="sm">
                MENUNGGU SINKRONISASI
              </Badge>
            )}
            {(status === 'EXPIRED' || status === 'FAILED') && (
              <Badge variant="rose" size="sm">
                {status === 'FAILED' ? 'GAGAL' : 'KADALUARSA'}
              </Badge>
            )}
            {status === 'REFUND' && (
              <Badge variant="slate" size="sm">
                DIKEMBALIKAN
              </Badge>
            )}
            {status === 'UNPAID' && (
              <Badge variant="gold" size="sm">
                BELUM DIBAYAR
              </Badge>
            )}
          </div>

          {status === 'UNPAID' && (
            <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-caption cluv-text-muted">
              <Clock size={14} />
              <span>Batas Waktu:</span>
              <strong className="cluv-font-bold cluv-text-gold cluv-tabular-nums">
                {countdown.text}
              </strong>
            </div>
          )}
        </div>

        <div className="cluv-receipt-box cluv-mb-5">
          <div className="cluv-receipt-row">
            <span className="cluv-receipt-label">No. Tagihan:</span>
            <strong className="cluv-receipt-val cluv-text-teal cluv-font-mono cluv-tabular-nums">
              {invoice.merchant_ref}
            </strong>
          </div>
          <div className="cluv-receipt-row">
            <span className="cluv-receipt-label">Paket:</span>
            <strong className="cluv-receipt-val">{planMeta.fullTitle}</strong>
          </div>
          {typeof tripayDetail?.total_fee === 'number' && tripayDetail.total_fee > 0 && (
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Biaya Admin Saluran:</span>
              <span className="cluv-receipt-val cluv-tabular-nums">
                Rp {tripayDetail.total_fee.toLocaleString('id-ID')}
              </span>
            </div>
          )}
          <div className="cluv-receipt-row">
            <span className="cluv-receipt-label">Total Tagihan:</span>
            <strong className="cluv-receipt-val cluv-text-teal cluv-font-bold cluv-tabular-nums">
              Rp {totalAmount.toLocaleString('id-ID')}
            </strong>
          </div>
        </div>

        {checkError && (
          <Alert variant="danger" title="Gagal mengecek status ke server" className="cluv-mb-4">
            {checkError}
          </Alert>
        )}

        {status === 'SETTLEMENT_PENDING' && (
          <Alert
            variant="warning"
            title="Pembayaran terdeteksi, sedang menyelesaikan aktivasi"
            className="cluv-mb-5"
          >
            Pembayaranmu sudah tercatat di payment gateway Tripay. Jangan melakukan transfer ulang —
            klik tombol <strong>Cek Status Pembayaran</strong> di bawah untuk menyinkronkan akses.
          </Alert>
        )}

        {(status === 'EXPIRED' || status === 'FAILED' || status === 'REFUND') && (
          <Alert variant="danger" title="Tagihan tidak lagi aktif" className="cluv-mb-5">
            {status === 'REFUND'
              ? 'Dana pada tagihan ini telah dikembalikan (refund). Silakan buat pesanan baru jika membutuhkan paket akses.'
              : 'Tagihan ini sudah kedaluwarsa atau gagal diproses. Silakan buat pesanan baru dari halaman Paket Akses.'}
          </Alert>
        )}

        {status === 'PAID' && (
          <Alert variant="success" title="Pembayaran lunas terverifikasi" className="cluv-mb-5">
            Tagihan ini telah dilunasi. Buka halaman konfirmasi untuk melihat rincian aktivasi
            paketmu.
          </Alert>
        )}

        {status === 'UNPAID' && (
          <CheckoutPaymentInstructionsBox
            method={method}
            isQris={isQris}
            isRetail={isRetail}
            safeQrUrl={safeQrUrl}
            payCode={payCode}
            tripayDetail={tripayDetail}
          />
        )}

        <div className="cluv-flex-col cluv-gap-3 cluv-text-center">
          {(status === 'UNPAID' || status === 'SETTLEMENT_PENDING') && (
            <Button
              variant="primary"
              size="md"
              block
              loading={isCheckingStatus}
              iconLeft={!isCheckingStatus ? <RefreshCw size={16} /> : undefined}
              onClick={onCheckStatus}
            >
              {isCheckingStatus ? 'Mengecek ke Server…' : 'Cek Status Pembayaran'}
            </Button>
          )}

          {status === 'PAID' && (
            <Button
              variant="primary"
              size="md"
              block
              to={`/payment-success?reference=${encodeURIComponent(invoice.merchant_ref)}`}
            >
              Lihat Status Aktivasi Paket
            </Button>
          )}

          {(status === 'EXPIRED' || status === 'FAILED' || status === 'REFUND') && (
            <Button variant="primary" size="md" block to="/paket">
              Buat Pesanan Baru
            </Button>
          )}

          {status === 'UNPAID' && safeCheckoutUrl && (
            <Button
              variant="secondary"
              size="md"
              block
              href={safeCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              iconRight={<ExternalLink size={16} />}
            >
              Buka Halaman Pembayaran Tripay
            </Button>
          )}

          <Link to="/transactions" className="cluv-caption cluv-link is-muted cluv-font-bold cluv-mt-1">
            Lihat Semua Riwayat Tagihan Saya
          </Link>
        </div>
      </div>
    </div>
  )
}
