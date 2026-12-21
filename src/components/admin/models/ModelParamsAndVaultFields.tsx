import { useId, type Dispatch, type SetStateAction } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
import { Field, Input, Select } from '@/components/ui'
import type { ModelFormState } from './types'

interface ModelParamsAndVaultFieldsProps {
  form: ModelFormState
  setForm: Dispatch<SetStateAction<ModelFormState>>
  featureSlug: string
  isThinkingLocked: boolean
}

export function ModelParamsAndVaultFields({
  form,
  setForm,
  featureSlug,
  isThinkingLocked,
}: ModelParamsAndVaultFieldsProps) {
  const tempInputId = useId()
  const maxTokensInputId = useId()
  const thinkingSelectId = useId()
  const secretValueId = useId()

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id={tempInputId} label="Temperature (0.0 – 2.0)">
          <Input
            id={tempInputId}
            type="number"
            step="0.1"
            min={0}
            max={2}
            value={form.temperature}
            onChange={(e) => setForm((prev) => ({ ...prev, temperature: e.target.value }))}
            className="tabular-nums"
            required
          />
        </Field>

        <Field id={maxTokensInputId} label="Max Output Tokens (64 – 65536)">
          <Input
            id={maxTokensInputId}
            type="number"
            step="1"
            min={64}
            max={65536}
            value={form.maxTokens}
            onChange={(e) => setForm((prev) => ({ ...prev, maxTokens: e.target.value }))}
            className="tabular-nums"
            required
          />
        </Field>
      </div>

      {form.provider === 'google' && (
        <div className="rounded-xl border border-info/25 bg-info-soft/60 p-4 space-y-2">
          <Field
            id={thinkingSelectId}
            label={
              <span className="inline-flex items-center gap-1.5">
                {isThinkingLocked && <Lock className="h-3.5 w-3.5 text-info" aria-hidden="true" />}
                <span>Thinking Budget (Gemini)</span>
              </span>
            }
            hint={
              isThinkingLocked
                ? `Fitur ${featureSlug} terkunci ke nilai 0 agar respons tetap cepat (< 10 detik).`
                : featureSlug === 'face_analysis'
                  ? 'Biarkan Default Gemini agar analisis wajah AI berjalan optimal.'
                  : 'Tersimpan ke konfigurasi model tanpa menghapus preset seed, top_p, atau skema.'
            }
          >
            <Select
              id={thinkingSelectId}
              value={isThinkingLocked ? '0' : form.thinkingBudget}
              disabled={isThinkingLocked}
              onChange={(e) => setForm((prev) => ({ ...prev, thinkingBudget: e.target.value }))}
            >
              <option value="">
                Default Gemini (Reasoning Penuh — Rekomendasi Face Analysis)
              </option>
              <option value="0">0 — Matikan Reasoning (Ultra Cepat — OCR / Gatekeeper)</option>
              <option value="512">512 Tokens (Reasoning Singkat)</option>
              <option value="1024">1024 Tokens (Reasoning Sedang)</option>
              <option value="2048">2048 Tokens (Reasoning Mendalam)</option>
            </Select>
          </Field>
        </div>
      )}

      <div className="rounded-xl border border-brand-line bg-brand-soft/50 p-4 space-y-2">
        <Field
          id={secretValueId}
          label={
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Nilai Kunci API Baru (Opsional)</span>
            </span>
          }
          hint="Kunci API dienkripsi di server melalui admin-set-api-key dan tidak pernah disimpan di tabel biasa."
        >
          <Input
            id={secretValueId}
            type="password"
            placeholder="Kosongkan bila Kunci API yang tersimpan tidak perlu diubah..."
            value={form.secretValue}
            onChange={(e) => setForm((prev) => ({ ...prev, secretValue: e.target.value }))}
            autoComplete="new-password"
          />
        </Field>
      </div>
    </div>
  )
}
