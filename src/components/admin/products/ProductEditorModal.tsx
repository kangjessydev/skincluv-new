import { AlertCircle, Package, Save, X } from 'lucide-react'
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
  if (!isOpen) return null

  const customFitTags = form.skin_type_fit.filter(
    (tag) => !CANONICAL_SKIN_FIT_IDS.has(tag.toLowerCase())
  )

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content admin-modal-box-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ap-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <div className="cluv-card-icon-wrap is-teal">
              <Package size={18} />
            </div>
            <div>
              <h2 id="ap-modal-title" className="cluv-modal-title">
                {form.id ? 'Edit Produk Katalog' : 'Tambah Produk ke Katalog'}
              </h2>
              <p className="cluv-modal-subtitle">
                Lengkapi metadata bahan utama, tipe kulit, dan tautan aman (`https://`).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal produk"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="ap-modal-form">
          <div className="cluv-modal-body">
            {formError && (
              <div className="cluv-alert is-danger" role="alert">
                <div className="cluv-alert-icon">
                  <AlertCircle size={18} />
                </div>
                <div className="cluv-alert-content">
                  <p className="cluv-alert-message">{formError}</p>
                </div>
              </div>
            )}
            <div className="admin-grid-3col">
              <div>
                <label htmlFor="ap-name" className="admin-field-label">
                  Nama Produk <span className="ap-req-mark">*</span>
                </label>
                <input
                  id="ap-name"
                  type="text"
                  placeholder="misal: 10% Niacinamide Serum"
                  value={form.name}
                  onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
                  className="admin-input"
                  required
                />
              </div>

              <div>
                <label htmlFor="ap-brand" className="admin-field-label">
                  Brand
                </label>
                <input
                  id="ap-brand"
                  type="text"
                  placeholder="misal: Somethinc"
                  value={form.brand}
                  onChange={(e) => onChange((prev) => ({ ...prev, brand: e.target.value }))}
                  className="admin-input"
                />
              </div>

              <div>
                <label htmlFor="ap-category" className="admin-field-label">
                  Kategori <span className="ap-req-mark">*</span>
                </label>
                <input
                  id="ap-category"
                  type="text"
                  list="ap-category-list"
                  placeholder="misal: Serum, Toner"
                  value={form.category}
                  onChange={(e) => onChange((prev) => ({ ...prev, category: e.target.value }))}
                  className="admin-input"
                  required
                />
                <datalist id="ap-category-list">
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label htmlFor="ap-ingredients" className="admin-field-label">
                Bahan Utama (Pisahkan dengan koma)
              </label>
              <input
                id="ap-ingredients"
                type="text"
                placeholder="misal: Niacinamide, Zinc PCA, Centella"
                value={form.key_ingredients}
                onChange={(e) => onChange((prev) => ({ ...prev, key_ingredients: e.target.value }))}
                className="admin-input"
              />
              <span className="admin-field-help">
                Dicocokkan oleh engine AI dengan kebutuhan bahan hasil Skin Assessment.
              </span>
            </div>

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
                    title="Klik untuk menghapus tag legacy ini"
                  >
                    {tag} ×
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-grid-2col">
              <div>
                <label htmlFor="ap-price" className="admin-field-label">
                  Estimasi Harga
                </label>
                <input
                  id="ap-price"
                  type="text"
                  placeholder="misal: Rp 119.000 (20ml)"
                  value={form.price_estimate}
                  onChange={(e) => onChange((prev) => ({ ...prev, price_estimate: e.target.value }))}
                  className="admin-input"
                />
              </div>

              <div>
                <label htmlFor="ap-marketplace" className="admin-field-label">
                  URL Marketplace (https://)
                </label>
                <input
                  id="ap-marketplace"
                  type="url"
                  placeholder="https://shopee.co.id/..."
                  value={form.marketplace_url}
                  onChange={(e) => onChange((prev) => ({ ...prev, marketplace_url: e.target.value }))}
                  className="admin-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ap-image-url" className="admin-field-label">
                URL Gambar Produk (https://)
              </label>
              <input
                id="ap-image-url"
                type="url"
                placeholder="https://cdn.example.com/product.jpg"
                value={form.image_url}
                onChange={(e) => onChange((prev) => ({ ...prev, image_url: e.target.value }))}
                className="admin-input"
              />
            </div>

            <div className="admin-grid-3col">
              <div>
                <label htmlFor="ap-listing-type" className="admin-field-label">
                  Tipe Listing
                </label>
                <select
                  id="ap-listing-type"
                  value={form.listing_type}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, listing_type: e.target.value as ListingType }))
                  }
                  className="admin-select"
                >
                  <option value="organic">Organic (Rekomendasi Murni)</option>
                  <option value="affiliate">Affiliate (Komisi Referral)</option>
                  <option value="endorse">Endorse (Brand Partner)</option>
                </select>
              </div>

              <div>
                <label htmlFor="ap-sponsor-weight" className="admin-field-label">
                  Sponsor Weight (0–100)
                </label>
                <input
                  id="ap-sponsor-weight"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={form.sponsor_weight}
                  onChange={(e) => onChange((prev) => ({ ...prev, sponsor_weight: e.target.value }))}
                  className="admin-input cluv-tabular-nums"
                />
                <span className="admin-field-help">
                  Boost hanya aktif untuk affiliate/endorse saat relevansi bahan ≥ 60%.
                </span>
              </div>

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
          </div>

          <div className="cluv-modal-footer">
            <button type="button" onClick={onClose} disabled={isSaving} className="cluv-btn is-outline is-sm">
              Batal
            </button>
            <button type="submit" disabled={isSaving} className="cluv-btn is-primary is-sm">
              <Save size={14} />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Produk'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
