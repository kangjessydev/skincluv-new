import { AlertCircle, Check, Copy, Trash2, X } from 'lucide-react'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import { FORMULA_CATEGORIES, type FormulaEditFormState, type ProductFormulaItem } from './types'

interface FormulaDetailModalProps {
  formula: ProductFormulaItem | null
  copiedHash: boolean
  onCopyHash: (hash: string) => void
  onClose: () => void
}

export function FormulaDetailModal({
  formula,
  copiedHash,
  onCopyHash,
  onClose,
}: FormulaDetailModalProps) {
  if (!formula) return null

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content apf-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apf-detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="apf-detail-modal-title" className="cluv-modal-title">
              Detail Formula Skincare &amp; Cache
            </h2>
            <p className="cluv-modal-subtitle">
              {[formula.product_name, formula.brand, formula.category].filter(Boolean).join(' • ')}{' '}
              — Diperbarui:{' '}
              <span className="cluv-tabular-nums">{formatWibBriefDate(formula.updated_at)}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="cluv-modal-close-btn" aria-label="Tutup modal detail formula">
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <div className="apf-hash-box">
            <div className="apf-hash-meta">
              <div className="apf-hash-label">Formula Semantic Hash</div>
              <code className="apf-hash-code">{formula.formula_hash}</code>
            </div>
            <button
              type="button"
              onClick={() => onCopyHash(formula.formula_hash)}
              className={`cluv-btn is-outline is-sm apf-copy-btn ${copiedHash ? 'is-copied' : ''}`}
            >
              {copiedHash ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedHash ? 'Tersalin' : 'Salin Hash'}</span>
            </button>
          </div>

          <div className="cluv-stat-grid cols-3 apf-modal-stat-grid">
            <div className="apf-modal-stat-box">
              <div className="apf-modal-stat-label">Skor Keamanan Formula</div>
              <div className="apf-modal-stat-val is-teal cluv-tabular-nums">
                {formula.overall_safety_score !== null ? `${formula.overall_safety_score} / 100` : 'Belum Dinilai'}
              </div>
            </div>
            <div className="apf-modal-stat-box">
              <div className="apf-modal-stat-label">Frekuensi Cache Hit</div>
              <div className="apf-modal-stat-val cluv-tabular-nums">
                {formula.scan_hit_count.toLocaleString('id-ID')} kali
              </div>
            </div>
            <div className="apf-modal-stat-box">
              <div className="apf-modal-stat-label">Token Terhemat</div>
              <div className="apf-modal-stat-val is-gold cluv-tabular-nums">
                {formula.estimated_tokens_saved.toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div>
            <div className="apf-section-heading">
              Bahan Terurai ({formula.ingredients_list.length} bahan) •{' '}
              {formula.is_verified ? 'Terverifikasi' : 'Auto-Indexed'}
            </div>
            <div className="apf-ingredients-detail-list">
              {formula.ingredients_list.length > 0 ? (
                formula.ingredients_list.map((ing, pos) => (
                  <span key={`${ing}-${pos}`} className="apf-tag-pill is-detail">{ing}</span>
                ))
              ) : (
                <span className="apf-muted-dash">Daftar bahan kosong.</span>
              )}
            </div>
          </div>

          <div>
            <div className="apf-section-heading">Breakdown JSON Tersimpan</div>
            <pre className="apf-code-preview">{JSON.stringify(formula.ingredients_breakdown ?? [], null, 2)}</pre>
          </div>
        </div>

        <div className="cluv-modal-footer">
          <button type="button" onClick={onClose} className="cluv-btn is-outline is-sm">Tutup</button>
        </div>
      </div>
    </div>
  )
}

