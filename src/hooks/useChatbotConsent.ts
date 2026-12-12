// src/hooks/useChatbotConsent.ts
// Stateful UU PDP memory consent, scan-context consent, and clinical memory list hook.

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  deleteSingleMemoryDb,
  loadChatbotConsent,
  loadClinicalMemories,
  updateMemoryConsentDb,
  updateScanConsentRpc,
  wipeAllMemoriesAndSummaries,
} from '@/lib/chatbotPersistence'
import type { Profile } from '@/types/database'
import {
  BANNER_BUBBLE_THRESHOLD,
  type ChatToastNotice,
  type ClinicalMemory,
} from '@/pages/app/chatbotTypes'

interface UseChatbotConsentParams {
  userId?: string
  profile: Profile | null
  setProfile: (profile: Profile | null) => void
  messageCount: number
  onToast: (notice: ChatToastNotice) => void
}

export function useChatbotConsent({
  userId,
  profile,
  setProfile,
  messageCount,
  onToast,
}: UseChatbotConsentParams) {
  const [clinicalMemories, setClinicalMemories] = useState<ClinicalMemory[]>([])
  const [isLoadingMemories, setIsLoadingMemories] = useState(false)
  const [memoryConsent, setMemoryConsent] = useState<boolean | null>(
    profile?.chatbot_memory_consent ?? null
  )
  const [scanMasterConsent, setScanMasterConsent] = useState<boolean | null>(null)
  const [scanFaceConsent, setScanFaceConsent] = useState(true)
  const [scanProductConsent, setScanProductConsent] = useState(true)
  const [showConsentBanner, setShowConsentBanner] = useState(false)

  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (profile?.chatbot_memory_consent !== undefined) {
      setMemoryConsent(profile.chatbot_memory_consent ?? null)
    }
  }, [profile?.chatbot_memory_consent])

  useEffect(() => {
    if (!userId) return
    const bannerKey = `memory_banner_shown_${userId}`
    if (
      memoryConsent !== true &&
      messageCount === BANNER_BUBBLE_THRESHOLD &&
      !sessionStorage.getItem(bannerKey)
    ) {
      setShowConsentBanner(true)
      sessionStorage.setItem(bannerKey, '1')
    }
  }, [messageCount, memoryConsent, userId])

  useEffect(() => {
    if (!userId) return
    void loadChatbotConsent(userId).then((snap) => {
      if (!snap) return
      if (snap.memoryConsent !== undefined) setMemoryConsent(snap.memoryConsent)
      if (snap.scanMasterConsent !== undefined) setScanMasterConsent(snap.scanMasterConsent)
      setScanFaceConsent(snap.scanFaceConsent)
      setScanProductConsent(snap.scanProductConsent)
    })
  }, [userId])

  const fetchClinicalMemories = useCallback(async () => {
    if (!userId) return
    setIsLoadingMemories(true)
    try {
      setClinicalMemories(await loadClinicalMemories(userId))
    } catch (err) {
      console.error('Failed to fetch clinical memories:', err)
    } finally {
      setIsLoadingMemories(false)
    }
  }, [userId])

  useEffect(() => {
    void fetchClinicalMemories()
  }, [fetchClinicalMemories])

  const scheduleMemoryRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
    refreshTimerRef.current = setTimeout(() => {
      void fetchClinicalMemories()
    }, 1500)
  }, [fetchClinicalMemories])

  const handleSetScanConsent = async (master: boolean, face?: boolean, product?: boolean) => {
    if (!userId) return
    const faceVal = face ?? scanFaceConsent
    const prodVal = product ?? scanProductConsent
    if (!(await updateScanConsentRpc(master, faceVal, prodVal))) {
      onToast({ variant: 'error', message: 'Gagal memperbarui izin riwayat scan.' })
      return
    }
    setScanMasterConsent(master)
    setScanFaceConsent(faceVal)
    setScanProductConsent(prodVal)
  }

  const handleSetMemoryConsent = async (consent: boolean) => {
    if (!userId) return
    if (!(await updateMemoryConsentDb(userId, consent))) {
      onToast({ variant: 'error', message: 'Gagal memperbarui preferensi memori.' })
      return
    }
    setMemoryConsent(consent)
    setShowConsentBanner(false)
    if (profile) setProfile({ ...profile, chatbot_memory_consent: consent })

    if (!consent) {
      const wiped = await wipeAllMemoriesAndSummaries(userId)
      if (!wiped) {
        onToast({ variant: 'error', message: 'Sebagian data memori gagal dihapus.' })
        return
      }
      setClinicalMemories([])
    } else {
      void fetchClinicalMemories()
    }
  }

  const handleDeleteSingleMemory = async (memId: string) => {
    if (!userId) return
    if (!(await deleteSingleMemoryDb(userId, memId))) {
      onToast({ variant: 'error', message: 'Gagal menghapus catatan memori.' })
      return
    }
    setClinicalMemories((prev) => prev.filter((m) => m.id !== memId))
  }

  const clearAllMemories = async () => {
    if (!userId) return false
    const ok = await wipeAllMemoriesAndSummaries(userId)
    if (ok) setClinicalMemories([])
    return ok
  }

  return {
    clinicalMemories,
    isLoadingMemories,
    memoryConsent,
    scanMasterConsent,
    scanFaceConsent,
    scanProductConsent,
    showConsentBanner,
    fetchClinicalMemories,
    scheduleMemoryRefresh,
    handleSetScanConsent,
    handleSetMemoryConsent,
    handleDeleteSingleMemory,
    clearAllMemories,
  }
}
