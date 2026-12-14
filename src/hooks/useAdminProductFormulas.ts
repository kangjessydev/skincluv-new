import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  deleteFormulaRecord,
  fetchProductFormulas,
  toggleFormulaVerified,
  updateFormulaMetadata,
} from '@/components/admin/formulas/formulasService'
import {
  EMPTY_FORMULA_EDIT_FORM,
  formulaToEditForm,
  type FormulaEditFormState,
  type FormulaFeedback,
  type FormulaVerifiedFilter,
  type ProductFormulaItem,
} from '@/components/admin/formulas/types'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export function useAdminProductFormulas() {
  const [formulas, setFormulas] = useState<ProductFormulaItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [verifiedFilter, setVerifiedFilter] = useState<FormulaVerifiedFilter>('all')
  const [selectedFormula, setSelectedFormula] = useState<ProductFormulaItem | null>(null)
  const [editingFormula, setEditingFormula] = useState<FormulaEditFormState | null>(null)
  const [formulaToDelete, setFormulaToDelete] = useState<ProductFormulaItem | null>(null)
  const [copiedHash, setCopiedHash] = useState(false)
  const [feedback, setFeedback] = useState<FormulaFeedback | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)

  const requestSeqRef = useRef(0)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 5000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadFormulas = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    try {
      const data = await fetchProductFormulas()
      if (seq !== requestSeqRef.current) return
      setFormulas(data)
    } catch (err) {
      if (seq !== requestSeqRef.current) return
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal memuat formula produk.'),
      })
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadFormulas()
  }, [loadFormulas])

  useEffect(() => {
    if (!selectedFormula && !editingFormula && !formulaToDelete) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (formulaToDelete && !isDeleting) {
        setFormulaToDelete(null)
      } else if (editingFormula && !isSaving) {
        setEditingFormula(null)
      } else if (selectedFormula) {
        setSelectedFormula(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedFormula, editingFormula, formulaToDelete, isSaving, isDeleting])

  const categoryOptions = useMemo(() => {
    const unique = new Set<string>()
    for (const f of formulas) {
      if (f.category?.trim()) unique.add(f.category.trim())
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b))
  }, [formulas])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return formulas.filter((f) => {
      if (categoryFilter !== 'all' && (f.category ?? '') !== categoryFilter) return false
      if (verifiedFilter === 'verified' && !f.is_verified) return false
      if (verifiedFilter === 'unverified' && f.is_verified) return false
      if (!q) return true
      const nameMatch = f.product_name.toLowerCase().includes(q)
      const brandMatch = f.brand?.toLowerCase().includes(q) ?? false
      const catMatch = f.category?.toLowerCase().includes(q) ?? false
      const ingMatch = f.ingredients_list.join(' ').toLowerCase().includes(q)
      return nameMatch || brandMatch || catMatch || ingMatch
    })
  }, [formulas, searchQuery, categoryFilter, verifiedFilter])

  const metrics = useMemo(() => {
    const totalFormulas = formulas.length
    const totalHits = formulas.reduce((acc, f) => acc + f.scan_hit_count, 0)
    const tokensSaved = formulas.reduce((acc, f) => acc + f.estimated_tokens_saved, 0)
    const reusedFormulas = formulas.filter((f) => f.scan_hit_count > 1).length
    const verifiedCount = formulas.filter((f) => f.is_verified).length
    return { totalFormulas, totalHits, tokensSaved, reusedFormulas, verifiedCount }
  }, [formulas])

  const copyHash = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash)
      setCopiedHash(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedHash(false)
        copyTimerRef.current = null
      }, 2000)
    } catch {
      setFeedback({ type: 'error', message: 'Browser menolak menyalin hash ke clipboard.' })
    }
  }

  const handleToggleVerified = async (item: ProductFormulaItem) => {
    const next = !item.is_verified
    setTogglingId(item.id)
    try {
      const updatedAt = await toggleFormulaVerified(item.id, next)
      setFormulas((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, is_verified: next, updated_at: updatedAt } : f))
      )
      setFeedback({
        type: 'success',
        message: `Formula "${item.product_name}" ditandai ${next ? 'Terverifikasi' : 'Belum Terverifikasi'}.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal mengubah status verifikasi formula.'),
      })
    } finally {
      setTogglingId(null)
    }
  }

  const startEdit = (item: ProductFormulaItem) => {
    setModalError(null)
    setEditingFormula(formulaToEditForm(item))
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFormula) return
    setIsSaving(true)
    setModalError(null)
    try {
      const { productName } = await updateFormulaMetadata(editingFormula)
      setFeedback({ type: 'success', message: `Metadata formula "${productName}" diperbarui.` })
      setEditingFormula(null)
      await loadFormulas()
    } catch (err) {
      setModalError(sanitizeAdminError(err, 'Gagal memperbarui metadata formula.'))
    } finally {
      setIsSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!formulaToDelete) return
    setIsDeleting(true)
    try {
      await deleteFormulaRecord(formulaToDelete.id)
      setFeedback({
        type: 'success',
        message: `Formula "${formulaToDelete.product_name}" dihapus dari cache.`,
      })
      setFormulaToDelete(null)
      if (selectedFormula?.id === formulaToDelete.id) setSelectedFormula(null)
      await loadFormulas()
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal menghapus entri formula.'),
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return {
    filtered, categoryOptions, metrics,
    isLoading, isSaving, isDeleting, togglingId,
    searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, verifiedFilter, setVerifiedFilter,
    selectedFormula, setSelectedFormula,
    editingFormula: editingFormula ?? EMPTY_FORMULA_EDIT_FORM,
    isEditingModalOpen: editingFormula !== null,
    setEditingFormula, closeEditModal: () => setEditingFormula(null),
    formulaToDelete, setFormulaToDelete,
    copiedHash, feedback, modalError,
    copyHash, handleToggleVerified, startEdit, handleSaveEdit, confirmDelete, reload: loadFormulas,
  }
}
