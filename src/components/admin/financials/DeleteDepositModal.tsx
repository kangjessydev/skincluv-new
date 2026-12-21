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
        <div className="flex flex-col gap-3">
          <div className="space-y-1.5 rounded-xl border border-border bg-muted/50 p-3.5 text-xs tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Nominal Kas (IDR):</span>
              <strong className="font-semibold text-foreground">
                {formatIdrCurrency(Math.round(deposit.amount_paid_idr))}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Kredit Masuk:</span>
              <strong className="font-semibold text-foreground">
                {deposit.credited_amount_usd > 0
                  ? `${formatUsd(deposit.credited_amount_usd)} USD`
                  : `${deposit.credited_tokens.toLocaleString('id-ID')} Token`}
              </strong>
            </div>
            {deposit.invoice_number && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">No. Invoice:</span>
                <span className="font-mono text-foreground">{deposit.invoice_number}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Tanggal (WIB):</span>
              <span className="text-foreground">{formatWibBriefDate(deposit.deposited_at)}</span>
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
