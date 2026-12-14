import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildHandbookFormFromEntry,
  buildHandbookPromptPreview,
  validateHandbookForm,
} from '@/components/admin/handbook/handbookHelpers'
import {
  deleteHandbookEntry,
  fetchHandbookEntries,
  saveHandbookEntry,
  toggleHandbookEntryPublish,
} from '@/components/admin/handbook/handbookService'
import {
  EMPTY_HANDBOOK_FORM,
  type HandbookEntry,
  type HandbookFeedback,
  type HandbookFormState,
  type HandbookStatusFilter,
} from '@/components/admin/handbook/types'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export function useAdminHandbook() {
  const [entries, setEntries] = useState<HandbookEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<HandbookStatusFilter>('all')
  const [isEditing, setIsEditing] = useState(false)
  const [form, setForm] = useState<HandbookFormState>(EMPTY_HANDBOOK_FORM)
  const [feedback, setFeedback] = useState<HandbookFeedback | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [showPromptPreview, setShowPromptPreview] = useState(false)
  const [entryToDelete, setEntryToDelete] = useState<HandbookEntry | null>(null)

  const requestSeqRef = useRef(0)

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 5000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadEntries = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    try {
      const data = await fetchHandbookEntries()
      if (seq !== requestSeqRef.current) return
      setEntries(data)
    } catch (err) {
      if (seq !== requestSeqRef.current) return
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal memuat buku panduan.'),
      })
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadEntries()
  }, [loadEntries])

  useEffect(() => {
    if (!entryToDelete && !isEditing) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (entryToDelete && !isDeleting) {
        setEntryToDelete(null)
      } else if (isEditing && !isSaving) {
        setIsEditing(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [entryToDelete, isDeleting, isEditing, isSaving])

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return entries.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (statusFilter === 'published' && !item.is_published) return false
      if (statusFilter === 'draft' && item.is_published) return false
      if (!q) return true
      return (
        item.canonical_name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.what_it_is_not.toLowerCase().includes(q) ||
        item.aliases.some((alias) => alias.toLowerCase().includes(q))
      )
    })
  }, [entries, categoryFilter, statusFilter, searchQuery])

  const metrics = useMemo(() => {
    const total = entries.length
    const published = entries.filter((e) => e.is_published).length
    return {
      total,
      published,
      drafts: total - published,
      categories: new Set(entries.map((e) => e.category)).size,
    }
  }, [entries])

  const promptPreview = useMemo(() => buildHandbookPromptPreview(entries), [entries])

  const startNew = () => {
    setForm(EMPTY_HANDBOOK_FORM)
    setModalError(null)
    setIsEditing(true)
  }

  const startEdit = (entry: HandbookEntry) => {
    setForm(buildHandbookFormFromEntry(entry))
    setModalError(null)
    setIsEditing(true)
  }

  const handleTogglePublish = async (entry: HandbookEntry) => {
    const nextStatus = !entry.is_published
    setTogglingId(entry.id)
    try {
      const reviewedAt = await toggleHandbookEntryPublish(entry.id, nextStatus)
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entry.id ? { ...e, is_published: nextStatus, last_reviewed: reviewedAt } : e
        )
      )
      setFeedback({
        type: 'success',
        message: `Status "${entry.canonical_name}" diubah menjadi ${
          nextStatus ? 'Aktif (Terinjeksi ke AI)' : 'Draft (Nonaktif)'
        }.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal mengubah status publikasi.'),
      })
    } finally {
      setTogglingId(null)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validateHandbookForm(form)
    if (validationError) {
      setModalError(validationError)
      return
    }

    setIsSaving(true)
    setModalError(null)
    try {
      const { created, name } = await saveHandbookEntry(form)
      setFeedback({
        type: 'success',
        message: created
          ? `Entri "${name}" berhasil ditambahkan ke buku panduan.`
          : `Entri "${name}" berhasil diperbarui.`,
      })
      setIsEditing(false)
      await loadEntries()
    } catch (err) {
      setModalError(sanitizeAdminError(err, 'Gagal menyimpan entri buku panduan.'))
    } finally {
      setIsSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!entryToDelete) return
    setIsDeleting(true)
    try {
      await deleteHandbookEntry(entryToDelete.id)
      setFeedback({
        type: 'success',
        message: `Entri "${entryToDelete.canonical_name}" berhasil dihapus dari buku panduan.`,
      })
      setEntryToDelete(null)
      await loadEntries()
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal menghapus entri panduan.'),
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return {
    entries,
    filteredEntries,
    metrics,
    promptPreview,
    isLoading,
    isSaving,
    isDeleting,
    togglingId,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    isEditing,
    setIsEditing,
    form,
    setForm,
    feedback,
    modalError,
    showPromptPreview,
    setShowPromptPreview,
    entryToDelete,
    setEntryToDelete,
    startNew,
    startEdit,
    handleTogglePublish,
    handleSave,
    confirmDelete,
    reload: loadEntries,
  }
}
