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
    <div className="space-y-4 rounded-2xl border border-brand-line/70 bg-brand-soft/35 p-4 text-center sm:p-5">
      <div className="flex items-center justify-center gap-2 text-primary">
        {isQris ? (
          <QrCode className="h-5 w-5" aria-hidden="true" />
        ) : isRetail ? (
          <Store className="h-5 w-5" aria-hidden="true" />
        ) : (
          <CreditCard className="h-5 w-5" aria-hidden="true" />
        )}
        <h2 className="text-sm font-bold sm:text-base">Metode Pembayaran: {method}</h2>
      </div>

      {isQris ? (
        <div className="flex flex-col items-center gap-3">
          {safeQrUrl ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm">
              <img
                src={safeQrUrl}
                alt="Kode QRIS Pembayaran"
                className="mx-auto h-56 w-56 object-contain sm:h-64 sm:w-64"
              />
            </div>
          ) : (
            <Alert variant="info" className="text-left">
              Gambar QRIS belum tersedia langsung. Buka halaman resmi Tripay di bawah atau klik Cek
              Status Pembayaran untuk memuat ulang.
            </Alert>
          )}
          <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
            Scan QR Code menggunakan GoPay, OVO, ShopeePay, Dana, LinkAja, atau Mobile Banking.
          </p>
        </div>
      ) : payCode ? (
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">
            {isRetail ? 'Kode Pembayaran Minimarket:' : 'Nomor Virtual Account:'}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
            <span className="font-mono text-lg font-extrabold tracking-wider text-foreground tabular-nums">
              {payCode}
            </span>
            <Button
              variant="outline"
              size="sm"
              iconLeft={
                copyState === 'copied' ? (
                  <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
              onClick={() => void handleCopyCode(payCode)}
              aria-label="Salin kode pembayaran"
            >
              {copyState === 'copied' ? 'Tersalin' : 'Salin'}
            </Button>
          </div>
          {copyState === 'failed' && (
            <span className="text-xs text-destructive" role="status" aria-live="polite">
              Gagal menyalin otomatis. Salin kode di atas secara manual.
            </span>
          )}
          <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">
            {isRetail
              ? 'Tunjukkan kode pembayaran di atas ke kasir gerai retail terdekat sebelum batas waktu habis.'
              : 'Masukkan nomor Virtual Account di atas pada menu transfer Bank / Virtual Account.'}
          </p>
        </div>
      ) : (
        <Alert variant="info" className="text-left">
          Nomor kode bayar belum dikirim dari gateway. Klik <strong>Cek Status Pembayaran</strong>{' '}
          atau selesaikan lewat halaman resmi Tripay di bawah.
        </Alert>
      )}

      {instructions.length > 0 && instructions[0]?.steps && (
        <div className="border-t border-border/70 pt-4 text-left">
          <span className="mb-1.5 block text-xs font-bold text-foreground">
            {instructions[0].title || 'Langkah Pembayaran'}:
          </span>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
            {instructions[0].steps.slice(0, 4).map((step, sIdx) => (
              <li key={sIdx}>{step}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
