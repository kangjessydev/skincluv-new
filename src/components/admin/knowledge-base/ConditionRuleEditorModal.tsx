import { AlertCircle, X } from 'lucide-react'
import {
  CONDITION_FLAG_SUGGESTIONS,
  INGREDIENT_CATEGORY_SUGGESTIONS,
  type ConditionRuleFormState,
  type ConditionRuleSeverity,
} from './types'

interface ConditionRuleEditorModalProps {
  isOpen: boolean
  form: ConditionRuleFormState
  isSaving: boolean
  modalError: string | null
  onChange: (next: ConditionRuleFormState) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function ConditionRuleEditorModal({
  isOpen,
  form,
  isSaving,
  modalError,
  onChange,
  onSubmit,
  onClose,
}: ConditionRuleEditorModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="cluv-modal-box is-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="akb-rule-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="akb-rule-modal-title" className="cluv-modal-title">
              {form.id ? 'Edit Aturan Kondisi Kulit' : 'Tambah Aturan Kondisi Kulit'}
            </h2>
            <p className="cluv-modal-subtitle">
              Pemetaan deterministik kondisi kulit × kategori bahan aktif untuk engine guardrail AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal aturan kondisi kulit"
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
                <label htmlFor="akb-rule-flag" className="cluv-label">
                  Condition Flag *
                </label>
                <input
                  id="akb-rule-flag"
                  list="akb-condition-flags"
                  required
                  value={form.condition_flag}
                  onChange={(e) => onChange({ ...form, condition_flag: e.target.value })}
                  placeholder="barrier_compromised"
                  className="cluv-input"
                />
                <datalist id="akb-condition-flags">
                  {CONDITION_FLAG_SUGGESTIONS.map((flag) => (
                    <option key={flag} value={flag} />
                  ))}
                </datalist>
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-rule-cat" className="cluv-label">
                  Kategori Bahan *
                </label>
                <input
                  id="akb-rule-cat"
                  list="akb-ingredient-cats"
                  required
                  value={form.ingredient_category}
                  onChange={(e) => onChange({ ...form, ingredient_category: e.target.value })}
                  placeholder="Exfoliant-AHA"
                  className="cluv-input"
                />
                <datalist id="akb-ingredient-cats">
                  {INGREDIENT_CATEGORY_SUGGESTIONS.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-rule-severity" className="cluv-label">
                  Tingkat Guardrail *
                </label>
                <select
                  id="akb-rule-severity"
                  value={form.severity}
                  onChange={(e) =>
                    onChange({ ...form, severity: e.target.value as ConditionRuleSeverity })
                  }
                  className="cluv-input"
                >
                  <option value="forbidden_absolute">Dilarang Mutlak (forbidden_absolute)</option>
                  <option value="forbidden_temporarily">
                    Tunda Sementara (forbidden_temporarily)
                  </option>
                  <option value="caution">Perlu Perhatian (caution)</option>
                </select>
              </div>
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-rule-title" className="cluv-label">
                Judul Risiko *
              </label>
              <input
                id="akb-rule-title"
                required
                value={form.risk_title}
                onChange={(e) => onChange({ ...form, risk_title: e.target.value })}
                placeholder="misal: Kontraindikasi: Kerusakan Barrier vs AHA"
                className="cluv-input"
              />
            </div>

            <div className="cluv-field">
              <label htmlFor="akb-rule-rationale" className="cluv-label">
                Penjelasan Mekanisme Risiko *
              </label>
              <textarea
                id="akb-rule-rationale"
                rows={3}
                required
                value={form.clinical_rationale}
                onChange={(e) => onChange({ ...form, clinical_rationale: e.target.value })}
                placeholder="Jelaskan dampak kategori bahan terhadap kondisi kulit ini..."
                className="cluv-input"
              />
            </div>

            <div className="akb-grid-2col">
              <div className="cluv-field">
                <label htmlFor="akb-rule-alt" className="cluv-label">
                  Alternatif Lebih Lembut
                </label>
                <input
                  id="akb-rule-alt"
                  value={form.safe_alternative}
                  onChange={(e) => onChange({ ...form, safe_alternative: e.target.value })}
                  placeholder="misal: Ceramide, Panthenol, Centella Asiatica"
                  className="cluv-input"
                />
              </div>

              <div className="cluv-field">
                <label htmlFor="akb-rule-source" className="cluv-label">
                  Sumber Referensi
                </label>
                <input
                  id="akb-rule-source"
                  value={form.source_ref}
                  onChange={(e) => onChange({ ...form, source_ref: e.target.value })}
                  placeholder="Regulasi BPOM / literatur acuan"
                  className="cluv-input"
                />
              </div>
            </div>

            <label htmlFor="akb-rule-active" className="akb-checkbox-label">
              <input
                id="akb-rule-active"
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => onChange({ ...form, is_active: e.target.checked })}
                className="akb-checkbox-input"
              />
              <span>Aktifkan aturan pada mesin deterministik Skinsistant AI</span>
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
              {isSaving ? 'Menyimpan...' : 'Simpan Aturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
