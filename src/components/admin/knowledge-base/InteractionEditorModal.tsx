import { useId } from 'react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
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
  const formId = useId()

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      size="lg"
      title={form.id ? 'Edit Matriks Interaksi Bahan' : 'Tambah Aturan Interaksi Bahan'}
      description="Aturan kombinasi bahan aktif terverifikasi untuk mencegah jawaban AI yang keliru."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan Interaksi'}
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
          <Field id="akb-int-a" label="Bahan A" required>
            <Input
              id="akb-int-a"
              required
              value={form.ingredient_a}
              onChange={(e) => onChange({ ...form, ingredient_a: e.target.value })}
              placeholder="misal: Retinoid"
            />
          </Field>

          <Field id="akb-int-b" label="Bahan B" required>
            <Input
              id="akb-int-b"
              required
              value={form.ingredient_b}
              onChange={(e) => onChange({ ...form, ingredient_b: e.target.value })}
              placeholder="misal: AHA"
            />
          </Field>

          <Field id="akb-int-severity" label="Tingkat Interaksi" required>
            <Select
              id="akb-int-severity"
              value={form.severity}
              onChange={(e) =>
                onChange({ ...form, severity: e.target.value as InteractionSeverity })
              }
            >
              <option value="fatal">Kontraindikasi Berat (fatal)</option>
              <option value="caution">Perlu Jeda (caution)</option>
              <option value="synergistic">Sinergis (synergistic)</option>
            </Select>
          </Field>
        </div>

        <Field id="akb-int-title" label="Judul Risiko / Sinergi" required>
          <Input
            id="akb-int-title"
            required
            value={form.risk_title}
            onChange={(e) => onChange({ ...form, risk_title: e.target.value })}
            placeholder="misal: Risiko Iritasi Barrier saat Dilayer Bersamaan"
          />
        </Field>

        <Field id="akb-int-desc" label="Penjelasan Interaksi" required>
          <Textarea
            id="akb-int-desc"
            rows={3}
            required
            value={form.risk_description}
            onChange={(e) => onChange({ ...form, risk_description: e.target.value })}
            placeholder="Jelaskan mekanisme interaksi antar dua bahan aktif..."
          />
        </Field>

        <Field id="akb-int-action" label="Panduan Layering & Tindakan" required>
          <Textarea
            id="akb-int-action"
            rows={2}
            required
            value={form.clinical_action}
            onChange={(e) => onChange({ ...form, clinical_action: e.target.value })}
            placeholder="misal: Gunakan pada malam bergantian dan kombinasikan dengan ceramide..."
          />
        </Field>

        <Field id="akb-int-bpom" label="Peringatan Regulasi BPOM (Opsional)">
          <Input
            id="akb-int-bpom"
            value={form.bpom_warning}
            onChange={(e) => onChange({ ...form, bpom_warning: e.target.value })}
            placeholder="Catatan regulasi atau syarat penggunaan resmi jika ada"
          />
        </Field>

        <label
          htmlFor="akb-int-verified"
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground"
        >
          <input
            id="akb-int-verified"
            type="checkbox"
            checked={form.is_verified}
            onChange={(e) => onChange({ ...form, is_verified: e.target.checked })}
            className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
          />
          <span>Tandai aturan interaksi sebagai terverifikasi</span>
        </label>
      </form>
    </Modal>
  )
}
