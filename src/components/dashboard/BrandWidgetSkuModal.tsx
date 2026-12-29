// src/components/dashboard/BrandWidgetSkuModal.tsx
// Radix Modal for creating/editing Link Konsultasi Toko products (auto https:// completion & safe validation).

import { useEffect, useId, useState } from 'react'
import { PackagePlus } from 'lucide-react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { BrandWidgetProduct } from '@/types/database'
import { WIDGET_SKIN_TYPE_OPTIONS } from '@/utils/brandWidgetEngine'
import {
  MAX_SKU_INCI_ITEMS,
  parseInciCsvList,
  validateBrandWidgetSkuInput,
  type ValidatedSkuInput,
} from '@/utils/brandWidgetValidation'

interface BrandWidgetSkuModalProps {
  open: boolean
  editingProduct: BrandWidgetProduct | null
  nextSortOrder: number
  isSaving: boolean
  onClose: () => void
  onSave: (sku: ValidatedSkuInput, productId?: string) => Promise<{ ok: boolean; error?: string }>
}

const CATEGORY_OPTIONS = ['Cleanser', 'Toner', 'Essence', 'Serum', 'Moisturizer', 'Sunscreen', 'Mask', 'Spot Care']

export function BrandWidgetSkuModal({
  open,
  editingProduct,
  nextSortOrder,
  isSaving,
  onClose,
  onSave,
}: BrandWidgetSkuModalProps) {
  const formId = useId()
  const nameId = useId()
  const nieId = useId()
  const categoryId = useId()
  const inciId = useId()
  const urlId = useId()
  const priceId = useId()

  const [productName, setProductName] = useState('')
  const [bpomNie, setBpomNie] = useState('')
  const [category, setCategory] = useState('Serum')
  const [inciRaw, setInciRaw] = useState('')
  const [skinTypes, setSkinTypes] = useState<string[]>(['normal', 'oily', 'dry', 'combination'])
  const [buyUrl, setBuyUrl] = useState('')
  const [priceIdr, setPriceIdr] = useState('0')
  const [isActive, setIsActive] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setFormError(null)
    if (editingProduct) {
      setProductName(editingProduct.product_name)
      setBpomNie(editingProduct.bpom_nie ?? '')
      setCategory(editingProduct.category)
      setInciRaw(editingProduct.inci_list.join(', '))
      setSkinTypes(editingProduct.skin_types)
      setBuyUrl(editingProduct.buy_url)
      setPriceIdr(String(editingProduct.price_idr))
      setIsActive(editingProduct.is_active !== false)
    } else {
      setProductName('')
      setBpomNie('')
      setCategory('Serum')
      setInciRaw('')
      setSkinTypes(['normal', 'oily', 'dry', 'combination'])
      setBuyUrl('')
      setPriceIdr('0')
      setIsActive(true)
    }
  }, [open, editingProduct])

  const inciCount = parseInciCsvList(inciRaw).length

  const toggleSkinType = (value: string) => {
    setSkinTypes((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const parsedPrice = Number.parseInt(priceIdr || '0', 10)
    const validated = validateBrandWidgetSkuInput({
      product_name: productName,
      bpom_nie: bpomNie,
      category,
      inci_raw: inciRaw,
      skin_types: skinTypes,
      buy_url: buyUrl,
      price_idr: Number.isNaN(parsedPrice) ? -1 : parsedPrice,
      is_active: isActive,
      sort_order: editingProduct ? editingProduct.sort_order : nextSortOrder,
    })
    if (!validated.ok) {
      setFormError(validated.error)
      return
    }
    const res = await onSave(validated.data, editingProduct?.id)
    if (!res.ok) setFormError(res.error ?? 'Gagal menyimpan produk. Coba lagi ya.')
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      title={
        <span className="inline-flex items-center gap-2">
          <PackagePlus className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>{editingProduct ? 'Edit Produk' : 'Tambah Produk'}</span>
        </span>
      }
      description="Isi nama produk, nomor BPOM (opsional), daftar bahan dari kemasan, dan link toko belimu."
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            {editingProduct ? 'Simpan Perubahan' : 'Tambahkan Produk'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        {formError && (
          <Alert variant="danger" compact onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        <Field id={nameId} label="Nama Produk" required>
          <Input
            id={nameId}
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Contoh: Cica Hydrating Toner 120ml"
            maxLength={120}
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id={categoryId} label="Kategori" required>
            <Select id={categoryId} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field id={nieId} label="No. Notifikasi BPOM (Opsional)">
            <Input
              id={nieId}
              value={bpomNie}
              onChange={(e) => setBpomNie(e.target.value)}
              placeholder="Contoh: NA18251200001"
              maxLength={40}
            />
          </Field>
        </div>

        <Field
          id={inciId}
          label="Daftar Bahan (pisahkan dengan koma)"
          hint={`${inciCount} / ${MAX_SKU_INCI_ITEMS} bahan terbaca`}
        >
          <Textarea
            id={inciId}
            rows={3}
            value={inciRaw}
            onChange={(e) => setInciRaw(e.target.value)}
            placeholder="Aqua, Glycerin, Niacinamide, Panthenol, Ceramide NP"
          />
        </Field>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-foreground sm:text-sm">
            Cocok untuk Tipe Kulit
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WIDGET_SKIN_TYPE_OPTIONS.map((opt) => {
              const selected = skinTypes.includes(opt.value)
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleSkinType(opt.value)}
                  className={cn(
                    'min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
                    selected
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id={urlId} label="Link Beli (Shopee / TikTok / Web)" required>
            <Input
              id={urlId}
              type="text"
              inputMode="url"
              value={buyUrl}
              onChange={(e) => setBuyUrl(e.target.value)}
              placeholder="shopee.co.id/nama-toko"
              maxLength={500}
              required
            />
          </Field>

          <Field id={priceId} label="Harga (Rp)">
            <Input
              id={priceId}
              type="number"
              min={0}
              step={1000}
              value={priceIdr}
              onChange={(e) => setPriceIdr(e.target.value)}
              className="tabular-nums"
            />
          </Field>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          <span>Tampilkan produk ini di halaman toko</span>
        </label>
      </form>
    </Modal>
  )
}
