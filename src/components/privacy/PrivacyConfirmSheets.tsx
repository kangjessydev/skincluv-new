// src/components/privacy/PrivacyConfirmSheets.tsx
// Tiga ConfirmDialog bahaya untuk pemusnahan data UU PDP (controlled email match case-insensitive & anti-bypass).

import { Alert, ConfirmDialog, Field, Input } from '@/components/ui'
import { getDeleteConfirmationTarget } from '@/lib/privacyActions'

interface PrivacyConfirmSheetsProps {
  userEmail: string | null | undefined
  showDeleteScansModal: boolean
  isDeletingScans: boolean
  onCloseDeleteScans: () => void
  onConfirmDeleteScans: () => void
  showDeleteIngredientsModal: boolean
  isDeletingIngredients: boolean
  onCloseDeleteIngredients: () => void
  onConfirmDeleteIngredients: () => void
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
  showDeleteScansModal,
  isDeletingScans,
  onCloseDeleteScans,
  onConfirmDeleteScans,
  showDeleteIngredientsModal,
  isDeletingIngredients,
  onCloseDeleteIngredients,
  onConfirmDeleteIngredients,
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
    <>
      <ConfirmDialog
        open={showDeleteScansModal}
        onClose={() => !isDeletingScans && onCloseDeleteScans()}
        onConfirm={onConfirmDeleteScans}
        variant="danger"
        title="Hapus Rekam Jejak Wajah?"
        description="Apakah Anda yakin ingin memusnahkan seluruh foto wajah, riwayat pemindaian, dan profil kulit tersimpan? Tindakan ini tidak dapat dibatalkan. Akun, kuota akses, dan saldo AI Credits Anda tetap utuh."
        confirmLabel="Hapus Data Wajah"
        loading={isDeletingScans}
      />

      <ConfirmDialog
        open={showDeleteIngredientsModal}
        onClose={() => !isDeletingIngredients && onCloseDeleteIngredients()}
        onConfirm={onConfirmDeleteIngredients}
        variant="warning"
        title="Hapus Riwayat Analisis Komposisi?"
        description="Seluruh daftar produk skincare yang pernah Anda pindai akan dihapus dari riwayat akun. Tindakan ini tidak dapat dibatalkan. Saldo AI Credits dan paket akses Anda tidak terpengaruh."
        confirmLabel="Hapus Riwayat Komposisi"
        loading={isDeletingIngredients}
      />

      <ConfirmDialog
        open={showDeleteAccountModal}
        onClose={() => !isDeletingAccount && onCloseDeleteAccount()}
        onConfirm={onConfirmDeleteAccount}
        variant="danger"
        title="Pemusnahan Akun Permanen"
        description={
          <>
            Anda hendak menghapus akun{' '}
            <strong>{target.isEmailMode ? target.displayLabel : 'Skincluv'}</strong>. Seluruh foto
            wajah, hasil pemindaian, percakapan AI, saldo AI Credits, dan kuota akses akan{' '}
            <strong>dihapus permanen dan tidak dapat dipulihkan</strong>.
          </>
        }
        confirmLabel="Hapus Akun Permanen"
        loading={isDeletingAccount}
        disabled={!isConfirmationValid}
      >
        <div className="cluv-flex-col cluv-gap-3">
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
    </>
  )
}
