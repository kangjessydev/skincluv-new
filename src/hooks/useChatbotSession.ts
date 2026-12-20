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
  const [showMemoryModal, setShowMemoryModal] = useState(false)
  const [pendingConfirm, setPendingConfirm] = useState<ChatConfirmAction | null>(null)
  const [pendingDeleteSessionId, setPendingDeleteSessionId] = useState<string | null>(null)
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
  const { clearAllMemories } = consent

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
    if (!showMemoryModal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.cluv-sheet-overlay')) {
        setShowMemoryModal(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showMemoryModal])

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
      } else if (pendingConfirm === 'delete_session' && pendingDeleteSessionId) {
        if (!userId || !(await deleteSessionCascadeDb(pendingDeleteSessionId, userId))) {
          throw new Error('delete session failed')
        }
        setSessions((prev) => prev.filter((s) => s.id !== pendingDeleteSessionId))
        if (sessionId === pendingDeleteSessionId) navigate('/chatbot')
        setToastNotice({ variant: 'success', message: 'Percakapan berhasil dihapus.' })
      }
      setPendingConfirm(null)
      setPendingDeleteSessionId(null)
    } catch {
      setToastNotice({ variant: 'error', message: 'Gagal memproses penghapusan data di server.' })
    } finally {
      setIsProcessingConfirm(false)
    }
  }

  const cancelPendingConfirm = useCallback(() => {
    setPendingConfirm(null)
    setPendingDeleteSessionId(null)
  }, [])

  const requestDeleteSession = (sid: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!userId) return
    setPendingDeleteSessionId(sid)
    setPendingConfirm('delete_session')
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
    showMemoryModal,
    setShowMemoryModal,
    pendingConfirm,
    setPendingConfirm,
    pendingDeleteSessionId,
    cancelPendingConfirm,
    isProcessingConfirm,
    toastNotice,
    clearToastNotice,
    ...consent,
    ensureActiveSessionForSend,
    handleCreateNewChat,
    confirmPendingAction,
    requestDeleteSession,
    persistMessages,
    touchSessionActivity,
  }
}
