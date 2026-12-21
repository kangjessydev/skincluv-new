import { useId } from 'react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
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
  const formId = useId()

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      size="lg"
      title={form.id ? 'Edit Aturan Kondisi Kulit' : 'Tambah Aturan Kondisi Kulit'}
      description="Pemetaan deterministik kondisi kulit × kategori bahan aktif untuk engine guardrail AI."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan Aturan'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4">
        {modalError && (
          <Alert variant="danger" compact>
            {modalError}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Field id="akb-rule-flag" label="Condition Flag" required>
            <Input
              id="akb-rule-flag"
              list="akb-condition-flags"
              required
              value={form.condition_flag}
              onChange={(e) => onChange({ ...form, condition_flag: e.target.value })}
              placeholder="barrier_compromised"
            />
            <datalist id="akb-condition-flags">
              {CONDITION_FLAG_SUGGESTIONS.map((flag) => (
                <option key={flag} value={flag} />
              ))}
            </datalist>
          </Field>

          <Field id="akb-rule-cat" label="Kategori Bahan" required>
            <Input
              id="akb-rule-cat"
              list="akb-ingredient-cats"
              required
              value={form.ingredient_category}
              onChange={(e) => onChange({ ...form, ingredient_category: e.target.value })}
              placeholder="Exfoliant-AHA"
            />
            <datalist id="akb-ingredient-cats">
              {INGREDIENT_CATEGORY_SUGGESTIONS.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </Field>

          <Field id="akb-rule-severity" label="Tingkat Guardrail" required>
            <Select
              id="akb-rule-severity"
              value={form.severity}
              onChange={(e) =>
                onChange({ ...form, severity: e.target.value as ConditionRuleSeverity })
              }
            >
              <option value="forbidden_absolute">Dilarang Mutlak (forbidden_absolute)</option>
              <option value="forbidden_temporarily">Tunda Sementara (forbidden_temporarily)</option>
              <option value="caution">Perlu Perhatian (caution)</option>
            </Select>
          </Field>
        </div>

        <Field id="akb-rule-title" label="Judul Risiko" required>
          <Input
            id="akb-rule-title"
            required
            value={form.risk_title}
            onChange={(e) => onChange({ ...form, risk_title: e.target.value })}
            placeholder="misal: Kontraindikasi: Kerusakan Barrier vs AHA"
          />
        </Field>

        <Field id="akb-rule-rationale" label="Penjelasan Mekanisme Risiko" required>
          <Textarea
            id="akb-rule-rationale"
            rows={3}
            required
            value={form.clinical_rationale}
            onChange={(e) => onChange({ ...form, clinical_rationale: e.target.value })}
            placeholder="Jelaskan dampak kategori bahan terhadap kondisi kulit ini..."
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="akb-rule-alt" label="Alternatif Lebih Lembut">
            <Input
              id="akb-rule-alt"
              value={form.safe_alternative}
              onChange={(e) => onChange({ ...form, safe_alternative: e.target.value })}
              placeholder="misal: Ceramide, Panthenol, Centella Asiatica"
            />
          </Field>

          <Field id="akb-rule-source" label="Sumber Referensi">
            <Input
              id="akb-rule-source"
              value={form.source_ref}
              onChange={(e) => onChange({ ...form, source_ref: e.target.value })}
              placeholder="Regulasi BPOM / literatur acuan"
            />
          </Field>
        </div>

        <label
          htmlFor="akb-rule-active"
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground"
        >
          <input
            id="akb-rule-active"
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => onChange({ ...form, is_active: e.target.checked })}
            className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
          />
          <span>Aktifkan aturan pada mesin deterministik Skinsistant AI</span>
        </label>
      </form>
    </Modal>
  )
}
