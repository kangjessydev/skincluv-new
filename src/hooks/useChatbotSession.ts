// src/hooks/useChatbotSession.ts
// Stateful chatbot session coordinator reusing ConsumerShell's single-source session list.

import { useState, useEffect, useRef, useCallback } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import {
  insertChatMessagesDb,
  loadSessionMessages,
  resetSessionDataDb,
  touchSessionDb,
} from '@/lib/chatbotPersistence'
import { useChatbotConsent } from '@/hooks/useChatbotConsent'
import { useConsumerShell } from '@/components/layout/consumerShellContext'
import type { Profile } from '@/types/database'
import type {
  ChatConfirmAction,
  ChatMessageMetadata,
  ChatToastNotice,
  Message,
} from '@/pages/app/chatbotTypes'

interface UseChatbotSessionParams {
  sessionId?: string
  userId?: string
  profile: Profile | null
  setProfile: (profile: Profile | null) => void
  navigate: NavigateFunction
}

export function useChatbotSession({
  sessionId,
  userId,
  profile,
  setProfile,
  navigate,
}: UseChatbotSessionParams) {
  const shell = useConsumerShell()
  const { sessions, createNewSession, touchSessionLocal, requestDeleteSession } = shell

  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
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
  const { clearAllMemories } = consent

  const fetchMessages = useCallback(
    async (sid: string) => {
      const seq = ++fetchSeqRef.current
      setIsLoadingMessages(true)
      try {
        const nowIso = new Date().toISOString()
        void touchSessionDb(sid, { last_activity: nowIso }).then((ok) => {
          if (ok && seq === fetchSeqRef.current) {
            touchSessionLocal(sid, { last_activity: nowIso })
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
    },
    [touchSessionLocal]
  )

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

  const cancelPendingConfirm = useCallback(() => {
    setPendingConfirm(null)
  }, [])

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
        touchSessionLocal(sid, payload)
      }
    },
    [sessions, touchSessionLocal]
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
