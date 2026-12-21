import { Alert, ConfirmDialog } from '@/components/ui'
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
  const providerName = deposit ? deposit.providerMeta?.name || deposit.provider_id.toUpperCase() : ''

  return (
    <ConfirmDialog
      open={Boolean(deposit)}
      onClose={() => {
        if (!isDeleting) onClose()
      }}
      onConfirm={onConfirm}
      variant="danger"
      title="Hapus Catatan Deposit"
      description={`Apakah Anda yakin ingin menghapus catatan deposit untuk vendor “${providerName}”?`}
      confirmLabel="Hapus Deposit"
      cancelLabel="Batal"
      loading={isDeleting}
    >
      {deposit && (
        <div className="fin-form-stack">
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
            serta kurs rata-rata pembukuan.
          </Alert>
        </div>
      )}
    </ConfirmDialog>
  )
}
