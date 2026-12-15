import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Plus, Zap } from 'lucide-react'
import { buildModelFormFromFeature, isZeroThinkingLockedFeature } from './modelPresets'
import { ModelParamsAndVaultFields } from './ModelParamsAndVaultFields'
import {
  ALLOWED_MODEL_SECRET_NAMES,
  RECOMMENDED_MODELS,
  SUPPORTED_PROVIDERS,
  type ModelConfigRecord,
  type ModelFeatureItem,
  type ModelFormState,
  type ModelParameters,
  type SupportedModelProvider,
} from './types'

interface ModelConfigFormProps {
  features: ModelFeatureItem[]
  configs: ModelConfigRecord[]
  isSaving: boolean
  isTestingForm: boolean
  onSave: (
    form: ModelFormState,
    featureSlug: string,
    baseParams: ModelParameters
  ) => Promise<{ ok: boolean }>
  onTestForm: (form: ModelFormState) => void
}

export function ModelConfigForm({
  features,
  configs,
  isSaving,
  isTestingForm,
  onSave,
  onTestForm,
}: ModelConfigFormProps) {
  const featureSelectId = useId()
  const providerSelectId = useId()
  const modelInputId = useId()
  const secretNameId = useId()
  const secretDatalistId = useId()

  const [form, setForm] = useState<ModelFormState>({
    featureId: '',
    provider: 'google',
    modelName: 'gemini-3.5-flash-lite',
    secretName: 'gemini_api_key',
    secretValue: '',
    thinkingBudget: '',
    temperature: '0.3',
    maxTokens: '8192',
  })
  const [baseParams, setBaseParams] = useState<ModelParameters>({})

  const syncFeatureSelection = useCallback(
    (featureId: string) => {
      const target = features.find((f) => f.id === featureId)
      if (!target) return
      const next = buildModelFormFromFeature(target, configs)
      setForm(next.form)
      setBaseParams(next.baseParams)
    },
    [features, configs]
  )

  useEffect(() => {
    if (!form.featureId && features.length > 0) syncFeatureSelection(features[0].id)
  }, [form.featureId, features, syncFeatureSelection])

  const selectedFeature = useMemo(
    () => features.find((f) => f.id === form.featureId) || null,
    [features, form.featureId]
  )
  const featureSlug = selectedFeature?.slug || ''
  const isThinkingLocked = isZeroThinkingLockedFeature(featureSlug)

  const handleProviderChange = (nextProvider: SupportedModelProvider) => {
    const provMeta = SUPPORTED_PROVIDERS.find((p) => p.value === nextProvider)
    setForm((prev) => ({
      ...prev,
      provider: nextProvider,
      secretName: provMeta?.defaultSecret || prev.secretName,
      modelName: provMeta?.defaultModel || prev.modelName,
      thinkingBudget: nextProvider === 'google' && isThinkingLocked ? '0' : prev.thinkingBudget,
    }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const res = await onSave(form, featureSlug, baseParams)
    if (res.ok) setForm((prev) => ({ ...prev, secretValue: '' }))
  }

  return (
    <section className="cluv-card admin-models-card-last" aria-label="Tambah konfigurasi model AI">
      <div className="admin-models-card-header">
        <div className="cluv-card-icon-wrap is-teal" aria-hidden="true">
          <Plus size={18} />
        </div>
        <div>
          <h2 className="admin-models-card-title">Tambah / Perbarui Konfigurasi Model</h2>
          <p className="admin-models-card-desc">
            Konfigurasi baru menonaktifkan konfigurasi lama pada fitur yang sama sambil menjaga
            preset parameter (`seed`, `top_p`, skema JSON).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="admin-models-form">
        <div className="admin-grid-2col">
          <div>
            <label htmlFor={featureSelectId} className="admin-field-label">
              Target Fitur AI <span className="admin-models-req-mark">*</span>
            </label>
            <select
              id={featureSelectId}
              value={form.featureId}
              onChange={(e) => syncFeatureSelection(e.target.value)}
              className="admin-select"
              required
            >
              <option value="">-- Pilih Fitur --</option>
              {features.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.slug})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={providerSelectId} className="admin-field-label">
              AI Provider (Runtime Terdukung) <span className="admin-models-req-mark">*</span>
            </label>
            <select
              id={providerSelectId}
              value={form.provider}
              onChange={(e) => handleProviderChange(e.target.value as SupportedModelProvider)}
              className="admin-select"
              required
            >
              {SUPPORTED_PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-grid-2col">
          <div>
            <label htmlFor={modelInputId} className="admin-field-label">
              Nama Model AI <span className="admin-models-req-mark">*</span>
            </label>
            <input
              id={modelInputId}
              type="text"
              placeholder="misal: gemini-3.5-flash-lite atau gemini-4-hydrogen"
              value={form.modelName}
              onChange={(e) => setForm((prev) => ({ ...prev, modelName: e.target.value }))}
              className="admin-input"
              required
            />
            <div className="admin-models-rec-wrap">
              <span className="admin-models-rec-label">
                Pilihan Rekomendasi {form.provider.toUpperCase()}:
              </span>
              <div className="admin-models-recommendations">
                {RECOMMENDED_MODELS[form.provider].map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, modelName: m.name }))}
                    className={`admin-models-rec-btn ${form.modelName === m.name ? 'is-active' : ''}`}
                    title={m.desc}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor={secretNameId} className="admin-field-label">
              Nama Rujukan Secret Vault <span className="admin-models-req-mark">*</span>
            </label>
            <input
              id={secretNameId}
              type="text"
              list={secretDatalistId}
              placeholder="gemini_api_key"
              value={form.secretName}
              onChange={(e) => setForm((prev) => ({ ...prev, secretName: e.target.value }))}
              className="admin-input admin-mono"
              required
            />
            <datalist id={secretDatalistId}>
              {ALLOWED_MODEL_SECRET_NAMES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <span className="admin-field-help">
              Allowlist Vault: {ALLOWED_MODEL_SECRET_NAMES.join(', ')}.
            </span>
          </div>
        </div>

        <ModelParamsAndVaultFields
          form={form}
          setForm={setForm}
          featureSlug={featureSlug}
          isThinkingLocked={isThinkingLocked}
        />

        <div className="admin-models-form-actions">
          <button
            type="submit"
            disabled={isSaving || isTestingForm}
            className="cluv-btn is-primary is-sm"
          >
            {isSaving ? 'Menyimpan & Mengaktifkan...' : 'Simpan & Aktifkan Model'}
          </button>

          <button
            type="button"
            onClick={() => onTestForm(form)}
            disabled={
              isSaving || isTestingForm || !form.modelName.trim() || !form.secretName.trim()
            }
            className="cluv-btn is-outline is-sm"
          >
            <Zap size={14} className="cluv-text-gold" aria-hidden="true" />
            <span>{isTestingForm ? 'Sedang Menguji...' : 'Uji Koneksi Sekarang'}</span>
          </button>
        </div>
      </form>
    </section>
  )
}
