// src/pages/app/PaymentSuccessPage.tsx
// State-gated payment confirmation (handles PAID, SETTLEMENT_PENDING, UNPAID, EXPIRED/FAILED/REFUND).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Crown,
  MessageSquare,
  RefreshCw,
  ScanFace,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { isActiveGlow } from '@/utils/subscriptionHelpers'
import { isValidTripayRef, resolveInvoicePlan, type InvoiceRecord } from '@/utils/tripayHelpers'
import { verifyPaymentAndSyncAccount, type PaymentVerifyState } from '@/lib/paymentVerification'
import { Alert, Badge, Button, Card } from '@/components/ui'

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
    <div className="cluv-canvas-focused cluv-animate-fade">
      <Link
        to="/profile/billing"
        className="cluv-link is-muted cluv-flex-row cluv-items-center cluv-gap-1 cluv-mb-4"
      >
        <ArrowLeft size={16} />
        <span>Kembali ke Paket Akses</span>
      </Link>

      {viewState === 'verifying' && (
        <Card>
          <div className="cluv-flex-col cluv-items-center cluv-text-center cluv-py-8 cluv-gap-3">
            <div className="cluv-spinner" aria-hidden="true" />
            <h1 className="cluv-title-card cluv-m-0">Memverifikasi Status Pembayaran…</h1>
            <p className="cluv-caption cluv-text-muted cluv-m-0">
              Sedang menyinkronkan konfirmasi tagihanmu dengan server pembayaran.
            </p>
          </div>
        </Card>
      )}

      {viewState === 'paid' && (
        <div className="cluv-card cluv-items-center cluv-text-center">
          <div className="cluv-card-icon-wrap is-xl is-gold cluv-mb-3">
            {planMeta.isGlow ? <Sparkles size={34} /> : <Crown size={36} />}
          </div>
          <Badge variant="gold" icon={<Sparkles size={13} />} className="cluv-mb-2">
            Status {planMeta.shortLabel} Aktif
          </Badge>
          <h1 className="cluv-title-card cluv-mt-2 cluv-mb-1">
            Selamat! Kamu Resmi Memiliki Akses {planMeta.shortLabel}
          </h1>
          <p className="cluv-caption cluv-text-muted cluv-mb-6 cluv-max-w-md">
            Nikmati akses analisis kondisi kulit &amp; konsultasi Skinsistant AI selama 30 hari ke
            depan.
          </p>

          <div className="cluv-receipt-box cluv-mb-5">
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">No. Referensi:</span>
              <span className="cluv-receipt-val cluv-font-mono cluv-text-teal cluv-tabular-nums">
                {invoice?.merchant_ref || validRef}
              </span>
            </div>
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Paket:</span>
              <span className="cluv-receipt-val cluv-text-teal">{planMeta.fullTitle}</span>
            </div>
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Total Pembayaran:</span>
              <span className="cluv-receipt-val cluv-tabular-nums">{amountDisplay}</span>
            </div>
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Status Pembayaran:</span>
              <Badge variant="teal" icon={<CheckCircle size={12} />}>
                LUNAS
              </Badge>
            </div>
          </div>

          <div className="cluv-card is-compact cluv-w-full cluv-mb-5 cluv-text-left">
            <h2 className="cluv-caption cluv-font-bold cluv-text-muted cluv-mb-3">
              FITUR {planMeta.shortLabel} YANG SUDAH TERBUKA:
            </h2>
            <ul className="cluv-feature-list">
              <li className="cluv-feature-item">
                <CheckCircle size={16} className="cluv-text-teal" />
                <span className="cluv-tabular-nums">{planMeta.quotaLabel}</span>
              </li>
              <li className="cluv-feature-item">
                <CheckCircle size={16} className="cluv-text-teal" />
                <span>Analisis Kulit AI &amp; Rekomendasi Bahan yang Dipersonalisasi</span>
              </li>
              <li className="cluv-feature-item">
                <CheckCircle size={16} className="cluv-text-teal" />
                <span>Peringatan Komposisi &amp; Pemeriksaan Layering Skincare</span>
              </li>
              <li className="cluv-feature-item">
                <CheckCircle size={16} className="cluv-text-teal" />
                <span>Tanya Jawab Edukatif Bersama Skinsistant AI 24/7</span>
              </li>
            </ul>
          </div>

          <div className="cluv-card-note cluv-w-full cluv-mb-6 cluv-text-left">
            <AlertCircle size={16} className="cluv-text-teal" />
            <p className="cluv-caption cluv-m-0">
              <strong>Pemberitahuan Kepatuhan:</strong> Skincluv adalah panduan perawatan kosmetik
              berbasis AI — bukan layanan kesehatan ataupun pengganti konsultasi dokter spesialis
              kulit.
            </p>
          </div>

          <div className="cluv-flex-col cluv-gap-3 cluv-w-full">
            <Button variant="primary" size="md" block iconLeft={<ScanFace size={18} />} to="/face-scan">
              Coba Scan Wajah Sekarang
            </Button>
            <div className="cluv-flex-row cluv-gap-3 cluv-w-full">
              <Button variant="outline" size="md" iconLeft={<MessageSquare size={16} />} to="/chatbot" className="cluv-flex-1">
                Skinsistant AI
              </Button>
              <Button variant="ghost" size="md" iconRight={<ArrowRight size={14} />} to="/transactions" className="cluv-flex-1">
                Riwayat Tagihan
              </Button>
            </div>
          </div>
        </div>
      )}

      {viewState !== 'verifying' && viewState !== 'paid' && (
        <div className="cluv-card cluv-items-center cluv-text-center">
          <div
            className={`cluv-card-icon-wrap is-xl cluv-mb-3 ${
              viewState === 'settlement_pending' || viewState === 'unpaid' ? 'is-gold' : 'is-rose'
            }`}
          >
            {viewState === 'settlement_pending' || viewState === 'unpaid' ? (
              <Clock size={34} />
            ) : (
              <ShieldAlert size={34} />
            )}
          </div>
          <h1 className="cluv-title-card cluv-m-0 cluv-mb-2">{nonPaidHeading}</h1>
          <p className="cluv-body cluv-text-muted cluv-m-0 cluv-mb-5 cluv-max-w-md">{nonPaidBody}</p>
          {statusError && viewState === 'settlement_pending' && (
            <Alert variant="warning" className="cluv-w-full cluv-mb-4 cluv-text-left">
              {statusError}
            </Alert>
          )}
          <div className="cluv-flex-col cluv-gap-2 cluv-w-full">
            {(viewState === 'settlement_pending' || viewState === 'error') && validRef && (
              <Button variant="primary" size="md" block iconLeft={<RefreshCw size={16} />} onClick={() => void verifyPayment()}>
                Cek Ulang Status Pembayaran
              </Button>
            )}
            {viewState === 'unpaid' && (
              <Button variant="primary" size="md" block to={`/checkout/${encodeURIComponent(invoice?.merchant_ref || validRef || '')}`}>
                Lanjutkan Pembayaran
              </Button>
            )}
            {(viewState === 'terminal' || viewState === 'not_found') && (
              <Button variant="primary" size="md" block to="/paket">
                Lihat Pilihan Paket Akses
              </Button>
            )}
            <Button variant="outline" size="md" block to="/transactions">
              Buka Riwayat Tagihan
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
