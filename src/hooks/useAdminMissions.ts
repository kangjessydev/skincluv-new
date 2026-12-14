import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Json } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  EMPTY_MISSION_FORM,
  extractMissionMeta,
  missionToForm,
  type AdminMission,
  type MissionFeedback,
  type MissionFormState,
  type MissionMetrics,
  type MissionStatusFilter,
  type MissionTypeFilter,
} from '@/components/admin/missions/types'
import {
  fetchAdminMissions,
  saveAdminMission,
  toggleAdminMissionActive,
  validateMissionForm,
} from '@/components/admin/missions/missionsService'

export function useAdminMissions() {
  const [missions, setMissions] = useState<AdminMission[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<MissionTypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<MissionStatusFilter>('all')
  const [form, setForm] = useState<MissionFormState>(EMPTY_MISSION_FORM)
  const [editingMeta, setEditingMeta] = useState<Json>({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<MissionFeedback | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const requestSeqRef = useRef(0)

  const loadMissions = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    try {
      const items = await fetchAdminMissions()
      if (seq === requestSeqRef.current) {
        setMissions(items)
      }
    } catch (err) {
      if (seq === requestSeqRef.current) {
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal memuat daftar Misi Glow.'),
        })
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadMissions()
  }, [loadMissions])

  useEffect(() => {
    if (!isModalOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        setFormError(null)
        setIsModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen, isSaving])

  const metrics = useMemo<MissionMetrics>(() => {
    const total = missions.length
    const activeList = missions.filter((m) => m.is_active)
    const triggered = missions.filter((m) => Boolean(extractMissionMeta(m.metadata).action)).length
    const activeRewardPool = activeList.reduce((acc, m) => acc + m.coin_reward, 0)
    return {
      total,
      active: activeList.length,
      triggered,
      activeRewardPool,
    }
  }, [missions])

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return missions.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false
      if (statusFilter === 'active' && !m.is_active) return false
      if (statusFilter === 'inactive' && m.is_active) return false
      if (!q) return true

      const { action } = extractMissionMeta(m.metadata)
      return (
        m.name.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        (m.description ?? '').toLowerCase().includes(q) ||
        action.toLowerCase().includes(q)
      )
    })
  }, [missions, searchQuery, typeFilter, statusFilter])

  const openCreateModal = () => {
    setForm(EMPTY_MISSION_FORM)
    setEditingMeta({})
    setFeedback(null)
    setFormError(null)
    setIsModalOpen(true)
  }

  const openEditModal = (mission: AdminMission) => {
    setForm(missionToForm(mission))
    setEditingMeta(mission.metadata ?? {})
    setFeedback(null)
    setFormError(null)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (isSaving) return
    setFormError(null)
    setIsModalOpen(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving) return

    const validationError = validateMissionForm(form)
    if (validationError) {
      setFormError(validationError)
      return
    }

    setIsSaving(true)
    setFormError(null)
    setFeedback(null)
    try {
      await saveAdminMission(form, editingMeta)
      setFeedback({
        type: 'success',
        message: form.id
          ? 'Konfigurasi misi berhasil diperbarui.'
          : 'Misi baru berhasil ditambahkan.',
      })
      setIsModalOpen(false)
      await loadMissions()
    } catch (err) {
      setFormError(sanitizeAdminError(err, 'Gagal menyimpan konfigurasi misi.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (mission: AdminMission) => {
    if (togglingId) return
    const nextActive = !mission.is_active
    setTogglingId(mission.id)
    setFeedback(null)
    try {
      await toggleAdminMissionActive(mission.id, nextActive)
      setFeedback({
        type: 'success',
        message: `Misi "${mission.name}" berhasil ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
      })
      await loadMissions()
    } catch (err) {
      setFeedback({
        type: 'error',
        message: sanitizeAdminError(err, 'Gagal mengubah status misi.'),
      })
    } finally {
      setTogglingId(null)
    }
  }

  return {
    missions,
    filteredMissions,
    metrics,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    form,
    setForm,
    isModalOpen,
    isLoading,
    isSaving,
    togglingId,
    feedback,
    formError,
    loadMissions,
    openCreateModal,
    openEditModal,
    closeModal,
    handleSave,
    handleToggleActive,
  }
}
