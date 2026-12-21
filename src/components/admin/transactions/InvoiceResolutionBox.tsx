import { useId } from 'react'
import { AlertTriangle, RefreshCw, ShieldCheck, Zap } from 'lucide-react'
import { Alert, Button, Field, Input } from '@/components/ui'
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
      <div className="rounded-xl border border-brand-line bg-brand-soft/60 p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-brand-foreground">
          <ShieldCheck className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold text-foreground">Transaksi Terverifikasi Lunas</span>
        </div>
        <div className="text-xs text-muted-foreground tabular-nums">
          Metode Settle:{' '}
          <strong className="font-semibold text-foreground">
            {invoice.settlement_type || 'GATEWAY_WEBHOOK'}
          </strong>
          {invoice.paid_at ? ` · ${formatWibBriefDate(invoice.paid_at)}` : ''}
        </div>
        {invoice.admin_notes && (
          <div className="mt-2 rounded-lg border border-brand-line/70 bg-card px-3 py-2 text-xs text-foreground">
            <strong>Catatan Admin:</strong> {invoice.admin_notes}
          </div>
        )}
      </div>
    )
  }

  if (invoice.status !== 'UNPAID') {
    return (
      <div className="rounded-xl border border-border bg-muted/60 p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-muted-foreground">
          <AlertTriangle className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold text-foreground">
            Status Terminal ({invoice.status})
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Tagihan berstatus {invoice.status} bersifat final dan tidak dapat diaktivasi manual. Bila
          pengguna tetap menyelesaikan pembayaran transfer manual di luar tagihan ini, terbitkan
          paket baru melalui tombol &ldquo;Aktifkan Paket Manual&rdquo;.
        </p>
      </div>
    )
  }

  const notesValid = settleNotes.trim().length >= 3

  return (
    <div className="rounded-xl border border-gold-line bg-gold-soft/70 p-4 space-y-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-gold">
          <AlertTriangle className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold text-foreground">
            Resolusi Tagihan Menunggu Pembayaran
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Sinkronkan status ke server Tripay bila webhook tertunda, atau lakukan aktivasi manual
          setelah verifikasi bukti transfer.
        </p>
      </div>

      {actionNotice && (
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
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onSyncTripay}
          disabled={isSyncingTripay || isSubmittingSettle}
          loading={isSyncingTripay}
          iconLeft={!isSyncingTripay ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
        >
          {isSyncingTripay ? 'Menghubungi Tripay...' : 'Sinkronkan ke Tripay'}
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={onToggleSettleConfirm}
          disabled={isSyncingTripay || isSubmittingSettle}
          iconLeft={<Zap className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Aktivasi Manual
        </Button>
      </div>

      {showSettleConfirm && (
        <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
          <div>
            <span className="block text-sm font-bold text-foreground">
              Konfirmasi Settle Manual
            </span>
            <p className="mt-1 text-xs text-muted-foreground">
              Tindakan ini mengaktifkan paket akses 30 hari{' '}
              <strong className="text-foreground">{invoice.plan}</strong> dan menandai tagihan
              sebagai LUNAS.
            </p>
          </div>

          <Field
            id={notesFieldId}
            label="Catatan Verifikasi / Referensi Transfer (Wajib min. 3 karakter)"
            required
          >
            <Input
              id={notesFieldId}
              type="text"
              placeholder="Contoh: Mutasi BCA a.n. pelanggan sudah terverifikasi"
              value={settleNotes}
              onChange={(e) => onSettleNotesChange(e.target.value)}
              disabled={isSubmittingSettle}
            />
          </Field>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onCancelSettleConfirm}
              disabled={isSubmittingSettle}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={onSubmitManualSettle}
              loading={isSubmittingSettle}
              disabled={!notesValid}
            >
              Ya, Aktifkan Paket
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
