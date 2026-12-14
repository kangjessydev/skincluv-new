import { useId } from 'react'
import { RefreshCw, Trash2, X } from 'lucide-react'
import { Alert } from '@/components/ui'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { formatUsd } from './financialCalculations'
import type { ProviderDepositRecord } from './types'

interface DeleteDepositModalProps {
  deposit: ProviderDepositRecord | null
  isDeleting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteDepositModal({
  deposit,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteDepositModalProps) {
  const titleId = useId()
  if (!deposit) return null

  const providerName = deposit.providerMeta?.name || deposit.provider_id.toUpperCase()

  return (
    <div
      className="cluv-modal-overlay"
      onClick={() => {
        if (!isDeleting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cluv-modal-box is-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <Trash2 size={18} className="cluv-text-rose" aria-hidden="true" />
            <h3 id={titleId} className="cluv-modal-title">
              Hapus Catatan Deposit
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Tutup dialog hapus deposit"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body fin-form-stack">
          <p className="cluv-m-0">
            Apakah Anda yakin ingin menghapus catatan deposit untuk vendor{' '}
            <strong>&ldquo;{providerName}&rdquo;</strong>?
          </p>

          <div className="fin-delete-summary cluv-tabular-nums">
            <div className="fin-delete-row">
              <span>Nominal Kas (IDR):</span>
              <strong>{formatIdrCurrency(Math.round(deposit.amount_paid_idr))}</strong>
            </div>
            <div className="fin-delete-row">
              <span>Kredit Masuk:</span>
              <strong>
                {deposit.credited_amount_usd > 0
                  ? `${formatUsd(deposit.credited_amount_usd)} USD`
                  : `${deposit.credited_tokens.toLocaleString('id-ID')} Token`}
              </strong>
            </div>
            {deposit.invoice_number && (
              <div className="fin-delete-row">
                <span>No. Invoice:</span>
                <span className="admin-mono">{deposit.invoice_number}</span>
              </div>
            )}
            <div className="fin-delete-row">
              <span>Tanggal (WIB):</span>
              <span>{formatWibBriefDate(deposit.deposited_at)}</span>
            </div>
          </div>

          <Alert variant="warning" compact>
            Menghapus catatan ini membatalkan pencatatan kas deposit dan memperbarui saldo prabayar
            serta kurs WAC pembukuan.
          </Alert>
        </div>

        <div className="cluv-modal-footer">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={onClose}
            disabled={isDeleting}
          >
            Batal
          </button>
          <button
            type="button"
            className="cluv-btn is-danger is-sm"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <RefreshCw size={14} className="cluv-animate-spin" aria-hidden="true" />
                <span>Menghapus...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} aria-hidden="true" />
                <span>Hapus Deposit</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
