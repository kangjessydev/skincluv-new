import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  activateModelConfig,
  fetchModelsData,
  saveModelConfigAndVault,
  testModelConnection,
} from '@/components/admin/models/modelsService'
import type {
  ModelConfigRecord,
  ModelFeatureItem,
  ModelFormState,
  ModelParameters,
  ModelsFeedback,
  ModelTestResult,
} from '@/components/admin/models/types'

export function useAdminModels() {
  const [features, setFeatures] = useState<ModelFeatureItem[]>([])
  const [configs, setConfigs] = useState<ModelConfigRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [testingConfigId, setTestingConfigId] = useState<string | null>(null)
  const [isTestingForm, setIsTestingForm] = useState(false)
  const [testResult, setTestResult] = useState<ModelTestResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<ModelsFeedback | null>(null)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 4500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadData = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const res = await fetchModelsData()
      if (!isMountedRef.current || seq !== reqSeqRef.current) return
      setFeatures(res.features)
      setConfigs(res.configs)
    } catch (err) {
      console.error('[useAdminModels] loadData error:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal memuat daftar model dan konfigurasi Vault.'))
      }
    } finally {
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const configurableFeatures = useMemo(
    () => features.filter((f) => f.slug !== 'universal_ai'),
    [features]
  )

  const runTestConnection = useCallback(
    async (params: {
      provider: string
      modelName: string
      secretName: string
      secretValue?: string
      configId?: string
    }) => {
      if (params.configId) setTestingConfigId(params.configId)
      else setIsTestingForm(true)
      setTestResult(null)
      setFeedback(null)

      const res = await testModelConnection(params)
      if (!isMountedRef.current) return
      setTestResult(res)
      setTestingConfigId(null)
      setIsTestingForm(false)
    },
    []
  )

  const handleActivate = useCallback(
    async (config: ModelConfigRecord) => {
      setIsSaving(true)
      setFeedback(null)
      const res = await activateModelConfig(config)
      if (!isMountedRef.current) return
      setIsSaving(false)

      if (!res.ok) {
        setFeedback({ type: 'error', message: res.errorMessage || 'Gagal mengaktifkan model.' })
        return
      }
      setFeedback({ type: 'success', message: `Model ${config.model_name} berhasil diaktifkan.` })
      await loadData()
    },
    [loadData]
  )

  const handleSave = useCallback(
    async (form: ModelFormState, featureSlug: string, baseParams: ModelParameters) => {
      setIsSaving(true)
      setFeedback(null)
      const res = await saveModelConfigAndVault(form, featureSlug, baseParams)
      if (!isMountedRef.current) return { ok: false }
      setIsSaving(false)

      if (!res.ok) {
        setFeedback({ type: 'error', message: res.errorMessage || 'Gagal menyimpan model.' })
        return res
      }
      setFeedback({
        type: 'success',
        message: 'Konfigurasi model berhasil disimpan & diaktifkan.',
      })
      await loadData()
      return res
    },
    [loadData]
  )

  return {
    features,
    configurableFeatures,
    configs,
    isLoading,
    isSaving,
    testingConfigId,
    isTestingForm,
    testResult,
    setTestResult,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    runTestConnection,
    handleActivate,
    handleSave,
  }
}
