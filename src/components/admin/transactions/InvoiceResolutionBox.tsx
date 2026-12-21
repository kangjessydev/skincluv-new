import { useId } from 'react'
import { AlertTriangle, RefreshCw, ShieldCheck, Zap } from 'lucide-react'
import { Alert } from '@/components/ui'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import type { ActionNotice, AdminInvoiceRecord } from './types'

interface InvoiceResolutionBoxProps {
  invoice: AdminInvoiceRecord
  actionNotice: ActionNotice | null
  showSettleConfirm: boolean
  settleNotes: string
  isSyncingTripay: boolean
  isSubmittingSettle: boolean
  onSyncTripay: () => void
  onToggleSettleConfirm: () => void
  onSettleNotesChange: (val: string) => void
  onCancelSettleConfirm: () => void
  onSubmitManualSettle: () => void
}

export function InvoiceResolutionBox({
  invoice,
  actionNotice,
  showSettleConfirm,
  settleNotes,
  isSyncingTripay,
  isSubmittingSettle,
  onSyncTripay,
  onToggleSettleConfirm,
  onSettleNotesChange,
  onCancelSettleConfirm,
  onSubmitManualSettle,
}: InvoiceResolutionBoxProps) {
  const notesFieldId = useId()

  if (invoice.status === 'PAID') {
    return (
      <div className="admin-settlement-box is-paid">
        <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
          <ShieldCheck size={18} className="cluv-text-teal" />
          <span className="admin-settlement-title">Transaksi Terverifikasi Lunas</span>
        </div>
        <div className="admin-settlement-sub cluv-tabular-nums">
          Metode Settle: <strong>{invoice.settlement_type || 'GATEWAY_WEBHOOK'}</strong>
          {invoice.paid_at ? ` · ${formatWibBriefDate(invoice.paid_at)}` : ''}
        </div>
        {invoice.admin_notes && (
          <div className="admin-note-quote">
            <strong>Catatan Admin:</strong> {invoice.admin_notes}
          </div>
        )}
      </div>
    )
  }

  if (invoice.status !== 'UNPAID') {
    return (
      <div className="admin-settlement-box is-terminal">
        <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
          <AlertTriangle size={18} className="cluv-text-muted" />
          <span className="admin-settlement-title">
            Status Terminal ({invoice.status})
          </span>
        </div>
        <p className="admin-settlement-sub cluv-m-0">
          Tagihan berstatus {invoice.status} bersifat final dan tidak dapat diaktivasi manual. Bila
          pengguna tetap menyelesaikan pembayaran transfer manual di luar tagihan ini, terbitkan
          paket baru melalui tombol &ldquo;Aktifkan Paket Manual&rdquo;.
        </p>
      </div>
    )
  }

  const notesValid = settleNotes.trim().length >= 3

  return (
    <div className="admin-settlement-box is-pending">
      <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
        <AlertTriangle size={18} className="cluv-text-gold" />
        <span className="admin-settlement-title">Resolusi Tagihan Menunggu Pembayaran</span>
      </div>
      <p className="admin-settlement-sub cluv-mb-3">
        Sinkronkan status ke server Tripay bila webhook tertunda, atau lakukan aktivasi manual
        setelah verifikasi bukti transfer.
      </p>

      {actionNotice && (
        <div className="cluv-mb-3">
          <Alert
            variant={
              actionNotice.type === 'success'
                ? 'success'
                : actionNotice.type === 'error'
                  ? 'danger'
                  : 'info'
            }
            compact
          >
            {actionNotice.text}
          </Alert>
        </div>
      )}

      <div className="cluv-btn-group">
        <button
          type="button"
          className="cluv-btn is-outline is-sm"
          onClick={onSyncTripay}
          disabled={isSyncingTripay || isSubmittingSettle}
        >
          <RefreshCw size={14} className={isSyncingTripay ? 'cluv-animate-spin' : ''} />
          <span>{isSyncingTripay ? 'Menghubungi Tripay...' : 'Sinkronkan ke Tripay'}</span>
        </button>

        <button
          type="button"
          className="cluv-btn is-primary is-sm"
          onClick={onToggleSettleConfirm}
          disabled={isSyncingTripay || isSubmittingSettle}
        >
          <Zap size={14} />
          <span>Aktivasi Manual</span>
        </button>
      </div>

      {showSettleConfirm && (
        <div className="admin-settle-confirm-box">
          <span className="admin-settlement-title cluv-mb-1">Konfirmasi Settle Manual:</span>
          <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-mb-3">
            Tindakan ini mengaktifkan paket akses 30 hari <strong>{invoice.plan}</strong> dan
            menandai tagihan sebagai LUNAS.
          </p>

          <label htmlFor={notesFieldId} className="admin-field-label">
            Catatan Verifikasi / Referensi Transfer (Wajib min. 3 karakter):
          </label>
          <input
            id={notesFieldId}
            type="text"
            className="cluv-input"
            placeholder="Contoh: Mutasi BCA a.n. pelanggan sudah terverifikasi"
            value={settleNotes}
            onChange={(e) => onSettleNotesChange(e.target.value)}
            disabled={isSubmittingSettle}
          />

          <div className="cluv-btn-group is-right cluv-mt-3">
            <button
              type="button"
              className="cluv-btn is-secondary is-sm"
              onClick={onCancelSettleConfirm}
              disabled={isSubmittingSettle}
            >
              Batal
            </button>
            <button
              type="button"
              className="cluv-btn is-primary is-sm"
              onClick={onSubmitManualSettle}
              disabled={isSubmittingSettle || !notesValid}
            >
              {isSubmittingSettle ? 'Memproses...' : 'Ya, Aktifkan Pass'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
