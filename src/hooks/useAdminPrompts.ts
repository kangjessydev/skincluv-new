import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  activatePromptVersion,
  fetchPromptsData,
  saveNewPromptVersion,
} from '@/components/admin/prompts/promptsService'
import type {
  PromptFeatureItem,
  PromptsFeedback,
  PromptVersionRecord,
} from '@/components/admin/prompts/types'

export function useAdminPrompts() {
  const [features, setFeatures] = useState<PromptFeatureItem[]>([])
  const [activePrompts, setActivePrompts] = useState<Record<string, PromptVersionRecord>>({})
  const [allVersions, setAllVersions] = useState<PromptVersionRecord[]>([])
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null)
  const [draftPrompt, setDraftPrompt] = useState('')
  const [draftNotes, setDraftNotes] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<PromptsFeedback | null>(null)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)
  const selectedFeatureIdRef = useRef<string | null>(null)

  useEffect(() => {
    selectedFeatureIdRef.current = selectedFeatureId
  }, [selectedFeatureId])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadData = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const res = await fetchPromptsData()
      if (!isMountedRef.current || seq !== reqSeqRef.current) return
      setFeatures(res.features)
      setAllVersions(res.allVersions)
      setActivePrompts(res.activePrompts)

      const currentSelected = selectedFeatureIdRef.current
      if (!currentSelected && res.features.length > 0) {
        const first = res.features[0]
        selectedFeatureIdRef.current = first.id
        setSelectedFeatureId(first.id)
        setDraftPrompt(res.activePrompts[first.id]?.system_prompt ?? '')
      } else if (currentSelected) {
        setDraftPrompt(res.activePrompts[currentSelected]?.system_prompt ?? '')
      }
    } catch (err) {
      console.error('[useAdminPrompts] loadData error:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal memuat daftar fitur & versi prompt.'))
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

  const selectFeature = useCallback(
    (featureId: string) => {
      selectedFeatureIdRef.current = featureId
      setSelectedFeatureId(featureId)
      setDraftPrompt(activePrompts[featureId]?.system_prompt ?? '')
      setDraftNotes('')
      setFeedback(null)
    },
    [activePrompts]
  )

  const handleSavePrompt = useCallback(async () => {
    if (!selectedFeatureId || !draftPrompt.trim()) return
    setIsSaving(true)
    setFeedback(null)

    const featureVersions = allVersions.filter((v) => v.feature_id === selectedFeatureId)
    const maxVersion = featureVersions.reduce((max, v) => Math.max(max, v.version || 0), 0)

    const res = await saveNewPromptVersion(
      selectedFeatureId,
      draftPrompt,
      draftNotes,
      maxVersion + 1
    )
    if (!isMountedRef.current) return
    setIsSaving(false)

    if (!res.ok) {
      setFeedback({ type: 'error', message: res.errorMessage || 'Gagal menyimpan prompt.' })
      return
    }
    setFeedback({
      type: 'success',
      message: `Prompt versi v${res.assignedVersion} berhasil disimpan & diaktifkan.`,
    })
    setDraftNotes('')
    await loadData()
  }, [selectedFeatureId, draftPrompt, draftNotes, allVersions, loadData])

  const handleDirectActivate = useCallback(
    async (versionId: string, versionNum: number) => {
      setIsSaving(true)
      setFeedback(null)
      const res = await activatePromptVersion(versionId)
      if (!isMountedRef.current) return
      setIsSaving(false)

      if (!res.ok) {
        setFeedback({ type: 'error', message: res.errorMessage || 'Gagal mengaktifkan versi.' })
        return
      }
      setFeedback({
        type: 'success',
        message: `Prompt versi v${versionNum} berhasil diaktifkan kembali.`,
      })
      await loadData()
    },
    [loadData]
  )

  const selectedFeature = useMemo(
    () => features.find((f) => f.id === selectedFeatureId) || null,
    [features, selectedFeatureId]
  )
  const currentActivePrompt = selectedFeatureId ? activePrompts[selectedFeatureId] || null : null
  const selectedHistory = useMemo(
    () => allVersions.filter((v) => v.feature_id === selectedFeatureId),
    [allVersions, selectedFeatureId]
  )

  return {
    features,
    activePrompts,
    selectedFeatureId,
    selectedFeature,
    currentActivePrompt,
    selectedHistory,
    draftPrompt,
    setDraftPrompt,
    draftNotes,
    setDraftNotes,
    isLoading,
    isSaving,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    selectFeature,
    handleSavePrompt,
    handleDirectActivate,
  }
}
