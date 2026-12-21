// src/components/ledger/InvoiceDetailSheet.tsx
// BottomSheet rincian tagihan & aksi Bayar / Cek Status (0 inline styles statis).

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Receipt,
  RefreshCw,
} from 'lucide-react'
import { Alert, Badge, BottomSheet, Button, Card } from '@/components/ui'
import type { InvoiceRecord } from '@/utils/tripayHelpers'
import {
  getInvoiceAmounts,
  getInvoiceEffectiveStatus,
  getInvoicePlanTitle,
  getInvoiceStatusMeta,
} from '@/utils/invoiceHistoryHelpers'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'

interface InvoiceDetailSheetProps {
  invoice: InvoiceRecord | null
  isSettlementPending: boolean
  checkingStatus: boolean
  onClose: () => void
  onCopyRef: (refText: string) => void
  onCheckStatus: (invoice: InvoiceRecord) => void
}

export function InvoiceDetailSheet({
  invoice,
  isSettlementPending,
  checkingStatus,
  onClose,
  onCopyRef,
  onCheckStatus,
}: InvoiceDetailSheetProps) {
  const effectiveStatus = invoice
    ? getInvoiceEffectiveStatus(invoice, isSettlementPending)
    : 'EXPIRED'
  const meta = getInvoiceStatusMeta(effectiveStatus)
  const amounts = invoice
    ? getInvoiceAmounts(invoice)
    : { primaryAmount: 0, baseAmount: 0, feeAmount: 0 }

  return (
    <BottomSheet
      isOpen={Boolean(invoice)}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-brand-soft text-primary">
            <Receipt className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Rincian Tagihan</span>
        </span>
      }
    >
      {invoice && (
        <div className="flex flex-col gap-4 pt-1">
          <Card size="sm" className="flex flex-col items-center gap-1.5 text-center">
            <span className="text-xs text-muted-foreground">Total Pembayaran</span>
            <div className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {formatIdrCurrency(amounts.primaryAmount)}
            </div>
            <div className="pt-1">
              <Badge
                variant={meta.badgeVariant}
                icon={
                  effectiveStatus === 'PAID' ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : effectiveStatus === 'UNPAID' || effectiveStatus === 'SETTLEMENT_PENDING' ? (
                    <Clock className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  )
                }
              >
                {meta.heroLabel}
              </Badge>
            </div>
          </Card>

          {effectiveStatus === 'SETTLEMENT_PENDING' && (
            <Alert variant="warning" compact>
              Dana sudah terdeteksi oleh gateway, namun aktivasi paket sedang diproses. Jangan
              melakukan pembayaran ulang dan gunakan tombol Cek Status Aktivasi di bawah.
            </Alert>
          )}

          <div className="divide-y divide-border/70 rounded-2xl border border-border bg-muted/30 px-4">
            <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Paket Layanan</span>
              <span className="text-right font-semibold text-foreground">
                {getInvoicePlanTitle(invoice.plan)}
              </span>
            </div>

            {amounts.feeAmount > 0 && (
              <>
                <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
                  <span className="text-muted-foreground">Harga Paket</span>
                  <span className="text-right font-semibold text-foreground tabular-nums">
                    {formatIdrCurrency(amounts.baseAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
                  <span className="text-muted-foreground">Biaya Layanan Gateway</span>
                  <span className="text-right font-semibold text-foreground tabular-nums">
                    {formatIdrCurrency(amounts.feeAmount)}
                  </span>
                </div>
              </>
            )}

            <div className="space-y-1.5 py-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Nomor Referensi</span>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<Copy className="h-3 w-3" aria-hidden="true" />}
                  onClick={() => onCopyRef(invoice.merchant_ref)}
                  title="Salin Nomor Referensi"
                  aria-label="Salin Nomor Referensi"
                >
                  Salin
                </Button>
              </div>
              <span className="block break-all rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                {invoice.merchant_ref}
              </span>
            </div>

            {invoice.reference && invoice.reference !== invoice.merchant_ref && (
              <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
                <span className="text-muted-foreground">Referensi Gateway</span>
                <span className="text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                  {invoice.reference}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Waktu Transaksi</span>
              <span className="text-right font-semibold text-foreground tabular-nums">
                {formatWibBriefDate(invoice.created_at)}
              </span>
            </div>

            {invoice.paid_at && (
              <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
                <span className="text-muted-foreground">Waktu Pembayaran</span>
                <span className="text-right font-semibold text-foreground tabular-nums">
                  {formatWibBriefDate(invoice.paid_at)}
                </span>
              </div>
            )}

            {effectiveStatus === 'UNPAID' && invoice.expired_at && (
              <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
                <span className="text-muted-foreground">Batas Pembayaran</span>
                <span className="text-right font-semibold text-gold tabular-nums">
                  {formatWibBriefDate(invoice.expired_at)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {effectiveStatus === 'UNPAID' && (
              <>
                <Button
                  variant="primary"
                  iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
                  to={`/checkout/${encodeURIComponent(invoice.merchant_ref)}`}
                  block
                >
                  Bayar Sekarang
                </Button>
                <Button
                  variant="outline"
                  iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                  loading={checkingStatus}
                  disabled={checkingStatus}
                  onClick={() => onCheckStatus(invoice)}
                  block
                >
                  Cek Status Pembayaran
                </Button>
              </>
            )}

            {effectiveStatus === 'SETTLEMENT_PENDING' && (
              <Button
                variant="primary"
                iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                loading={checkingStatus}
                disabled={checkingStatus}
                onClick={() => onCheckStatus(invoice)}
                block
              >
                Cek Status Aktivasi
              </Button>
            )}

            {(effectiveStatus === 'EXPIRED' || effectiveStatus === 'FAILED') && (
              <Button variant="primary" to="/paket" block>
                Pilih Paket Akses Baru
              </Button>
            )}

            <Button variant="outline" onClick={onClose} block>
              Tutup
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  )
}