interface FormulaEditModalProps {
  isOpen: boolean
  form: FormulaEditFormState
  isSaving: boolean
  modalError: string | null
  onChange: (next: FormulaEditFormState) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function FormulaEditModal({
  isOpen,
  form,
  isSaving,
  modalError,
  onChange,
  onSubmit,
  onClose,
}: FormulaEditModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="cluv-modal-content apf-modal-edit"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apf-edit-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <h2 id="apf-edit-modal-title" className="cluv-modal-title">Edit Metadata Formula</h2>
          <button type="button" onClick={onClose} disabled={isSaving} className="cluv-modal-close-btn" aria-label="Tutup modal edit formula">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="cluv-modal-body apf-modal-form">
            {modalError && (
              <div className="cluv-alert is-danger">
                <AlertCircle size={18} />
                <span>{modalError}</span>
              </div>
            )}

            <div className="cluv-field">
              <label htmlFor="apf-edit-name" className="cluv-label">Nama Produk *</label>
              <input
                id="apf-edit-name"
                required
                value={form.product_name}
                onChange={(e) => onChange({ ...form, product_name: e.target.value })}
                className="cluv-input"
              />
            </div>

            <div className="apf-grid-2col">
              <div className="cluv-field">
                <label htmlFor="apf-edit-brand" className="cluv-label">Brand / Merek</label>
                <input
                  id="apf-edit-brand"
                  value={form.brand}
                  onChange={(e) => onChange({ ...form, brand: e.target.value })}
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="apf-edit-category" className="cluv-label">Kategori Produk</label>
                <input
                  id="apf-edit-category"
                  list="apf-category-list"
                  value={form.category}
                  onChange={(e) => onChange({ ...form, category: e.target.value })}
                  placeholder="misal: Sunscreen"
                  className="cluv-input"
                />
                <datalist id="apf-category-list">
                  {FORMULA_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="cluv-field">
              <label htmlFor="apf-edit-score" className="cluv-label">Skor Keamanan Formula (0–100)</label>
              <input
                id="apf-edit-score"
                type="number"
                min={0}
                max={100}
                value={form.overall_safety_score}
                onChange={(e) => onChange({ ...form, overall_safety_score: e.target.value })}
                placeholder="Kosongkan jika belum ada skor"
                className="cluv-input cluv-tabular-nums"
              />
            </div>

            <label htmlFor="apf-edit-verified" className="apf-checkbox-label">
              <input
                id="apf-edit-verified"
                type="checkbox"
                checked={form.is_verified}
                onChange={(e) => onChange({ ...form, is_verified: e.target.checked })}
              />
              <span>Tandai formula terverifikasi oleh reviewer</span>
            </label>
          </div>

          <div className="cluv-modal-footer">
            <button type="button" onClick={onClose} disabled={isSaving} className="cluv-btn is-outline is-sm">Batal</button>
            <button type="submit" disabled={isSaving} className="cluv-btn is-primary is-sm">
              {isSaving ? 'Menyimpan...' : 'Simpan Metadata'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface FormulaDeleteModalProps {
  formula: ProductFormulaItem | null
  isDeleting: boolean
  onConfirm: () => void
  onClose: () => void
}

export function FormulaDeleteModal({
  formula,
  isDeleting,
  onConfirm,
  onClose,
}: FormulaDeleteModalProps) {
  if (!formula) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isDeleting && onClose()}>
      <div
        className="cluv-modal-content apf-modal-delete"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apf-delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <h2 id="apf-delete-modal-title" className="cluv-modal-title">Hapus Cache Formula</h2>
          <button type="button" onClick={onClose} disabled={isDeleting} className="cluv-modal-close-btn" aria-label="Tutup modal konfirmasi hapus">
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <p className="apf-delete-copy">
            Yakin ingin menghapus cache formula <strong>&quot;{formula.product_name}&quot;</strong>?
            Pemindaian berikutnya atas produk ini akan dievaluasi ulang oleh AI.
          </p>
        </div>

        <div className="cluv-modal-footer">
          <button type="button" onClick={onClose} disabled={isDeleting} className="cluv-btn is-outline is-sm">Batal</button>
          <button type="button" onClick={onConfirm} disabled={isDeleting} className="cluv-btn is-primary is-sm apf-btn-danger-fill">
            <Trash2 size={14} />
            <span>{isDeleting ? 'Menghapus...' : 'Hapus Permanen'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
