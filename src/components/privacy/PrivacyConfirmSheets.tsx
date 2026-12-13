// src/components/privacy/PrivacyConfirmSheets.tsx
// Tiga BottomSheet konfirmasi pemusnahan data (WCAG Batal wajib, anti-bypass email kosong, 0 inline styles).

import { AlertTriangle, FlaskConical, Trash2 } from 'lucide-react'
import { Alert, BottomSheet, Button } from '@/components/ui'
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
      {/* 1. Hapus Rekam Jejak Scan Wajah & Profil Kulit */}
      <BottomSheet
        isOpen={showDeleteScansModal}
        onClose={() => !isDeletingScans && onCloseDeleteScans()}
        title={
          <div className="cluv-flex-row cluv-items-center cluv-gap-2.5">
            <div className="cluv-card-icon-wrap is-sm is-rose">
              <Trash2 size={16} />
            </div>
            <span>Hapus Rekam Jejak Wajah?</span>
          </div>
        }
      >
        <div className="cluv-flex-col cluv-gap-3 cluv-pt-2">
          <p className="cluv-body cluv-font-bold cluv-text-dark cluv-m-0">
            Apakah Anda yakin ingin memusnahkan seluruh foto wajah, riwayat pemindaian, dan profil
            kulit tersimpan?
          </p>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Tindakan ini tidak dapat dibatalkan. Akun, kuota akses, dan saldo AI Credits Anda akan
            tetap utuh.
          </p>

          <div className="cluv-flex-row cluv-gap-2 cluv-pt-2">
            <Button
              variant="outline"
              size="sm"
              block
              disabled={isDeletingScans}
              onClick={onCloseDeleteScans}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              block
              loading={isDeletingScans}
              onClick={onConfirmDeleteScans}
            >
              Hapus Data Wajah
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* 2. Hapus Riwayat Analisis Komposisi */}
      <BottomSheet
        isOpen={showDeleteIngredientsModal}
        onClose={() => !isDeletingIngredients && onCloseDeleteIngredients()}
        title={
          <div className="cluv-flex-row cluv-items-center cluv-gap-2.5">
            <div className="cluv-card-icon-wrap is-sm is-gold">
              <FlaskConical size={16} />
            </div>
            <span>Hapus Riwayat Analisis Komposisi?</span>
          </div>
        }
      >
        <div className="cluv-flex-col cluv-gap-3 cluv-pt-2">
          <p className="cluv-body cluv-font-bold cluv-text-dark cluv-m-0">
            Seluruh daftar produk skincare yang pernah Anda pindai akan dihapus dari riwayat akun.
          </p>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Tindakan ini tidak dapat dibatalkan. Saldo AI Credits dan paket akses Anda tidak
            terpengaruh.
          </p>

          <div className="cluv-flex-row cluv-gap-2 cluv-pt-2">
            <Button
              variant="outline"
              size="sm"
              block
              disabled={isDeletingIngredients}
              onClick={onCloseDeleteIngredients}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              block
              loading={isDeletingIngredients}
              onClick={onConfirmDeleteIngredients}
            >
              Hapus Riwayat Komposisi
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* 3. Pemusnahan Akun Permanen */}
      <BottomSheet
        isOpen={showDeleteAccountModal}
        onClose={() => !isDeletingAccount && onCloseDeleteAccount()}
        title={
          <div className="cluv-flex-row cluv-items-center cluv-gap-2.5 cluv-text-rose">
            <div className="cluv-card-icon-wrap is-sm is-rose">
              <AlertTriangle size={16} />
            </div>
            <span>Pemusnahan Akun Permanen</span>
          </div>
        }
      >
        <div className="cluv-flex-col cluv-gap-3 cluv-pt-2">
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Anda hendak menghapus akun <strong>{target.isEmailMode ? target.displayLabel : 'Skincluv'}</strong>.
            Seluruh foto wajah, hasil pemindaian, percakapan AI, saldo AI Credits, dan kuota akses
            akan <strong>dihapus permanen dan tidak dapat dipulihkan</strong>.
          </p>

          {deleteError && (
            <Alert variant="danger" compact>
              {deleteError}
            </Alert>
          )}

          <div className="cluv-field cluv-m-0">
            <label htmlFor="confirm-delete-account" className="cluv-label">
              {target.isEmailMode
                ? `Ketik email akun Anda (${target.displayLabel}) untuk konfirmasi:`
                : `Ketik ${target.displayLabel} persis untuk konfirmasi:`}
            </label>
            <input
              id="confirm-delete-account"
              type={target.isEmailMode ? 'email' : 'text'}
              className="cluv-input"
              placeholder={target.displayLabel}
              value={confirmationInput}
              onChange={(e) => onConfirmationChange(e.target.value)}
              autoComplete="off"
              disabled={isDeletingAccount}
            />
          </div>

          <div className="cluv-flex-row cluv-gap-2 cluv-pt-2">
            <Button
              variant="outline"
              size="sm"
              block
              disabled={isDeletingAccount}
              onClick={onCloseDeleteAccount}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              block
              loading={isDeletingAccount}
              disabled={!isConfirmationValid || isDeletingAccount}
              onClick={onConfirmDeleteAccount}
            >
              Hapus Akun Permanen
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
  )
}
