// src/pages/app/PaymentSuccessPage.tsx
// State-gated payment confirmation (handles PAID, SETTLEMENT_PENDING, UNPAID, EXPIRED/FAILED/REFUND).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle, ArrowLeft, ArrowRight, CheckCircle, Clock, Crown,
  FileSearch, LayoutGrid, RefreshCw, ShieldAlert, Sparkles,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { isActiveGlow } from '@/utils/subscriptionHelpers'
import { isValidTripayRef, resolveInvoicePlan, type InvoiceRecord } from '@/utils/tripayHelpers'
import { verifyPaymentAndSyncAccount, type PaymentVerifyState } from '@/lib/paymentVerification'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams()
  const rawReference =
    searchParams.get('reference') || searchParams.get('tripay_merchant_ref') || ''
  const validRef = isValidTripayRef(rawReference) ? rawReference.trim() : null

  const { subscription, setSubscription, setCoinBalance } = useAuthStore()
  const [viewState, setViewState] = useState<PaymentVerifyState>(validRef ? 'verifying' : 'not_found')
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const verifyPayment = useCallback(async () => {
    if (!validRef) {
      setViewState('not_found')
      return
    }
    setViewState('verifying')
    setStatusError(null)
    try {
      const outcome = await verifyPaymentAndSyncAccount(validRef)
      if (!isMountedRef.current) return
      setInvoice(outcome.invoice)
      setStatusError(outcome.errorMessage)
      if (outcome.refreshedSubscription) setSubscription(outcome.refreshedSubscription)
      if (outcome.refreshedCoins) setCoinBalance(outcome.refreshedCoins)
      setViewState(outcome.viewState)
    } catch (err) {
      console.error('[PaymentSuccessPage] Verify error:', err)
      if (isMountedRef.current) {
        setStatusError('Terjadi kendala saat memverifikasi status pembayaran.')
        setViewState('error')
      }
    }
  }, [setCoinBalance, setSubscription, validRef])

  useEffect(() => {
    void verifyPayment()
  }, [verifyPayment])

  const planMeta = resolveInvoicePlan(invoice, isActiveGlow(subscription))
  const paidAmount = invoice ? invoice.total_amount_idr || invoice.amount_idr : null
  const amountDisplay =
    typeof paidAmount === 'number' && paidAmount > 0
      ? `Rp ${paidAmount.toLocaleString('id-ID')}`
      : '-'

  const nonPaidHeading =
    viewState === 'settlement_pending'
      ? 'Pembayaran Terdeteksi — Sedang Disinkronkan'
      : viewState === 'unpaid'
        ? 'Tagihan Belum Dilunasi'
        : viewState === 'terminal'
          ? 'Tagihan Kedaluwarsa atau Dibatalkan'
          : viewState === 'not_found'
            ? 'Referensi Tagihan Tidak Ditemukan'
            : 'Gagal Memverifikasi Pembayaran'

  const nonPaidBody =
    viewState === 'settlement_pending'
      ? 'Gateway melaporkan transaksi telah dibayar, namun aktivasi paket masih menunggu sinkronisasi akhir. Jangan membayar ulang.'
      : viewState === 'unpaid'
        ? 'Tagihan ini masih menunggu pembayaranmu sebelum dapat mengaktifkan Paket Akses.'
        : viewState === 'terminal'
          ? 'Tagihan telah kedaluwarsa, dibatalkan, atau di-refund sehingga akses belum diaktifkan.'
          : statusError || 'Pastikan tautan berasal dari transaksi pembayaran akunmu yang valid.'

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:px-8 lg:py-8">
      <Link
        to="/profile/billing"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali ke Paket Akses</span>
      </Link>

      {viewState === 'verifying' && (
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-brand-line border-t-primary"
              aria-hidden="true"
            />
            <h1 className="text-lg font-bold text-foreground">Memverifikasi Status Pembayaran…</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Sedang menyinkronkan konfirmasi tagihanmu dengan server pembayaran.
            </p>
          </div>
        </Card>
      )}

      {viewState === 'paid' && (
        <Card size="lg" className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-line bg-gold-soft text-gold">
            {planMeta.isGlow ? (
              <Sparkles className="h-8 w-8" aria-hidden="true" />
            ) : (
              <Crown className="h-8 w-8" aria-hidden="true" />
            )}
          </div>
          <Badge
            variant="gold"
            icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
            className="mb-2"
          >
            Status {planMeta.shortLabel} Aktif
          </Badge>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            Selamat! Kamu Resmi Memiliki Akses {planMeta.shortLabel}
          </h1>
          <p className="mt-1.5 mb-5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Nikmati akses Skincluv Sintesis untuk cek kepatuhan naskah, komposisi INCI, Tulis Ulang
            Aman (AI), dan fitur paket aktif selama 30 hari ke depan.
          </p>

          <div className="mb-5 w-full divide-y divide-border/70 rounded-xl border border-border bg-muted/30 px-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">No. Referensi:</span>
              <span className="font-mono font-bold text-primary tabular-nums">
                {invoice?.merchant_ref || validRef}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Paket:</span>
              <span className="font-bold text-primary">{planMeta.fullTitle}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Total Pembayaran:</span>
              <span className="font-bold text-foreground tabular-nums">{amountDisplay}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Status Pembayaran:</span>
              <Badge variant="brand" size="sm" icon={<CheckCircle className="h-3 w-3" aria-hidden="true" />}>
                LUNAS
              </Badge>
            </div>
          </div>

          <div className="mb-5 w-full rounded-xl border border-border bg-card p-4 text-left">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              FITUR {planMeta.shortLabel} YANG SUDAH TERBUKA:
            </h2>
            <ul className="space-y-2.5 text-sm text-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="tabular-nums">{planMeta.quotaLabel}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Cek Skrip Anti-AHR TikTok Shop &amp; PerBPOM 18/2024</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Cek Bentrok Bahan INCI &amp; Batas PerBPOM 25/2025</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  {planMeta.isBrandSuite
                    ? 'Akses publikasi Hosted Widget /w/:brandSlug & ekspor QR Code'
                    : 'Kuota bulanan Tulis Ulang Aman (AI) dengan pagar anti-abuse'}
                </span>
              </li>
            </ul>
          </div>

          <div className="mb-6 flex w-full items-start gap-2.5 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3.5 text-left">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-foreground/85">
              <strong>Pemberitahuan Kepatuhan:</strong> Alat bantu pre-check edukatif berbasis
              referensi regulasi, bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti
              platform.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <Button
              variant="primary"
              size="lg"
              block
              iconLeft={<LayoutGrid className="h-4.5 w-4.5" aria-hidden="true" />}
              to="/dashboard"
            >
              Buka Workspace &amp; Widget
            </Button>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="outline"
                size="md"
                block
                iconLeft={<FileSearch className="h-4 w-4" aria-hidden="true" />}
                to="/"
              >
                Cek Skrip &amp; Bahan
              </Button>
              <Button
                variant="ghost"
                size="md"
                block
                iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                to="/transactions"
              >
                Riwayat Tagihan
              </Button>
            </div>
          </div>
        </Card>
      )}

      {viewState !== 'verifying' && viewState !== 'paid' && (
        <Card size="lg" className="flex flex-col items-center text-center">
          <div
            className={cn(
              'mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border',
              viewState === 'settlement_pending' || viewState === 'unpaid'
                ? 'border-gold-line bg-gold-soft text-gold'
                : 'border-destructive/25 bg-danger-soft text-destructive'
            )}
          >
            {viewState === 'settlement_pending' || viewState === 'unpaid' ? (
              <Clock className="h-8 w-8" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-8 w-8" aria-hidden="true" />
            )}
          </div>
          <h1 className="text-lg font-bold text-foreground sm:text-xl">{nonPaidHeading}</h1>
          <p className="mt-1.5 mb-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            {nonPaidBody}
          </p>
          {statusError && viewState === 'settlement_pending' && (
            <Alert variant="warning" className="mb-4 w-full text-left">
              {statusError}
            </Alert>
          )}
          <div className="flex w-full flex-col gap-2">
            {(viewState === 'settlement_pending' || viewState === 'error') && validRef && (
              <Button
                variant="primary"
                size="lg"
                block
                iconLeft={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                onClick={() => void verifyPayment()}
              >
                Cek Ulang Status Pembayaran
              </Button>
            )}
            {viewState === 'unpaid' && (
              <Button
                variant="primary"
                size="lg"
                block
                to={`/checkout/${encodeURIComponent(invoice?.merchant_ref || validRef || '')}`}
              >
                Lanjutkan Pembayaran
              </Button>
            )}
            {(viewState === 'terminal' || viewState === 'not_found') && (
              <Button variant="primary" size="lg" block to="/paket">
                Lihat Pilihan Paket Akses
              </Button>
            )}
            <Button variant="outline" size="md" block to="/transactions">
              Buka Riwayat Tagihan
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
