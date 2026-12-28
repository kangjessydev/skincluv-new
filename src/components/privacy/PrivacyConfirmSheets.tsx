// src/components/privacy/PrivacyConfirmSheets.tsx
// ConfirmDialog bahaya untuk pemusnahan akun permanen UU PDP (controlled email match case-insensitive & anti-bypass).

import { Alert, ConfirmDialog, Field, Input } from '@/components/ui'
import { getDeleteConfirmationTarget } from '@/lib/privacyActions'

interface PrivacyConfirmSheetsProps {
  userEmail: string | null | undefined
  showDeleteAccountModal: boolean
  isDeletingAccount: boolean
  confirmationInput: string
  deleteError: string | null
  onConfirmationChange: (val: string) => void
  onCloseDeleteAccount: () => void
  onConfirmDeleteAccount: () => void
}

export function PrivacyConfirmSheets({
  userEmail,
  showDeleteAccountModal,
  isDeletingAccount,
  confirmationInput,
  deleteError,
  onConfirmationChange,
  onCloseDeleteAccount,
  onConfirmDeleteAccount,
}: PrivacyConfirmSheetsProps) {
  const target = getDeleteConfirmationTarget(userEmail)
  const cleanInput = confirmationInput.trim().toLowerCase()
  const isConfirmationValid = cleanInput.length > 0 && cleanInput === target.expected

  return (
    <ConfirmDialog
      open={showDeleteAccountModal}
      onClose={() => !isDeletingAccount && onCloseDeleteAccount()}
      onConfirm={onConfirmDeleteAccount}
      variant="danger"
      title="Pemusnahan Akun Permanen"
      description={
        <>
          Anda hendak menghapus akun{' '}
          <strong>{target.isEmailMode ? target.displayLabel : 'Skincluv'}</strong>. Seluruh data
          akun, konfigurasi Hosted Brand Widget, sisa kuota paket aktif, serta berkas historis
          tersimpan akan <strong>dihapus permanen dan tidak dapat dipulihkan</strong>.
        </>
      }
      confirmLabel="Hapus Akun Permanen"
      loading={isDeletingAccount}
      disabled={!isConfirmationValid}
    >
      <div className="flex flex-col gap-3">
        {deleteError && (
          <Alert variant="danger" compact>
            {deleteError}
          </Alert>
        )}

        <Field
          id="confirm-delete-account"
          label={
            target.isEmailMode
              ? `Ketik email akun Anda (${target.displayLabel}) untuk konfirmasi`
              : `Ketik ${target.displayLabel} persis untuk konfirmasi`
          }
          required
        >
          <Input
            id="confirm-delete-account"
            type={target.isEmailMode ? 'email' : 'text'}
            placeholder={target.displayLabel}
            value={confirmationInput}
            onChange={(e) => onConfirmationChange(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={isDeletingAccount}
          />
        </Field>
      </div>
    </ConfirmDialog>
  )
}
