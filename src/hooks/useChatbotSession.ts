// src/hooks/useChatbotSession.ts
// Stateful chatbot session coordinator: race-safe loading, cascades, and confirmation modals.

import { useState, useEffect, useRef, useCallback } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import {
  deleteSessionCascadeDb,
  insertChatMessagesDb,
  insertChatSession,
  loadChatSessions,
  loadSessionMessages,
  resetSessionDataDb,
  touchSessionDb,
} from '@/lib/chatbotPersistence'
import { useChatbotConsent } from '@/hooks/useChatbotConsent'
import type { Profile } from '@/types/database'
import type {
  ChatConfirmAction,
  ChatMessageMetadata,
  ChatToastNotice,
  Message,
  Session,
} from '@/pages/app/chatbotTypes'

interface UseChatbotSessionParams {
  sessionId?: string
  userId?: string
  profile: Profile | null
  setProfile: (profile: Profile | null) => void
  navigate: NavigateFunction
}

const sortSessionsByActivity = (list: Session[]): Session[] =>
  [...list].sort(
    (a, b) =>
      new Date(b.last_activity || b.created_at).getTime() -
      new Date(a.last_activity || a.created_at).getTime()
  )

export function useChatbotSession({
  sessionId,
  userId,
  profile,
  setProfile,
  navigate,
}: UseChatbotSessionParams) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showMemoryModal, setShowMemoryModal] = useState(false)
  const [pendingConfirm, setPendingConfirm] = useState<ChatConfirmAction | null>(null)
  const [isProcessingConfirm, setIsProcessingConfirm] = useState(false)
  const [toastNotice, setToastNotice] = useState<ChatToastNotice | null>(null)

  const skipNextFetchSessionRef = useRef<string | null>(null)
  const fetchSeqRef = useRef(0)

  const clearToastNotice = useCallback(() => setToastNotice(null), [])

  const consent = useChatbotConsent({
    userId,
    profile,
    setProfile,
    messageCount: messages.length,
    onToast: setToastNotice,
  })
  const { fetchClinicalMemories, clearAllMemories } = consent

  useEffect(() => {
    if (!userId) return
    void loadChatSessions(userId).then(setSessions)
  }, [userId])

  const fetchMessages = useCallback(async (sid: string) => {
    const seq = ++fetchSeqRef.current
    setIsLoadingMessages(true)
    try {
      const nowIso = new Date().toISOString()
      void touchSessionDb(sid, { last_activity: nowIso }).then((ok) => {
        if (ok && seq === fetchSeqRef.current) {
          setSessions((prev) =>
            sortSessionsByActivity(
              prev.map((s) => (s.id === sid ? { ...s, last_activity: nowIso } : s))
            )
          )
        }
      })

      const loaded = await loadSessionMessages(sid)
      if (seq !== fetchSeqRef.current) return
      setMessages(loaded)
    } catch (err) {
      console.error('Failed to fetch messages:', err)
    } finally {
      if (seq === fetchSeqRef.current) setIsLoadingMessages(false)
    }
  }, [])

  useEffect(() => {
    if (!sessionId) {
      fetchSeqRef.current += 1
      setMessages([])
      setIsLoadingMessages(false)
      return
    }
    if (skipNextFetchSessionRef.current === sessionId) {
      skipNextFetchSessionRef.current = null
      return
    }
    void fetchMessages(sessionId)
  }, [sessionId, fetchMessages])

  const createNewSession = useCallback(async (): Promise<string | null> => {
    if (!userId) return null
    const created = await insertChatSession(userId)
    if (!created) {
      setToastNotice({ variant: 'error', message: 'Gagal membuat sesi percakapan baru.' })
      return null
    }
    setSessions((prev) => [created, ...prev])
    return created.id
  }, [userId])

  const ensureActiveSessionForSend = useCallback(async (): Promise<string | null> => {
    if (sessionId) return sessionId
    const newSid = await createNewSession()
    if (!newSid) return null
    skipNextFetchSessionRef.current = newSid
    navigate(`/chatbot/${newSid}`, { replace: true })
    return newSid
  }, [sessionId, createNewSession, navigate])

  const handleCreateNewChat = useCallback(async () => {
    const newSid = await createNewSession()
    if (newSid) {
      setMessages([])
      navigate(`/chatbot/${newSid}`)
    }
  }, [createNewSession, navigate])

  useEffect(() => {
    const onHistory = () => setShowHistoryModal((prev) => !prev)
    const onMemory = () => {
      void fetchClinicalMemories()
      setShowMemoryModal(true)
    }
    const onNewChat = () => {
      void handleCreateNewChat()
    }
    window.addEventListener('cluv:chatbot-history', onHistory)
    window.addEventListener('cluv:chatbot-memory', onMemory)
    window.addEventListener('cluv:chatbot-new', onNewChat)
    return () => {
      window.removeEventListener('cluv:chatbot-history', onHistory)
      window.removeEventListener('cluv:chatbot-memory', onMemory)
      window.removeEventListener('cluv:chatbot-new', onNewChat)
    }
  }, [fetchClinicalMemories, handleCreateNewChat])

  useEffect(() => {
    if (!showMemoryModal && !showHistoryModal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMemoryModal(false)
        setShowHistoryModal(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showMemoryModal, showHistoryModal])

  const confirmPendingAction = async () => {
    if (!pendingConfirm || isProcessingConfirm) return
    setIsProcessingConfirm(true)
    try {
      if (pendingConfirm === 'clear_memories') {
        if (!(await clearAllMemories())) throw new Error('wipe failed')
        setToastNotice({
          variant: 'success',
          message: 'Seluruh memori & ringkasan sesi telah dihapus.',
        })
      } else if (pendingConfirm === 'reset_session' && sessionId) {
        if (!(await resetSessionDataDb(sessionId, userId))) throw new Error('reset failed')
        setMessages([])
        setToastNotice({ variant: 'success', message: 'Riwayat obrolan sesi ini dikosongkan.' })
      }
      setPendingConfirm(null)
    } catch {
      setToastNotice({ variant: 'error', message: 'Gagal memproses penghapusan data di server.' })
    } finally {
      setIsProcessingConfirm(false)
    }
  }

  const handleDeleteSession = async (sid: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!userId) return
    if (!(await deleteSessionCascadeDb(sid, userId))) {
      setToastNotice({ variant: 'error', message: 'Gagal menghapus sesi percakapan.' })
      return
    }
    setSessions((prev) => prev.filter((s) => s.id !== sid))
    if (sessionId === sid) navigate('/chatbot')
  }

  const persistMessages = useCallback(
    async (
      rows: Array<{
        session_id: string
        role: string
        content: string
        metadata?: ChatMessageMetadata
      }>
    ) => {
      if (!(await insertChatMessagesDb(rows))) {
        setToastNotice({ variant: 'error', message: 'Pesan tampil di layar tetapi gagal tersimpan.' })
      }
    },
    []
  )

  const touchSessionActivity = useCallback(
    async (sid: string, firstPrompt?: string) => {
      const nowIso = new Date().toISOString()
      const current = sessions.find((s) => s.id === sid)
      const isDefaultTitle = !current?.title || current.title === 'Diskusi Baru'
      const payload: { last_activity: string; title?: string } = { last_activity: nowIso }
      if (isDefaultTitle && firstPrompt) {
        const trimmed = firstPrompt.trim()
        payload.title = trimmed.length > 30 ? `${trimmed.substring(0, 30)}...` : trimmed
      }
      if (await touchSessionDb(sid, payload)) {
        setSessions((prev) =>
          sortSessionsByActivity(prev.map((s) => (s.id === sid ? { ...s, ...payload } : s)))
        )
      }
    },
    [sessions]
  )

  return {
    sessions,
    messages,
    setMessages,
    isLoadingMessages,
    showHistoryModal,
    setShowHistoryModal,
    showMemoryModal,
    setShowMemoryModal,
    pendingConfirm,
    setPendingConfirm,
    isProcessingConfirm,
    toastNotice,
    clearToastNotice,
    ...consent,
    ensureActiveSessionForSend,
    handleCreateNewChat,
    confirmPendingAction,
    handleDeleteSession,
    persistMessages,
    touchSessionActivity,
  }
}
