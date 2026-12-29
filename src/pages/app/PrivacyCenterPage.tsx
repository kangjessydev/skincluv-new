// src/pages/app/PrivacyCenterPage.tsx
// Pusat Kendali Privasi & Hak Pemilik Data Pribadi (UU PDP No. 27/2022, <= 300 baris).

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import {
  exportUserPrivacyArchive,
  getDeleteConfirmationTarget,
  permanentlyDeleteAccount,
} from '@/lib/privacyActions'
import { Badge, PageHeader, Toast, type ToastVariant } from '@/components/ui'
import { PrivacyActionCards } from '@/components/privacy/PrivacyActionCards'
import { PrivacyConfirmSheets } from '@/components/privacy/PrivacyConfirmSheets'
import { PrivacySummarySheet } from '@/components/privacy/PrivacySummarySheet'

export default function PrivacyCenterPage() {
  const navigate = useNavigate()
  const { user, profile, subscription, reset } = useAuthStore()

  const [toast, setToast] = useState<{ variant: ToastVariant; title: string; message: string } | null>(
    null
  )
  const [showPrivacyDocSheet, setShowPrivacyDocSheet] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [isExporting, setIsExporting] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  const [confirmationInput, setConfirmationInput] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleExportData = async () => {
    if (isExporting) return
    setIsExporting(true)
    const res = await exportUserPrivacyArchive({
      user,
      profile,
      subscription,
    })
    setIsExporting(false)

    if (!res.ok) {
      setToast({
        variant: 'error',
        title: 'Gagal Mengunduh',
        message: res.error || 'Belum berhasil mengunduh salinan data akunmu.',
      })
      return
    }

    setToast({
      variant: res.partialWarnings.length > 0 ? 'warning' : 'success',
      title: res.partialWarnings.length > 0 ? 'Diunduh Sebagian' : 'Berhasil Diunduh',
      message:
        res.partialWarnings.length > 0
          ? 'Salinan data berhasil diunduh, tapi sebagian riwayat belum sempat termuat. Coba ulangi sebentar lagi ya.'
          : 'Salinan data akunmu sudah berhasil diunduh.',
    })
  }

  const handleConfirmDeleteAccount = async () => {
    if (!user?.id || isDeletingAccount) return
    const target = getDeleteConfirmationTarget(user.email)
    const cleanInput = confirmationInput.trim().toLowerCase()
    if (!cleanInput || cleanInput !== target.expected) {
      setDeleteError(`Harap ketik "${target.displayLabel}" secara tepat untuk konfirmasi.`)
      return
    }

    setIsDeletingAccount(true)
    setDeleteError(null)
    const res = await permanentlyDeleteAccount(user.id)

    if (!res.ok) {
      setIsDeletingAccount(false)
      setDeleteError(res.error || 'Gagal memproses penghapusan akun permanen.')
      return
    }

    reset()
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        title="Privasi Akun"
        subtitle="Unduh salinan data akun atau hapus akunmu secara permanen kapan saja."
        badge={
          <Badge variant="brand" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
            PRIVASI AKUN
          </Badge>
        }
      />

      <PrivacyActionCards
        isExporting={isExporting}
        onExport={() => void handleExportData()}
        onOpenPrivacySummary={() => setShowPrivacyDocSheet(true)}
        onOpenDeleteAccount={() => {
          setConfirmationInput('')
          setDeleteError(null)
          setShowDeleteModal(true)
        }}
      />

      <PrivacySummarySheet
        isOpen={showPrivacyDocSheet}
        onClose={() => setShowPrivacyDocSheet(false)}
      />

      <PrivacyConfirmSheets
        userEmail={user?.email}
        showDeleteAccountModal={showDeleteModal}
        isDeletingAccount={isDeletingAccount}
        confirmationInput={confirmationInput}
        deleteError={deleteError}
        onConfirmationChange={setConfirmationInput}
        onCloseDeleteAccount={() => setShowDeleteModal(false)}
        onConfirmDeleteAccount={() => void handleConfirmDeleteAccount()}
      />

      <Toast
        isOpen={Boolean(toast)}
        onClose={() => setToast(null)}
        variant={toast?.variant || 'info'}
        title={toast?.title}
        message={toast?.message || ''}
        duration={4000}
      />
    </div>
  )
}
