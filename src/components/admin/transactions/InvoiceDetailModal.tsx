import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, CreditCard } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { isSafeTripayUrl } from '@/utils/tripayHelpers'
import { InvoiceResolutionBox } from './InvoiceResolutionBox'
import {
  getInvoiceStatusBadgeMeta,
  getSettlementLabelMeta,
  type ActionNotice,
  type AdminInvoiceRecord,
} from './types'

interface InvoiceDetailModalProps {
  invoice: AdminInvoiceRecord | null
  actionNotice: ActionNotice | null
  showSettleConfirm: boolean
  settleNotes: string
  isSyncingTripay: boolean
  isSubmittingSettle: boolean
  onClose: () => void
  onSyncTripay: () => void
  onToggleSettleConfirm: () => void
  onSettleNotesChange: (val: string) => void
  onCancelSettleConfirm: () => void
  onSubmitManualSettle: () => void
}

export function InvoiceDetailModal({
  invoice,
  actionNotice,
  showSettleConfirm,
  settleNotes,
  isSyncingTripay,
  isSubmittingSettle,
  onClose,
  onSyncTripay,
  onToggleSettleConfirm,
  onSettleNotesChange,
  onCancelSettleConfirm,
  onSubmitManualSettle,
}: InvoiceDetailModalProps) {
  const [copiedText, setCopiedText] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setCopiedText(false)
  }, [invoice?.id])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const badgeMeta = invoice ? getInvoiceStatusBadgeMeta(invoice.status) : null
  const settleMeta =
    invoice && invoice.status === 'PAID' && invoice.settlement_type
      ? getSettlementLabelMeta(invoice.settlement_type)
      : null
  const isBusy = isSyncingTripay || isSubmittingSettle
  const isDeletedUser = invoice ? invoice.user_id === null : false
  const safeCheckoutUrl =
    invoice && isSafeTripayUrl(invoice.checkout_url) ? invoice.checkout_url : null

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedText(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedText(false), 2000)
    } catch {
      setCopiedText(false)
    }
  }

  return (
    <Modal
      open={Boolean(invoice)}
      onClose={() => {
        if (!isBusy) onClose()
      }}
      closeOnOutsideClick={!isBusy}
      size="lg"
      title={
        <span className="admin-modal-header-title">
          <CreditCard size={18} className="cluv-text-teal" aria-hidden="true" />
          <span>Detail Tagihan Transaksi</span>
        </span>
      }
      footer={
        <Button variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
          Tutup
        </Button>
      }
    >
      {invoice && badgeMeta && (
        <div className="cluv-flex-col cluv-gap-4">
          <div className="admin-modal-hero-box">
            <div className="admin-modal-hero-top">
              <span className="admin-meta-label">Status Invoice</span>
              <div className="cluv-flex cluv-items-center cluv-gap-2">
                <span className={`admin-status-badge ${badgeMeta.className}`}>
                  {badgeMeta.label}
                </span>
                {settleMeta && (
                  <span className={`admin-settle-badge ${settleMeta.className}`}>
                    {settleMeta.longLabel}
                  </span>
                )}
              </div>
            </div>
            <div>
              <span className="cluv-caption cluv-text-muted">Total Tagihan:</span>
              <div className="admin-amount-hero cluv-tabular-nums">
                {formatIdrCurrency(invoice.total_amount_idr ?? invoice.amount_idr)}
              </div>
            </div>
          </div>

          <InvoiceResolutionBox
            invoice={invoice}
            actionNotice={actionNotice}
            showSettleConfirm={showSettleConfirm}
            settleNotes={settleNotes}
            isSyncingTripay={isSyncingTripay}
            isSubmittingSettle={isSubmittingSettle}
            onSyncTripay={onSyncTripay}
            onToggleSettleConfirm={onToggleSettleConfirm}
            onSettleNotesChange={onSettleNotesChange}
            onCancelSettleConfirm={onCancelSettleConfirm}
            onSubmitManualSettle={onSubmitManualSettle}
          />

          <div className="admin-detail-grid">
            <div className="admin-detail-item">
              <span className="admin-meta-label">Merchant Ref (Invoice ID):</span>
              <div className="cluv-flex cluv-items-center cluv-gap-1">
                <span className="admin-mono">{invoice.merchant_ref}</span>
                <button
                  type="button"
                  className="cluv-btn is-ghost is-sm admin-tx-copy-btn"
                  onClick={() => void handleCopy(invoice.merchant_ref)}
                  title="Salin Merchant Ref"
                  aria-label="Salin Merchant Ref"
                >
                  {copiedText ? (
                    <Check size={13} className="cluv-text-teal" aria-hidden="true" />
                  ) : (
                    <Copy size={13} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Tripay Ref:</span>
              <span className="admin-mono">{invoice.reference || '-'}</span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Nama Pelanggan:</span>
              <span className="admin-user-name">
                {isDeletedUser ? 'Akun Dihapus (UU PDP)' : invoice.customerProfile?.full_name || '-'}
              </span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Username:</span>
              <span className="admin-td-muted">
                {isDeletedUser ? '@deleted' : `@${invoice.customerProfile?.username || '-'}`}
              </span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Paket Akses:</span>
              <span className="admin-tx-plan-highlight">{invoice.plan}</span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Waktu Dibuat:</span>
              <span className="cluv-body cluv-tabular-nums">
                {formatWibBriefDate(invoice.created_at)}
              </span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">Terakhir Diperbarui:</span>
              <span className="cluv-body cluv-tabular-nums">
                {formatWibBriefDate(invoice.updated_at)}
              </span>
            </div>

            <div className="admin-detail-item">
              <span className="admin-meta-label">User UID:</span>
              <span className="admin-mono-xs">{invoice.user_id || 'NULL (Akun Dihapus)'}</span>
            </div>
          </div>

          {safeCheckoutUrl && invoice.status === 'UNPAID' && (
            <Button
              href={safeCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="sm"
              block
              iconLeft={<ArrowUpRight size={14} aria-hidden="true" />}
            >
              Buka Halaman Checkout Tripay
            </Button>
          )}
        </div>
      )}
    </Modal>
  )
}
