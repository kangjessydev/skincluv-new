import { useId, type Dispatch, type SetStateAction } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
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
    <>
      <div className="admin-grid-2col">
        <div>
          <label htmlFor={tempInputId} className="admin-field-label">
            Temperature (0.0 – 2.0)
          </label>
          <input
            id={tempInputId}
            type="number"
            step="0.1"
            min={0}
            max={2}
            value={form.temperature}
            onChange={(e) => setForm((prev) => ({ ...prev, temperature: e.target.value }))}
            className="admin-input cluv-tabular-nums"
            required
          />
        </div>

        <div>
          <label htmlFor={maxTokensInputId} className="admin-field-label">
            Max Output Tokens (64 – 65536)
          </label>
          <input
            id={maxTokensInputId}
            type="number"
            step="1"
            min={64}
            max={65536}
            value={form.maxTokens}
            onChange={(e) => setForm((prev) => ({ ...prev, maxTokens: e.target.value }))}
            className="admin-input cluv-tabular-nums"
            required
          />
        </div>
      </div>

      {form.provider === 'google' && (
        <div className="admin-models-thinking-box">
          <label htmlFor={thinkingSelectId} className="admin-models-thinking-label">
            {isThinkingLocked && <Lock size={12} aria-hidden="true" />} Thinking Budget (Gemini)
          </label>
          <select
            id={thinkingSelectId}
            value={isThinkingLocked ? '0' : form.thinkingBudget}
            disabled={isThinkingLocked}
            onChange={(e) => setForm((prev) => ({ ...prev, thinkingBudget: e.target.value }))}
            className="admin-select admin-models-thinking-select"
          >
            <option value="">
              Default Gemini (Reasoning Penuh — Rekomendasi Face Analysis)
            </option>
            <option value="0">0 — Matikan Reasoning (Ultra Cepat — OCR / Gatekeeper)</option>
            <option value="512">512 Tokens (Reasoning Singkat)</option>
            <option value="1024">1024 Tokens (Reasoning Sedang)</option>
            <option value="2048">2048 Tokens (Reasoning Mendalam)</option>
          </select>
          <span className="admin-models-thinking-help">
            {isThinkingLocked
              ? `Fitur ${featureSlug} terkunci ke thinking_budget = 0 agar respons tetap cepat (< 10 detik).`
              : featureSlug === 'face_analysis'
                ? 'Biarkan Default Gemini agar analisis wajah AI berjalan optimal.'
                : 'Tersimpan ke konfigurasi model tanpa menghapus preset seed, top_p, atau skema.'}
          </span>
        </div>
      )}

      <div className="admin-models-vault-box">
        <div className="admin-models-vault-head">
          <ShieldCheck size={16} className="cluv-text-teal" aria-hidden="true" />
          <label htmlFor={secretValueId} className="admin-models-vault-title">
            Nilai API Key Mentah (Opsional):
          </label>
        </div>
        <input
          id={secretValueId}
          type="password"
          placeholder="Kosongkan bila secret di Vault tidak perlu diubah..."
          value={form.secretValue}
          onChange={(e) => setForm((prev) => ({ ...prev, secretValue: e.target.value }))}
          className="admin-input"
          autoComplete="new-password"
        />
        <p className="admin-models-vault-help">
          API Key dienkripsi ke Supabase Vault via <code>admin-set-api-key</code> dan tidak pernah
          disimpan di tabel biasa.
        </p>
      </div>
    </>
  )
}
