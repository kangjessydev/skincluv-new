// src/components/checkout/CheckoutPaymentInstructionsBox.tsx
// UNPAID QRIS, Virtual Account & Retail pay code + step instructions box (safe Tripay URLs only).

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, CreditCard, QrCode, Store } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import {
  copyTextSafely,
  parseTripayInstructions,
  type SafeTripayDetail,
} from '@/utils/tripayHelpers'

export interface CheckoutPaymentInstructionsBoxProps {
  method: string
  isQris: boolean
  isRetail: boolean
  safeQrUrl: string | null
  payCode: string | null
  tripayDetail: SafeTripayDetail | null
}

export function CheckoutPaymentInstructionsBox({
  method,
  isQris,
  isRetail,
  safeQrUrl,
  payCode,
  tripayDetail,
}: CheckoutPaymentInstructionsBoxProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const instructions = parseTripayInstructions(tripayDetail?.instructions)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleCopyCode = async (value: string) => {
    const ok = await copyTextSafely(value)
    setCopyState(ok ? 'copied' : 'failed')
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopyState('idle'), 2200)
  }

  return (
    <div className="cluv-summary-box cluv-text-center cluv-mb-5">
      <div className="cluv-flex-row cluv-items-center cluv-justify-center cluv-gap-2 cluv-text-teal cluv-mb-4">
        {isQris ? <QrCode size={20} /> : isRetail ? <Store size={20} /> : <CreditCard size={20} />}
        <h2 className="cluv-title-card cluv-text-teal cluv-m-0">Metode Pembayaran: {method}</h2>
      </div>

      {isQris ? (
        <div className="cluv-flex-col cluv-items-center cluv-gap-3">
          {safeQrUrl ? (
            <div className="cluv-qr-box">
              <img src={safeQrUrl} alt="Kode QRIS Pembayaran" className="cluv-qr-img" />
            </div>
          ) : (
            <Alert variant="info" className="cluv-text-left">
              Gambar QRIS belum tersedia langsung. Buka halaman resmi Tripay di bawah atau klik Cek
              Status Pembayaran untuk memuat ulang.
            </Alert>
          )}
          <p className="cluv-caption cluv-text-muted cluv-max-w-md cluv-mx-auto cluv-m-0">
            Scan QR Code menggunakan GoPay, OVO, ShopeePay, Dana, LinkAja, atau Mobile Banking.
          </p>
        </div>
      ) : payCode ? (
        <div className="cluv-flex-col cluv-items-center cluv-gap-2">
          <span className="cluv-caption cluv-text-muted cluv-font-bold">
            {isRetail ? 'Kode Pembayaran Minimarket:' : 'Nomor Virtual Account:'}
          </span>
          <div className="cluv-code-box">
            <span className="cluv-code-val cluv-font-mono cluv-tabular-nums">{payCode}</span>
            <Button
              variant="outline"
              size="sm"
              iconLeft={
                copyState === 'copied' ? (
                  <Check size={14} className="cluv-text-teal" />
                ) : (
                  <Copy size={14} />
                )
              }
              onClick={() => void handleCopyCode(payCode)}
              aria-label="Salin kode pembayaran"
            >
              {copyState === 'copied' ? 'Tersalin' : 'Salin'}
            </Button>
          </div>
          {copyState === 'failed' && (
            <span className="cluv-micro cluv-text-danger" role="status" aria-live="polite">
              Gagal menyalin otomatis. Salin kode di atas secara manual.
            </span>
          )}
          <p className="cluv-micro cluv-text-muted cluv-max-w-sm cluv-mx-auto cluv-mt-1 cluv-m-0">
            {isRetail
              ? 'Tunjukkan kode pembayaran di atas ke kasir gerai retail terdekat sebelum batas waktu habis.'
              : 'Masukkan nomor Virtual Account di atas pada menu transfer Bank / Virtual Account.'}
          </p>
        </div>
      ) : (
        <Alert variant="info" className="cluv-text-left">
          Nomor kode bayar belum dikirim dari gateway. Klik <strong>Cek Status Pembayaran</strong>{' '}
          atau selesaikan lewat halaman resmi Tripay di bawah.
        </Alert>
      )}

      {instructions.length > 0 && instructions[0]?.steps && (
        <div className="cluv-mt-4 cluv-pt-4 cluv-border-t cluv-text-left">
          <span className="cluv-caption cluv-font-bold cluv-text-dark cluv-block cluv-mb-1">
            {instructions[0].title || 'Langkah Pembayaran'}:
          </span>
          <ul className="cluv-list-bullet cluv-micro cluv-text-muted">
            {instructions[0].steps.slice(0, 4).map((step, sIdx) => (
              <li key={sIdx}>{step}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
