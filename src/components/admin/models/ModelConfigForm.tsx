import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Plus, Zap } from 'lucide-react'
import { Button, Card, Field, Input, Select } from '@/components/ui'
import { cn } from '@/lib/utils'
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
    modelName: 'gemini-2.5-flash-lite',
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
    if (features.length === 0) return
    if (!form.featureId || !features.some((f) => f.id === form.featureId)) {
      syncFeatureSelection(features[0].id)
    }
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
    <Card size="none" className="overflow-hidden" aria-label="Tambah konfigurasi model AI">
      <div className="flex items-start gap-3 border-b border-border p-5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
        >
          <Plus className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Tambah / Perbarui Konfigurasi Model
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Konfigurasi baru menonaktifkan konfigurasi lama pada fitur yang sama sambil menjaga
            preset parameter (seed, top_p, skema JSON).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field id={featureSelectId} label="Target Fitur AI" required>
            <Select
              id={featureSelectId}
              value={form.featureId}
              onChange={(e) => syncFeatureSelection(e.target.value)}
              required
            >
              <option value="">-- Pilih Fitur --</option>
              {features.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.slug})
                </option>
              ))}
            </Select>
          </Field>

          <Field id={providerSelectId} label="AI Provider (Runtime Terdukung)" required>
            <Select
              id={providerSelectId}
              value={form.provider}
              onChange={(e) => handleProviderChange(e.target.value as SupportedModelProvider)}
              required
            >
              {SUPPORTED_PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Field id={modelInputId} label="Nama Model AI" required>
              <Input
                id={modelInputId}
                type="text"
                placeholder="misal: gemini-2.5-flash-lite atau gpt-6-luna"
                value={form.modelName}
                onChange={(e) => setForm((prev) => ({ ...prev, modelName: e.target.value }))}
                required
              />
            </Field>
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-muted-foreground">
                Pilihan Rekomendasi {form.provider.toUpperCase()}:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RECOMMENDED_MODELS[form.provider].map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, modelName: m.name }))}
                    title={m.desc}
                    className={cn(
                      'inline-flex cursor-pointer items-center rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      form.modelName === m.name
                        ? 'border-brand-line bg-brand-soft text-brand-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Field
            id={secretNameId}
            label="Nama Kunci API"
            hint={`Daftar Kunci API yang diizinkan: ${ALLOWED_MODEL_SECRET_NAMES.join(', ')}.`}
            required
          >
            <Input
              id={secretNameId}
              type="text"
              list={secretDatalistId}
              placeholder="gemini_api_key"
              value={form.secretName}
              onChange={(e) => setForm((prev) => ({ ...prev, secretName: e.target.value }))}
              className="font-mono text-xs"
              required
            />
            <datalist id={secretDatalistId}>
              {ALLOWED_MODEL_SECRET_NAMES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>
        </div>

        <ModelParamsAndVaultFields
          form={form}
          setForm={setForm}
          featureSlug={featureSlug}
          isThinkingLocked={isThinkingLocked}
        />

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={isSaving}
            disabled={isTestingForm}
          >
            {isSaving ? 'Menyimpan & Mengaktifkan...' : 'Simpan & Aktifkan Model'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onTestForm(form)}
            loading={isTestingForm}
            disabled={isSaving || !form.modelName.trim() || !form.secretName.trim()}
            iconLeft={!isTestingForm ? <Zap className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> : undefined}
          >
            {isTestingForm ? 'Sedang Menguji...' : 'Uji Koneksi Sekarang'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
