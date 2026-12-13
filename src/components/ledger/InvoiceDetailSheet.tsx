// src/components/ledger/InvoiceDetailSheet.tsx
// BottomSheet rincian tagihan & aksi Bayar / Cek Status (0 inline styles statis, 0 kelas CSS mati).

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Receipt,
  RefreshCw,
} from 'lucide-react'
import { Alert, Badge, BottomSheet, Button } from '@/components/ui'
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
        <div className="cluv-flex-row cluv-items-center cluv-gap-2.5">
          <div className="cluv-card-icon-wrap is-sm is-teal">
            <Receipt size={18} />
          </div>
          <span className="cluv-title-card is-sm cluv-m-0">Rincian Tagihan</span>
        </div>
      }
    >
      {invoice && (
        <div className="cluv-flex-col cluv-gap-4 cluv-pt-2">
          <div className="cluv-card cluv-text-center cluv-py-4 cluv-items-center cluv-gap-1">
            <span className="cluv-caption cluv-text-muted">Total Pembayaran</span>
            <div className="cluv-receipt-hero-amount cluv-text-dark">
              {formatIdrCurrency(amounts.primaryAmount)}
            </div>
            <div className="cluv-mt-1">
              <Badge
                variant={meta.badgeVariant}
                icon={
                  effectiveStatus === 'PAID' ? (
                    <CheckCircle2 size={12} />
                  ) : effectiveStatus === 'UNPAID' || effectiveStatus === 'SETTLEMENT_PENDING' ? (
                    <Clock size={12} />
                  ) : (
                    <AlertCircle size={12} />
                  )
                }
              >
                {meta.heroLabel}
              </Badge>
            </div>
          </div>

          {effectiveStatus === 'SETTLEMENT_PENDING' && (
            <Alert variant="warning" compact>
              Dana sudah terdeteksi oleh gateway, namun aktivasi paket sedang diproses. Jangan
              melakukan pembayaran ulang dan gunakan tombol Cek Status Aktivasi di bawah.
            </Alert>
          )}

          <div className="cluv-receipt-box">
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Paket Layanan</span>
              <span className="cluv-receipt-val">{getInvoicePlanTitle(invoice.plan)}</span>
            </div>

            {amounts.feeAmount > 0 && (
              <>
                <div className="cluv-receipt-row">
                  <span className="cluv-receipt-label">Harga Paket</span>
                  <span className="cluv-receipt-val cluv-tabular-nums">
                    {formatIdrCurrency(amounts.baseAmount)}
                  </span>
                </div>
                <div className="cluv-receipt-row">
                  <span className="cluv-receipt-label">Biaya Layanan Gateway</span>
                  <span className="cluv-receipt-val cluv-tabular-nums">
                    {formatIdrCurrency(amounts.feeAmount)}
                  </span>
                </div>
              </>
            )}

            <div className="cluv-receipt-stacked">
              <div className="cluv-flex-row cluv-items-center cluv-justify-between">
                <span className="cluv-receipt-label">Nomor Referensi</span>
                <button
                  type="button"
                  onClick={() => onCopyRef(invoice.merchant_ref)}
                  className="cluv-btn is-outline cluv-receipt-copy-btn"
                  title="Salin Nomor Referensi"
                  aria-label="Salin Nomor Referensi"
                >
                  <Copy size={11} />
                  <span>Salin</span>
                </button>
              </div>
              <span className="cluv-receipt-code">{invoice.merchant_ref}</span>
            </div>

            {invoice.reference && invoice.reference !== invoice.merchant_ref && (
              <div className="cluv-receipt-row">
                <span className="cluv-receipt-label">Referensi Gateway</span>
                <span className="cluv-receipt-val cluv-font-mono cluv-tabular-nums">
                  {invoice.reference}
                </span>
              </div>
            )}

            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Waktu Transaksi</span>
              <span className="cluv-receipt-val cluv-tabular-nums">
                {formatWibBriefDate(invoice.created_at)}
              </span>
            </div>

            {invoice.paid_at && (
              <div className="cluv-receipt-row">
                <span className="cluv-receipt-label">Waktu Pembayaran</span>
                <span className="cluv-receipt-val cluv-tabular-nums">
                  {formatWibBriefDate(invoice.paid_at)}
                </span>
              </div>
            )}

            {effectiveStatus === 'UNPAID' && invoice.expired_at && (
              <div className="cluv-receipt-row">
                <span className="cluv-receipt-label">Batas Pembayaran</span>
                <span className="cluv-receipt-val cluv-text-gold cluv-tabular-nums">
                  {formatWibBriefDate(invoice.expired_at)}
                </span>
              </div>
            )}
          </div>

          <div className="cluv-flex-col cluv-gap-2 cluv-mt-2">
            {effectiveStatus === 'UNPAID' && (
              <>
                <Button
                  variant="primary"
                  iconRight={<ExternalLink size={14} />}
                  to={`/checkout/${encodeURIComponent(invoice.merchant_ref)}`}
                  block
                >
                  Bayar Sekarang
                </Button>
                <Button
                  variant="outline"
                  iconLeft={<RefreshCw size={14} />}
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
                iconLeft={<RefreshCw size={14} />}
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
