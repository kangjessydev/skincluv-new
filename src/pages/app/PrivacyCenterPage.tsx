// src/pages/app/PrivacyCenterPage.tsx
// Pusat Kendali Privasi & Hak Pemilik Data Pribadi (UU PDP No. 27/2022, <= 300 baris, 0 oxlint warning).

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import {
  deleteFaceScansOnly,
  deleteIngredientScansOnly,
  exportUserPrivacyArchive,
  getDeleteConfirmationTarget,
  permanentlyDeleteAccount,
  toggleAiMemoryConsent,
} from '@/lib/privacyActions'
import { Badge, PageHeader, Toast, type ToastVariant } from '@/components/ui'
import { PrivacyActionCards } from '@/components/privacy/PrivacyActionCards'
import { PrivacyConfirmSheets } from '@/components/privacy/PrivacyConfirmSheets'
import { PrivacySummarySheet } from '@/components/privacy/PrivacySummarySheet'

export default function PrivacyCenterPage() {
  const navigate = useNavigate()
  const {
    user,
    profile,
    activeSkinProfile,
    subscription,
    coinBalance,
    setProfile,
    setActiveSkinProfile,
    reset,
  } = useAuthStore()

  const [toast, setToast] = useState<{ variant: ToastVariant; title: string; message: string } | null>(
    null
  )
  const [showPrivacyDocSheet, setShowPrivacyDocSheet] = useState(false)
  const [showDeleteScansModal, setShowDeleteScansModal] = useState(false)
  const [showDeleteIngredientsModal, setShowDeleteIngredientsModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [isExporting, setIsExporting] = useState(false)
  const [isUpdatingMemory, setIsUpdatingMemory] = useState(false)
  const [isDeletingScans, setIsDeletingScans] = useState(false)
  const [isDeletingIngredients, setIsDeletingIngredients] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  const [confirmationInput, setConfirmationInput] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const memoryEnabled = profile?.chatbot_memory_consent === true

  const handleExportData = async () => {
    if (isExporting) return
    setIsExporting(true)
    const res = await exportUserPrivacyArchive({
      user,
      profile,
      activeSkinProfile,
      subscription,
      coinBalance,
    })
    setIsExporting(false)

    if (!res.ok) {
      setToast({
        variant: 'error',
        title: 'Gagal Mengunduh',
        message: res.error || 'Gagal mengekspor arsip data pribadi Anda.',
      })
      return
    }

    setToast({
      variant: res.partialWarnings.length > 0 ? 'warning' : 'success',
      title: res.partialWarnings.length > 0 ? 'Diunduh Sebagian' : 'Berhasil Diunduh',
      message:
        res.partialWarnings.length > 0
          ? `Berkas JSON tersimpan, namun sebagian tabel gagal dimuat (${res.partialWarnings.join(', ')}).`
          : 'Salinan data lengkap Anda telah diunduh sebagai berkas JSON.',
    })
  }

  const handleToggleMemory = async () => {
    if (!user?.id || isUpdatingMemory) return
    const nextValue = !memoryEnabled
    setIsUpdatingMemory(true)
    const res = await toggleAiMemoryConsent(user.id, nextValue)
    setIsUpdatingMemory(false)

    if (!res.ok) {
      setToast({
        variant: 'error',
        title: 'Gagal Memperbarui Memori',
        message: res.error || 'Terjadi gangguan saat memperbarui izin memori AI.',
      })
      return
    }

    if (profile) {
      setProfile({ ...profile, chatbot_memory_consent: nextValue })
    }
    setToast({
      variant: 'success',
      title: nextValue ? 'Memori AI Diaktifkan' : 'Memori AI Dibersihkan',
      message: nextValue
        ? 'Skinsistant AI kini dapat mengingat preferensi perawatan Anda.'
        : 'Seluruh memori dan ringkasan percakapan AI telah dihapus secara atomik.',
    })
  }

  const handleConfirmDeleteScans = async () => {
    if (!user?.id || isDeletingScans) return
    setIsDeletingScans(true)
    const res = await deleteFaceScansOnly(user.id)
    setIsDeletingScans(false)

    if (!res.ok) {
      setToast({
        variant: 'error',
        title: 'Gagal Menghapus Data Wajah',
        message: res.error || 'Terjadi gangguan saat memproses pemusnahan data.',
      })
      return
    }

    setActiveSkinProfile(null)
    setShowDeleteScansModal(false)
    setToast({
      variant: 'success',
      title: 'Rekam Jejak Wajah Dimusnahkan',
      message: 'Foto wajah, riwayat pemindaian, dan profil kulit terkait telah dibersihkan permanen.',
    })
  }

  const handleConfirmDeleteIngredients = async () => {
    if (!user?.id || isDeletingIngredients) return
    setIsDeletingIngredients(true)
    const res = await deleteIngredientScansOnly(user.id)
    setIsDeletingIngredients(false)

    if (!res.ok) {
      setToast({
        variant: 'error',
        title: 'Gagal Menghapus Komposisi',
        message: res.error || 'Terjadi gangguan saat menghapus riwayat analisis komposisi.',
      })
      return
    }

    setShowDeleteIngredientsModal(false)
    setToast({
      variant: 'success',
      title: 'Riwayat Komposisi Dihapus',
      message: 'Seluruh riwayat pemindaian komposisi produk telah dibersihkan dari akun Anda.',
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
        title="Pengelolaan Data & Hak Privasi"
        subtitle="Anda memegang kendali penuh atas data pribadi, memori AI, citra pemindaian wajah, dan keberadaan akun Anda pada platform Skincluv."
        badge={
          <Badge variant="brand" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
            PUSAT KENDALI PRIVASI (UU PDP NO. 27/2022)
          </Badge>
        }
      />

      <PrivacyActionCards
        memoryEnabled={memoryEnabled}
        isExporting={isExporting}
        isUpdatingMemory={isUpdatingMemory}
        isDeletingScans={isDeletingScans}
        isDeletingIngredients={isDeletingIngredients}
        onExport={() => void handleExportData()}
        onToggleMemory={() => void handleToggleMemory()}
        onOpenDeleteScans={() => setShowDeleteScansModal(true)}
        onOpenDeleteIngredients={() => setShowDeleteIngredientsModal(true)}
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
        showDeleteScansModal={showDeleteScansModal}
        isDeletingScans={isDeletingScans}
        onCloseDeleteScans={() => setShowDeleteScansModal(false)}
        onConfirmDeleteScans={() => void handleConfirmDeleteScans()}
        showDeleteIngredientsModal={showDeleteIngredientsModal}
        isDeletingIngredients={isDeletingIngredients}
        onCloseDeleteIngredients={() => setShowDeleteIngredientsModal(false)}
        onConfirmDeleteIngredients={() => void handleConfirmDeleteIngredients()}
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
