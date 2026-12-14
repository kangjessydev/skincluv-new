import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  EMPTY_PRODUCT_FORM,
  productToForm,
  type AdminProduct,
  type ProductFeedback,
  type ProductFormState,
  type ProductListingFilter,
  type ProductMetrics,
  type ProductStatusFilter,
} from '@/components/admin/products/types'
import {
  fetchAdminProducts,
  saveAdminProduct,
  toggleAdminProductActive,
  validateProductForm,
} from '@/components/admin/products/productsService'

export function useAdminProducts() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('all')
  const [listingFilter, setListingFilter] = useState<ProductListingFilter>('all')
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<ProductFeedback | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const requestSeqRef = useRef(0)

  const loadProducts = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    try {
      const items = await fetchAdminProducts()
      if (seq === requestSeqRef.current) {
        setProducts(items)
      }
    } catch (err) {
      if (seq === requestSeqRef.current) {
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal memuat katalog produk.'),
        })
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadProducts()
  }, [loadProducts])

  useEffect(() => {
    if (!isModalOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        setIsModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen, isSaving])

  const metrics = useMemo<ProductMetrics>(() => {
    const total = products.length
    const active = products.filter((p) => p.is_active).length
    const inactive = total - active
    const sponsored = products.filter((p) => p.listing_type !== 'organic').length
    return { total, active, inactive, sponsored }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (statusFilter === 'active' && !p.is_active) return false
      if (statusFilter === 'inactive' && p.is_active) return false
      if (listingFilter !== 'all' && p.listing_type !== listingFilter) return false
      if (!q) return true

      return (
        p.name.toLowerCase().includes(q) ||
        (p.brand ?? '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.key_ingredients.some((ing) => ing.toLowerCase().includes(q)) ||
        p.skin_type_fit.some((fit) => fit.toLowerCase().includes(q))
      )
    })
  }, [products, searchQuery, statusFilter, listingFilter])

  const openCreateModal = () => {
    setForm(EMPTY_PRODUCT_FORM)
    setFeedback(null)
    setFormError(null)
    setIsModalOpen(true)
  }

  const openEditModal = (product: AdminProduct) => {
    setForm(productToForm(product))
    setFeedback(null)
    setFormError(null)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (isSaving) return
    setFormError(null)
    setIsModalOpen(false)
  }

  const toggleSkinFitTag = (tagId: string) => {
    setForm((prev) => {
      const exists = prev.skin_type_fit.some((t) => t.toLowerCase() === tagId.toLowerCase())
      if (exists) {
        return {
          ...prev,
          skin_type_fit: prev.skin_type_fit.filter((t) => t.toLowerCase() !== tagId.toLowerCase()),
        }
      }
      return {
        ...prev,
        skin_type_fit: [...prev.skin_type_fit, tagId],
      }
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving) return

    const validationError = validateProductForm(form)
    if (validationError) {
      setFormError(validationError)
      return
    }

    setIsSaving(true)
    setFormError(null)
    setFeedback(null)
    try {
      await saveAdminProduct(form)
      setFeedback({
        type: 'success',
        message: form.id
          ? 'Data produk berhasil diperbarui.'
          : 'Produk baru berhasil ditambahkan ke katalog rekomendasi.',
      })
      setIsModalOpen(false)
      await loadProducts()
    } catch (err) {
      setFormError(sanitizeAdminError(err, 'Gagal menyimpan data produk.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (product: AdminProduct) => {
    if (togglingId) return
    const nextActive = !product.is_active
    setTogglingId(product.id)
    setFeedback(null)
    try {
      await toggleAdminProductActive(product.id, nextActive)
      setFeedback({
        type: 'success',
        message: `Produk "${product.name}" berhasil ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
      })
      await loadProducts()
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal mengubah status produk.'),
      })
    } finally {
      setTogglingId(null)
    }
  }

  return {
    products,
    filteredProducts,
    metrics,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    listingFilter,
    setListingFilter,
    form,
    setForm,
    isModalOpen,
    isLoading,
    isSaving,
    togglingId,
    feedback,
    formError,
    loadProducts,
    openCreateModal,
    openEditModal,
    closeModal,
    toggleSkinFitTag,
    handleSave,
    handleToggleActive,
  }
}
