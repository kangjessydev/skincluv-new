import { useId } from 'react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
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
  {
    id: 'akb-flag-photo',
    field: 'photosensitizing',
    label: 'Fotosensitif (Pemicu Sensitivitas UV)',
  },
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
  const formId = useId()

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      size="lg"
      title={form.id ? 'Kalibrasi Parameter Bahan' : 'Tambah Entri Bahan Baru'}
      description="Acuan deterministik AI & regulasi kosmetik saat mengevaluasi komposisi produk."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            {isSaving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Simpan Bahan'}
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="akb-ing-name" label="Nama Bahan (Kanonikal)" required>
            <Input
              id="akb-ing-name"
              required
              value={form.canonical_name}
              onChange={(e) => onChange({ ...form, canonical_name: e.target.value })}
              placeholder="misal: Niacinamide"
            />
          </Field>

          <Field id="akb-ing-inci" label="Nama Standar INCI">
            <Input
              id="akb-ing-inci"
              value={form.inci_name}
              onChange={(e) => onChange({ ...form, inci_name: e.target.value })}
              placeholder="misal: Niacinamide"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="akb-ing-aliases" label="Sinonim / Alias (pisahkan koma)">
            <Input
              id="akb-ing-aliases"
              value={form.aliases}
              onChange={(e) => onChange({ ...form, aliases: e.target.value })}
              placeholder="misal: Vitamin B3, Nicotinamide"
            />
          </Field>

          <Field id="akb-ing-usage" label="Waktu Pemakaian Disarankan">
            <Select
              id="akb-ing-usage"
              value={form.usage_time}
              onChange={(e) => onChange({ ...form, usage_time: e.target.value as UsageTime })}
            >
              <option value="both">Pagi &amp; Malam (AM &amp; PM)</option>
              <option value="am">Khusus Pagi (AM)</option>
              <option value="pm">Khusus Malam (PM)</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Field id="akb-ing-cat" label="Kategori">
            <Select
              id="akb-ing-cat"
              value={form.category}
              onChange={(e) => onChange({ ...form, category: e.target.value })}
            >
              {INGREDIENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="akb-ing-safety" label="Rating Keamanan">
            <Select
              id="akb-ing-safety"
              value={form.safety_rating}
              onChange={(e) =>
                onChange({ ...form, safety_rating: e.target.value as SafetyRating })
              }
            >
              <option value="aman">Ramah / Risiko Rendah</option>
              <option value="hati">Perlu Perhatian</option>
              <option value="hindari">Hindari</option>
            </Select>
          </Field>

          <Field id="akb-ing-comedo" label="Skor Komedogenik (0–5)">
            <Input
              id="akb-ing-comedo"
              type="number"
              min={0}
              max={5}
              value={form.comedogenic_rating}
              onChange={(e) => onChange({ ...form, comedogenic_rating: Number(e.target.value) })}
              className="tabular-nums"
            />
          </Field>
        </div>

        <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-foreground">
            Flag Regulasi BPOM &amp; Profil Sensitivitas
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {REGULATORY_FLAGS.map((flag) => (
              <label
                key={flag.id}
                htmlFor={flag.id}
                className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground"
              >
                <input
                  id={flag.id}
                  type="checkbox"
                  checked={form[flag.field]}
                  onChange={(e) => onChange({ ...form, [flag.field]: e.target.checked })}
                  className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                />
                <span>{flag.label}</span>
              </label>
            ))}
          </div>
        </div>

        <Field id="akb-ing-desc" label="Deskripsi & Fungsi Bahan">
          <Textarea
            id="akb-ing-desc"
            rows={3}
            value={form.description}
            onChange={(e) => onChange({ ...form, description: e.target.value })}
            placeholder="Penjelasan peran bahan untuk skin barrier, hidrasi, atau kontrol sebum..."
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="akb-ing-funcs" label="Fungsi Utama (pisahkan koma)">
            <Input
              id="akb-ing-funcs"
              value={form.common_functions}
              onChange={(e) => onChange({ ...form, common_functions: e.target.value })}
              placeholder="misal: Mencerahkan, Mengontrol Sebum"
            />
          </Field>

          <Field id="akb-ing-incompat" label="Hindari Dilayer Bersamaan Dengan">
            <Input
              id="akb-ing-incompat"
              value={form.incompatible_with}
              onChange={(e) => onChange({ ...form, incompatible_with: e.target.value })}
              placeholder="misal: AHA/BHA tinggi, Vitamin C pH rendah"
            />
          </Field>
        </div>

        <label
          htmlFor="akb-ing-verified"
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground"
        >
          <input
            id="akb-ing-verified"
            type="checkbox"
            checked={form.is_verified}
            onChange={(e) => onChange({ ...form, is_verified: e.target.checked })}
            className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
          />
          <span>Tandai sebagai parameter terverifikasi reviewer</span>
        </label>
      </form>
    </Modal>
  )
}
