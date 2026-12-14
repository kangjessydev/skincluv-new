import { AlertCircle, X } from 'lucide-react'
import type { InteractionFormState, InteractionSeverity } from './types'

interface InteractionEditorModalProps {
  isOpen: boolean
  form: InteractionFormState
  isSaving: boolean
  modalError: string | null
  onChange: (next: InteractionFormState) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function InteractionEditorModal({
  isOpen,
  form,
  isSaving,
  modalError,
  onChange,
  onSubmit,
  onClose,
}: InteractionEditorModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="cluv-modal-box is-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="akb-int-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="akb-int-modal-title" className="cluv-modal-title">
              {form.id ? 'Edit Matriks Interaksi Bahan' : 'Tambah Aturan Interaksi Bahan'}
            </h2>
            <p className="cluv-modal-subtitle">
              Ground truth deterministik kombinasi bahan aktif (Invarian 6 — anti-halusinasi LLM).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal interaksi bahan"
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

            <div className="akb-grid-3col">
              <div className="cluv-field">
                <label htmlFor="akb-int-a" className="cluv-label">
                  Bahan A *
                </label>
                <input
                  id="akb-int-a"
                  required
                  value={form.ingredient_a}
                  onChange={(e) => onChange({ ...form, ingredient_a: e.target.value })}
                  placeholder="misal: Retinoid"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-int-b" className="cluv-label">
                  Bahan B *
                </label>
                <input
                  id="akb-int-b"
                  required
                  value={form.ingredient_b}
                  onChange={(e) => onChange({ ...form, ingredient_b: e.target.value })}
                  placeholder="misal: AHA"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-int-severity" className="cluv-label">
                  Tingkat Interaksi *
                </label>
                <select
                  id="akb-int-severity"
                  value={form.severity}
                  onChange={(e) =>
                    onChange({ ...form, severity: e.target.value as InteractionSeverity })
                  }
                  className="cluv-input"
                >
                  <option value="fatal">Kontraindikasi Berat (fatal)</option>
                  <option value="caution">Perlu Jeda (caution)</option>
                  <option value="synergistic">Sinergis (synergistic)</option>
                </select>
              </div>
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-int-title" className="cluv-label">
                Judul Risiko / Sinergi *
              </label>
              <input
                id="akb-int-title"
                required
                value={form.risk_title}
                onChange={(e) => onChange({ ...form, risk_title: e.target.value })}
                placeholder="misal: Risiko Iritasi Barrier saat Dilayer Bersamaan"
                className="cluv-input"
              />
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-int-desc" className="cluv-label">
                Penjelasan Interaksi *
              </label>
              <textarea
                id="akb-int-desc"
                rows={3}
                required
                value={form.risk_description}
                onChange={(e) => onChange({ ...form, risk_description: e.target.value })}
                placeholder="Jelaskan mekanisme interaksi antar dua bahan aktif..."
                className="cluv-input"
              />
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-int-action" className="cluv-label">
                Panduan Layering &amp; Tindakan *
              </label>
              <textarea
                id="akb-int-action"
                rows={2}
                required
                value={form.clinical_action}
                onChange={(e) => onChange({ ...form, clinical_action: e.target.value })}
                placeholder="misal: Gunakan pada malam bergantian dan kombinasikan dengan ceramide..."
                className="cluv-input"
              />
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-int-bpom" className="cluv-label">
                Peringatan Regulasi BPOM (Opsional)
              </label>
              <input
                id="akb-int-bpom"
                value={form.bpom_warning}
                onChange={(e) => onChange({ ...form, bpom_warning: e.target.value })}
                placeholder="Catatan regulasi atau syarat penggunaan resmi jika ada"
                className="cluv-input"
              />
            </div>

            <label htmlFor="akb-int-verified" className="akb-checkbox-label">
              <input
                id="akb-int-verified"
                type="checkbox"
                checked={form.is_verified}
                onChange={(e) => onChange({ ...form, is_verified: e.target.checked })}
                className="akb-checkbox-input"
              />
              <span>Tandai aturan interaksi sebagai terverifikasi</span>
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
              {isSaving ? 'Menyimpan...' : 'Simpan Interaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
