import { AlertCircle, X } from 'lucide-react'
import {
  INGREDIENT_CATEGORIES,
  type IngredientFormState,
  type SafetyRating,
  type UsageTime,
} from './types'

interface RegulatoryFlagSpec {
  id: string
  field: 'is_banned_substance' | 'is_drug_only' | 'photosensitizing' | 'pregnancy_safe'
  label: string
}

const REGULATORY_FLAGS: RegulatoryFlagSpec[] = [
  { id: 'akb-flag-banned', field: 'is_banned_substance', label: 'Zat Terlarang BPOM' },
  { id: 'akb-flag-drug', field: 'is_drug_only', label: 'Bahan Obat Keras / Wajib Resep' },
  { id: 'akb-flag-photo', field: 'photosensitizing', label: 'Fotosensitif (Pemicu Sensitivitas UV)' },
  { id: 'akb-flag-preg', field: 'pregnancy_safe', label: 'Ramah Ibu Hamil / Menyusui' },
]

interface IngredientEditorModalProps {
  isOpen: boolean
  form: IngredientFormState
  isSaving: boolean
  modalError: string | null
  onChange: (next: IngredientFormState) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function IngredientEditorModal({
  isOpen,
  form,
  isSaving,
  modalError,
  onChange,
  onSubmit,
  onClose,
}: IngredientEditorModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="cluv-modal-box is-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="akb-ing-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="akb-ing-modal-title" className="cluv-modal-title">
              {form.id ? 'Kalibrasi Parameter Bahan' : 'Tambah Entri Bahan Baru'}
            </h2>
            <p className="cluv-modal-subtitle">
              Acuan deterministik AI &amp; regulasi kosmetik saat mengevaluasi komposisi produk.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal bahan"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="akb-modal-form">
          <div className="cluv-modal-body akb-form-body">
            {modalError && (
              <div className="cluv-alert is-danger">
                <AlertCircle size={18} />
                <span>{modalError}</span>
              </div>
            )}

            <div className="akb-grid-2col">
              <div className="cluv-field">
                <label htmlFor="akb-ing-name" className="cluv-label">
                  Nama Bahan (Kanonikal) *
                </label>
                <input
                  id="akb-ing-name"
                  required
                  value={form.canonical_name}
                  onChange={(e) => onChange({ ...form, canonical_name: e.target.value })}
                  placeholder="misal: Niacinamide"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-ing-inci" className="cluv-label">
                  Nama Standar INCI
                </label>
                <input
                  id="akb-ing-inci"
                  value={form.inci_name}
                  onChange={(e) => onChange({ ...form, inci_name: e.target.value })}
                  placeholder="misal: Niacinamide"
                  className="cluv-input"
                />
              </div>
            </div>

            <div className="akb-grid-2col">
              <div className="cluv-field">
                <label htmlFor="akb-ing-aliases" className="cluv-label">
                  Sinonim / Alias (pisahkan koma)
                </label>
                <input
                  id="akb-ing-aliases"
                  value={form.aliases}
                  onChange={(e) => onChange({ ...form, aliases: e.target.value })}
                  placeholder="misal: Vitamin B3, Nicotinamide"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-ing-usage" className="cluv-label">
                  Waktu Pemakaian Disarankan
                </label>
                <select
                  id="akb-ing-usage"
                  value={form.usage_time}
                  onChange={(e) => onChange({ ...form, usage_time: e.target.value as UsageTime })}
                  className="cluv-input"
                >
                  <option value="both">Pagi &amp; Malam (AM &amp; PM)</option>
                  <option value="am">Khusus Pagi (AM)</option>
                  <option value="pm">Khusus Malam (PM)</option>
                </select>
              </div>
            </div>

            <div className="akb-grid-3col">
              <div className="cluv-field">
                <label htmlFor="akb-ing-cat" className="cluv-label">
                  Kategori
                </label>
                <select
                  id="akb-ing-cat"
                  value={form.category}
                  onChange={(e) => onChange({ ...form, category: e.target.value })}
                  className="cluv-input"
                >
                  {INGREDIENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-ing-safety" className="cluv-label">
                  Rating Keamanan
                </label>
                <select
                  id="akb-ing-safety"
                  value={form.safety_rating}
                  onChange={(e) =>
                    onChange({ ...form, safety_rating: e.target.value as SafetyRating })
                  }
                  className="cluv-input"
                >
                  <option value="aman">Ramah / Risiko Rendah</option>
                  <option value="hati">Perlu Perhatian</option>
                  <option value="hindari">Hindari</option>
                </select>
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-ing-comedo" className="cluv-label">
                  Skor Komedogenik (0–5)
                </label>
                <input
                  id="akb-ing-comedo"
                  type="number"
                  min={0}
                  max={5}
                  value={form.comedogenic_rating}
                  onChange={(e) =>
                    onChange({ ...form, comedogenic_rating: Number(e.target.value) })
                  }
                  className="cluv-input cluv-tabular-nums"
                />
              </div>
            </div>

            <div className="akb-reg-section">
              <div className="akb-reg-title">Flag Regulasi BPOM &amp; Profil Sensitivitas</div>
              <div className="akb-reg-checks">
                {REGULATORY_FLAGS.map((flag) => (
                  <label key={flag.id} htmlFor={flag.id} className="akb-checkbox-label">
                    <input
                      id={flag.id}
                      type="checkbox"
                      checked={form[flag.field]}
                      onChange={(e) => onChange({ ...form, [flag.field]: e.target.checked })}
                      className="akb-checkbox-input"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-ing-desc" className="cluv-label">
                Deskripsi &amp; Fungsi Bahan
              </label>
              <textarea
                id="akb-ing-desc"
                rows={3}
                value={form.description}
                onChange={(e) => onChange({ ...form, description: e.target.value })}
                placeholder="Penjelasan peran bahan untuk skin barrier, hidrasi, atau kontrol sebum..."
                className="cluv-input"
              />
            </div>

            <div className="akb-grid-2col">
              <div className="cluv-field">
                <label htmlFor="akb-ing-funcs" className="cluv-label">
                  Fungsi Utama (pisahkan koma)
                </label>
                <input
                  id="akb-ing-funcs"
                  value={form.common_functions}
                  onChange={(e) => onChange({ ...form, common_functions: e.target.value })}
                  placeholder="misal: Mencerahkan, Mengontrol Sebum"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-ing-incompat" className="cluv-label">
                  Hindari Dilayer Bersamaan Dengan
                </label>
                <input
                  id="akb-ing-incompat"
                  value={form.incompatible_with}
                  onChange={(e) => onChange({ ...form, incompatible_with: e.target.value })}
                  placeholder="misal: AHA/BHA tinggi, Vitamin C pH rendah"
                  className="cluv-input"
                />
              </div>
            </div>

            <label htmlFor="akb-ing-verified" className="akb-checkbox-label">
              <input
                id="akb-ing-verified"
                type="checkbox"
                checked={form.is_verified}
                onChange={(e) => onChange({ ...form, is_verified: e.target.checked })}
                className="akb-checkbox-input"
              />
              <span>Tandai sebagai parameter terverifikasi reviewer</span>
            </label>
          </div>

          <div className="cluv-modal-footer">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="cluv-btn is-outline is-sm"
            >
              Batal
            </button>
            <button type="submit" disabled={isSaving} className="cluv-btn is-primary is-sm">
              {isSaving ? 'Menyimpan...' : 'Simpan Parameter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
