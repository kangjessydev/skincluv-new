import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { getWibDateKey } from '@/utils/wibTime'
import {
  buildSanitizedJsonlExport,
  computeDatasetMetrics,
  downloadJsonlFile,
  filterTrainingDatasets,
  formatIdealResponse,
  parseDomainTags,
  patchDatasetInList,
} from '@/components/admin/training-datasets/trainingDatasetHelpers'
import {
  deleteTrainingDataset,
  fetchTrainingDatasets,
  recordTrainingAuditLog,
  updateDatasetExemplar,
  updateDatasetMetadata,
  updateDatasetTier,
} from '@/components/admin/training-datasets/trainingDatasetsService'
import type {
  DatasetFeedback,
  FeatureFilterValue,
  QualityTier,
  TierFilterValue,
  TrainingDatasetItem,
} from '@/components/admin/training-datasets/types'

export function useAdminTrainingDatasets() {
  const [datasets, setDatasets] = useState<TrainingDatasetItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [featureFilter, setFeatureFilter] = useState<FeatureFilterValue>('all')
  const [tierFilter, setTierFilter] = useState<TierFilterValue>('all')
  const [selectedDataset, setSelectedDataset] = useState<TrainingDatasetItem | null>(null)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [exportConsentChecked, setExportConsentChecked] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TrainingDatasetItem | null>(null)
  const [scoreDraft, setScoreDraft] = useState('1')
  const [tagsDraft, setTagsDraft] = useState('')
  const [detailError, setDetailError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [isMutating, setIsMutating] = useState(false)
  const [copiedResponse, setCopiedResponse] = useState(false)
  const [feedback, setFeedback] = useState<DatasetFeedback | null>(null)

  const requestSeqRef = useRef(0)
  const copyTimerRef = useRef<number | null>(null)

  const clearCopyTimer = useCallback(() => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }, [])

  useEffect(() => clearCopyTimer, [clearCopyTimer])

  const loadDatasets = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    setFeedback(null)
    try {
      const items = await fetchTrainingDatasets()
      if (seq === requestSeqRef.current) setDatasets(items)
    } catch (err) {
      if (seq === requestSeqRef.current) {
        setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal memuat dataset.') })
      }
    } finally {
      if (seq === requestSeqRef.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDatasets()
  }, [loadDatasets])

  useEffect(() => {
    if (!selectedDataset && !isExportModalOpen && !deleteTarget) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isMutating) return
      if (deleteTarget) setDeleteTarget(null)
      else if (isExportModalOpen) setIsExportModalOpen(false)
      else if (selectedDataset) setSelectedDataset(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedDataset, isExportModalOpen, deleteTarget, isMutating])

  const filtered = useMemo(
    () => filterTrainingDatasets(datasets, searchQuery, featureFilter, tierFilter),
    [datasets, searchQuery, featureFilter, tierFilter]
  )
  const metrics = useMemo(() => computeDatasetMetrics(datasets), [datasets])
  const exportPreview = useMemo(() => buildSanitizedJsonlExport(filtered), [filtered])

  const applyPatch = (id: string, patch: Partial<TrainingDatasetItem>) => {
    setDatasets((prev) => patchDatasetInList(prev, id, patch))
    setSelectedDataset((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev))
  }

  const openDetailModal = (item: TrainingDatasetItem) => {
    clearCopyTimer()
    setSelectedDataset(item)
    setScoreDraft(String(item.quality_score))
    setTagsDraft(item.domain_tags.join(', '))
    setDetailError(null)
    setCopiedResponse(false)
  }

  const closeDetailModal = () => {
    if (isMutating) return
    clearCopyTimer()
    setSelectedDataset(null)
    setDetailError(null)
  }

  const openExportModal = () => {
    setExportConsentChecked(false)
    setFeedback(null)
    setIsExportModalOpen(true)
  }

  const handleToggleExemplar = async (item: TrainingDatasetItem) => {
    if (updatingId) return
    const nextValue = !item.is_few_shot_exemplar
    setUpdatingId(item.id)
    setFeedback(null)
    try {
      await updateDatasetExemplar(item.id, nextValue)
      applyPatch(item.id, { is_few_shot_exemplar: nextValue })
      setFeedback({
        type: 'success',
        message: `Few-Shot Exemplar berhasil ${nextValue ? 'diaktifkan' : 'dinonaktifkan'}.`,
      })
    } catch (err) {
      setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal mengubah exemplar.') })
    } finally {
      setUpdatingId(null)
    }
  }

  const handleUpdateTier = async (id: string, tier: QualityTier) => {
    if (isMutating) return
    setIsMutating(true)
    setDetailError(null)
    try {
      await updateDatasetTier(id, tier)
      applyPatch(id, { quality_tier: tier })
      setFeedback({ type: 'success', message: `Tier diubah menjadi "${tier.toUpperCase()}".` })
    } catch (err) {
      setDetailError(sanitizeAdminError(err, 'Gagal mengubah tier kualitas.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDataset || isMutating) return
    const parsedScore = Number(scoreDraft.trim())
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 1) {
      setDetailError('Quality score harus berupa angka antara 0.0 hingga 1.0.')
      return
    }
    const nextScore = Math.round(parsedScore * 100) / 100
    const nextTags = parseDomainTags(tagsDraft)
    setIsMutating(true)
    setDetailError(null)
    try {
      await updateDatasetMetadata(selectedDataset.id, nextScore, nextTags)
      applyPatch(selectedDataset.id, { quality_score: nextScore, domain_tags: nextTags })
      setFeedback({ type: 'success', message: 'Metadata skor dan tags berhasil diperbarui.' })
    } catch (err) {
      setDetailError(sanitizeAdminError(err, 'Gagal memperbarui metadata sampel dataset.'))
    } finally {
      setIsMutating(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isMutating) return
    const targetId = deleteTarget.id
    setIsMutating(true)
    setFeedback(null)
    try {
      await deleteTrainingDataset(targetId)
      setDatasets((prev) => prev.filter((d) => d.id !== targetId))
      setSelectedDataset((prev) => (prev?.id === targetId ? null : prev))
      setDeleteTarget(null)
      setFeedback({ type: 'success', message: 'Sampel dataset berhasil dihapus permanen.' })
    } catch (err) {
      setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal menghapus sampel.') })
    } finally {
      setIsMutating(false)
    }
  }

  const handleConfirmExport = async () => {
    if (isMutating || !exportConsentChecked || exportPreview.exportedCount === 0) return
    setIsMutating(true)
    try {
      const ok = downloadJsonlFile(exportPreview.lines, `skincluv_training_curated_${getWibDateKey()}.jsonl`)
      if (!ok) {
        setFeedback({ type: 'error', message: 'Browser gagal membuat berkas JSONL.' })
        return
      }
      await recordTrainingAuditLog('EXPORT_TRAINING_DATASET', null, {
        exported_count: exportPreview.exportedCount,
        skipped_candidate_count: exportPreview.skippedCandidateCount,
        redaction_count: exportPreview.redactionCount,
        feature_filter: featureFilter,
        tier_filter: tierFilter,
      })
      setIsExportModalOpen(false)
      setFeedback({
        type: 'success',
        message: `Berhasil mengunduh ${exportPreview.exportedCount} sampel terkurasi (${exportPreview.redactionCount} PII disamarkan, ${exportPreview.skippedCandidateCount} candidate dilewati).`,
      })
    } finally {
      setIsMutating(false)
    }
  }

  const handleCopyResponse = async () => {
    if (!selectedDataset) return
    try {
      await navigator.clipboard.writeText(formatIdealResponse(selectedDataset.ideal_response))
      clearCopyTimer()
      setCopiedResponse(true)
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedResponse(false)
        copyTimerRef.current = null
      }, 2000)
    } catch {
      setDetailError('Gagal menyalin output ke clipboard browser.')
    }
  }

  return {
    datasets, filtered, metrics, exportPreview, isLoading,
    searchQuery, setSearchQuery, featureFilter, setFeatureFilter, tierFilter, setTierFilter,
    selectedDataset, isExportModalOpen, exportConsentChecked, setExportConsentChecked,
    deleteTarget, setDeleteTarget, scoreDraft, setScoreDraft, tagsDraft, setTagsDraft,
    detailError, updatingId, isMutating, copiedResponse, feedback,
    loadDatasets, openDetailModal, closeDetailModal, openExportModal,
    closeExportModal: () => { if (!isMutating) setIsExportModalOpen(false) },
    handleToggleExemplar, handleUpdateTier, handleSaveMetadata,
    handleConfirmDelete, handleConfirmExport, handleCopyResponse,
  }
}
