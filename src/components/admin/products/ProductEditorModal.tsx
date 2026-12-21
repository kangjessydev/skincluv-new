import { AlertCircle, Package, Save } from 'lucide-react'
import { Alert, Button, Field, Input, Modal, Select } from '@/components/ui'
import {
  CANONICAL_SKIN_FIT_IDS,
  PRODUCT_CATEGORIES,
  SKIN_TYPE_FIT_OPTIONS,
  type ListingType,
  type ProductFormState,
} from './types'

interface ProductEditorModalProps {
  isOpen: boolean
  form: ProductFormState
  formError: string | null
  isSaving: boolean
  onChange: React.Dispatch<React.SetStateAction<ProductFormState>>
  onToggleSkinFit: (tagId: string) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function ProductEditorModal({
  isOpen,
  form,
  formError,
  isSaving,
  onChange,
  onToggleSkinFit,
  onSubmit,
  onClose,
}: ProductEditorModalProps) {
  const customFitTags = form.skin_type_fit.filter(
    (tag) => !CANONICAL_SKIN_FIT_IDS.has(tag.toLowerCase())
  )
  const formId = 'admin-product-editor-form'

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      size="lg"
      title={
        <span className="admin-modal-header-title">
          <Package size={18} className="cluv-text-teal" aria-hidden="true" />
          <span>{form.id ? 'Edit Produk Katalog' : 'Tambah Produk ke Katalog'}</span>
        </span>
      }
      description="Lengkapi data bahan utama, tipe kulit yang cocok, dan tautan produk HTTPS yang aman."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={isSaving}
            iconLeft={!isSaving ? <Save size={14} aria-hidden="true" /> : undefined}
          >
            Simpan Produk
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="cluv-flex-col cluv-gap-4">
        {formError && (
          <Alert variant="danger" compact>
            <span className="cluv-flex cluv-items-center cluv-gap-2">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{formError}</span>
            </span>
          </Alert>
        )}

        <div className="admin-grid-3col">
          <Field id="ap-name" label="Nama Produk" required>
            <Input
              id="ap-name"
              type="text"
              placeholder="misal: 10% Niacinamide Serum"
              value={form.name}
              onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </Field>

          <Field id="ap-brand" label="Brand">
            <Input
              id="ap-brand"
              type="text"
              placeholder="misal: Somethinc"
              value={form.brand}
              onChange={(e) => onChange((prev) => ({ ...prev, brand: e.target.value }))}
            />
          </Field>

          <Field id="ap-category" label="Kategori" required>
            <Input
              id="ap-category"
              type="text"
              list="ap-category-list"
              placeholder="misal: Serum, Toner"
              value={form.category}
              onChange={(e) => onChange((prev) => ({ ...prev, category: e.target.value }))}
              required
            />
            <datalist id="ap-category-list">
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </Field>
        </div>

        <Field
          id="ap-ingredients"
          label="Bahan Utama (Pisahkan dengan koma)"
          hint="Dicocokkan otomatis dengan kebutuhan bahan dari hasil Skin Assessment."
        >
          <Input
            id="ap-ingredients"
            type="text"
            placeholder="misal: Niacinamide, Zinc PCA, Centella"
            value={form.key_ingredients}
            onChange={(e) => onChange((prev) => ({ ...prev, key_ingredients: e.target.value }))}
          />
        </Field>

        <div>
          <span className="admin-field-label">Kecocokan Tipe Kulit</span>
          <div className="cluv-chip-group">
            {SKIN_TYPE_FIT_OPTIONS.map((option) => {
              const selected = form.skin_type_fit.some(
                (item) => item.toLowerCase() === option.id.toLowerCase()
              )
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onToggleSkinFit(option.id)}
                  className={`cluv-chip ${selected ? 'is-active' : ''}`}
                  aria-pressed={selected}
                >
                  {option.label}
                </button>
              )
            })}
            {customFitTags.map((tag) => (
              <button
                key={`custom-${tag}`}
                type="button"
                onClick={() => onToggleSkinFit(tag)}
                className="cluv-chip is-active"
                aria-pressed="true"
                title="Klik untuk menghapus tag lama ini"
              >
                {tag} ×
              </button>
            ))}
          </div>
        </div>

        <div className="admin-grid-2col">
          <Field id="ap-price" label="Estimasi Harga">
            <Input
              id="ap-price"
              type="text"
              placeholder="misal: Rp 119.000 (20ml)"
              value={form.price_estimate}
              onChange={(e) => onChange((prev) => ({ ...prev, price_estimate: e.target.value }))}
            />
          </Field>

          <Field id="ap-marketplace" label="URL Marketplace (https://)">
            <Input
              id="ap-marketplace"
              type="url"
              placeholder="https://shopee.co.id/…"
              value={form.marketplace_url}
              onChange={(e) => onChange((prev) => ({ ...prev, marketplace_url: e.target.value }))}
            />
          </Field>
        </div>

        <Field id="ap-image-url" label="URL Gambar Produk (https://)">
          <Input
            id="ap-image-url"
            type="url"
            placeholder="https://cdn.example.com/product.jpg"
            value={form.image_url}
            onChange={(e) => onChange((prev) => ({ ...prev, image_url: e.target.value }))}
          />
        </Field>

        <div className="admin-grid-3col">
          <Field id="ap-listing-type" label="Tipe Listing">
            <Select
              id="ap-listing-type"
              value={form.listing_type}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, listing_type: e.target.value as ListingType }))
              }
            >
              <option value="organic">Organic (Rekomendasi Murni)</option>
              <option value="affiliate">Affiliate (Komisi Referral)</option>
              <option value="endorse">Endorse (Brand Partner)</option>
            </Select>
          </Field>

          <Field
            id="ap-sponsor-weight"
            label="Bobot Sponsor (0–100)"
            hint="Aktif untuk affiliate/endorse saat relevansi bahan >= 60%."
          >
            <Input
              id="ap-sponsor-weight"
              type="number"
              min={0}
              max={100}
              step={1}
              value={form.sponsor_weight}
              onChange={(e) => onChange((prev) => ({ ...prev, sponsor_weight: e.target.value }))}
              className="cluv-tabular-nums"
            />
          </Field>

          <div className="ap-checkbox-col">
            <label htmlFor="ap-is-active" className="ap-checkbox-label">
              <input
                id="ap-is-active"
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => onChange((prev) => ({ ...prev, is_active: e.target.checked }))}
                className="ap-checkbox-input"
              />
              <span>Status Produk Aktif</span>
            </label>
          </div>
        </div>
      </form>
    </Modal>
  )
}
