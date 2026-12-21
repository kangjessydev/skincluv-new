// src/components/checkout/CheckoutInvoiceDetail.tsx
// Mode 2 Checkout UI: full invoice state machine, accurate GLOW/PRO label & Tripay gateway actions.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, ExternalLink, RefreshCw } from 'lucide-react'
import { Alert, Badge, Button, Card, PageHeader } from '@/components/ui'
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
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        backTo="/transactions"
        backLabel="Riwayat Tagihan"
        title="Detail Tagihan Pembayaran"
      />

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Status:</span>
            {status === 'PAID' && (
              <Badge
                variant="brand"
                size="sm"
                icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
              >
                LUNAS
              </Badge>
            )}
            {status === 'SETTLEMENT_PENDING' && (
              <Badge variant="gold" size="sm">
                MENUNGGU SINKRONISASI
              </Badge>
            )}
            {(status === 'EXPIRED' || status === 'FAILED') && (
              <Badge variant="destructive" size="sm">
                {status === 'FAILED' ? 'GAGAL' : 'KADALUARSA'}
              </Badge>
            )}
            {status === 'REFUND' && (
              <Badge variant="secondary" size="sm">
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
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Batas Waktu:</span>
              <strong className="font-bold text-gold tabular-nums">{countdown.text}</strong>
            </div>
          )}
        </div>

        <div className="divide-y divide-border/70 rounded-xl border border-border bg-muted/30 px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
            <span className="text-muted-foreground">No. Tagihan:</span>
            <strong className="font-mono text-xs font-bold text-primary tabular-nums sm:text-sm">
              {invoice.merchant_ref}
            </strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
            <span className="text-muted-foreground">Paket:</span>
            <strong className="font-bold text-foreground">{planMeta.fullTitle}</strong>
          </div>
          {typeof tripayDetail?.total_fee === 'number' && tripayDetail.total_fee > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Biaya Admin Saluran:</span>
              <span className="font-semibold text-foreground tabular-nums">
                Rp {tripayDetail.total_fee.toLocaleString('id-ID')}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
            <span className="text-muted-foreground">Total Tagihan:</span>
            <strong className="font-display text-base font-extrabold text-primary tabular-nums">
              Rp {totalAmount.toLocaleString('id-ID')}
            </strong>
          </div>
        </div>

        {checkError && (
          <Alert variant="danger" title="Gagal mengecek status ke server">
            {checkError}
          </Alert>
        )}

        {status === 'SETTLEMENT_PENDING' && (
          <Alert variant="warning" title="Pembayaran terdeteksi, sedang menyelesaikan aktivasi">
            Pembayaranmu sudah tercatat di payment gateway Tripay. Jangan melakukan transfer ulang —
            klik tombol <strong>Cek Status Pembayaran</strong> di bawah untuk menyinkronkan akses.
          </Alert>
        )}

        {(status === 'EXPIRED' || status === 'FAILED' || status === 'REFUND') && (
          <Alert variant="danger" title="Tagihan tidak lagi aktif">
            {status === 'REFUND'
              ? 'Dana pada tagihan ini telah dikembalikan (refund). Silakan buat pesanan baru jika membutuhkan paket akses.'
              : 'Tagihan ini sudah kedaluwarsa atau gagal diproses. Silakan buat pesanan baru dari halaman Paket Akses.'}
          </Alert>
        )}

        {status === 'PAID' && (
          <Alert variant="success" title="Pembayaran lunas terverifikasi">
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

        <div className="flex flex-col gap-3 text-center">
          {(status === 'UNPAID' || status === 'SETTLEMENT_PENDING') && (
            <Button
              variant="primary"
              size="lg"
              block
              loading={isCheckingStatus}
              iconLeft={
                !isCheckingStatus ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : undefined
              }
              onClick={onCheckStatus}
            >
              {isCheckingStatus ? 'Mengecek ke Server…' : 'Cek Status Pembayaran'}
            </Button>
          )}

          {status === 'PAID' && (
            <Button
              variant="primary"
              size="lg"
              block
              to={`/payment-success?reference=${encodeURIComponent(invoice.merchant_ref)}`}
            >
              Lihat Status Aktivasi Paket
            </Button>
          )}

          {(status === 'EXPIRED' || status === 'FAILED' || status === 'REFUND') && (
            <Button variant="primary" size="lg" block to="/paket">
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
              iconRight={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
            >
              Buka Halaman Pembayaran Tripay
            </Button>
          )}

          <Link
            to="/transactions"
            className="mt-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            Lihat Semua Riwayat Tagihan Saya
          </Link>
        </div>
      </Card>
    </div>
  )
}
