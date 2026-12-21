// src/components/layout/useConsumerShellState.ts
// State & side-effects untuk ConsumerShell: single-source sessions, drawer focus & delete cascade.

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ToastVariant } from '@/components/ui'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { deleteSessionCascadeDb, insertChatSession, loadChatSessions } from '@/lib/chatbotPersistence'
import type { Session } from '@/pages/app/chatbotTypes'
import { sortSessionsByActivity } from './consumerShellContext'

const MOBILE_QUERY = '(max-width: 1024px)'

export function extractActiveSessionId(pathname: string): string | undefined {
  if (!pathname.startsWith('/chatbot/')) return undefined
  const rest = pathname.slice('/chatbot/'.length).split('/')[0]
  return rest || undefined
}

export function useConsumerShellState(userId?: string) {
  const location = useLocation()
  const navigate = useNavigate()
  const activeSessionId = extractActiveSessionId(location.pathname)

  const [sessions, setSessions] = useState<Session[]>([])
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [pendingDeleteSessionId, setPendingDeleteSessionId] = useState<string | null>(null)
  const [isDeletingSession, setIsDeletingSession] = useState(false)
  const [toastNotice, setToastNotice] = useState<{ variant: ToastVariant; message: string } | null>(null)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false
  )

  const mobileTriggerRef = useRef<HTMLButtonElement>(null)
  const collapseButtonRef = useRef<HTMLButtonElement>(null)
  const expandButtonRef = useRef<HTMLButtonElement>(null)
  const pendingDesktopFocusRef = useRef<'expand' | 'collapse' | null>(null)
  const wasDrawerOpenRef = useRef(false)

  useEffect(() => {
    if (!userId) {
      setSessions([])
      return
    }
    let cancelled = false
    setIsLoadingSessions(true)
    void loadChatSessions(userId)
      .then((loaded) => {
        if (!cancelled) setSessions(loaded)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSessions(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const handleChange = () => {
      setIsMobileViewport(mq.matches)
      if (!mq.matches) setIsMobileDrawerOpen(false)
    }
    handleChange()
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  const closeMobileDrawer = useCallback(() => setIsMobileDrawerOpen(false), [])
  const openMobileDrawer = useCallback(() => setIsMobileDrawerOpen(true), [])
  useOverlayBackClose(isMobileViewport && isMobileDrawerOpen, closeMobileDrawer)

  useEffect(() => {
    if (!isMobileDrawerOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const hasNestedOverlay = Boolean(
        document.querySelector('[role="menu"]') ||
        document.querySelector('[data-slot="dropdown-menu-content"]') ||
        document.querySelector('[data-radix-popper-content-wrapper]') ||
        document.querySelector('[role="alertdialog"]') ||
        document.querySelector('[data-slot="sheet-content"][data-side="bottom"]') ||
        document.querySelector('[data-slot="sheet-content"][data-side="right"]') ||
        document.querySelector('[data-slot="modal-content"]') ||
        document.querySelector('.cluv-sheet-overlay') ||
        document.querySelector('.cluv-modal-overlay') ||
        document.querySelector('.cluv-menu-content')
      )
      if (!hasNestedOverlay) {
        setIsMobileDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isMobileDrawerOpen])

  useEffect(() => {
    if (isMobileViewport || !pendingDesktopFocusRef.current) return
    const target = pendingDesktopFocusRef.current
    pendingDesktopFocusRef.current = null
    const focusEl = () => (target === 'expand' ? expandButtonRef.current : collapseButtonRef.current)
    const rafId = window.requestAnimationFrame(() => focusEl()?.focus())
    const timer = window.setTimeout(() => {
      const expected = focusEl()
      if (expected && document.activeElement !== expected) expected.focus()
    }, 220)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timer)
    }
  }, [isSidebarCollapsed, isMobileViewport])

  useEffect(() => {
    if (wasDrawerOpenRef.current && !isMobileDrawerOpen && isMobileViewport) {
      mobileTriggerRef.current?.focus()
    }
    wasDrawerOpenRef.current = isMobileDrawerOpen
  }, [isMobileDrawerOpen, isMobileViewport])

  useEffect(() => {
    setIsMobileDrawerOpen(false)
  }, [location.pathname])

  const notify = useCallback((variant: ToastVariant, message: string) => {
    setToastNotice({ variant, message })
  }, [])

  const createNewSession = useCallback(async (): Promise<string | null> => {
    if (!userId) return null
    const created = await insertChatSession(userId)
    if (!created) {
      notify('error', 'Gagal membuat sesi percakapan baru.')
      return null
    }
    setSessions((prev) => [created, ...prev])
    return created.id
  }, [userId, notify])

  const touchSessionLocal = useCallback(
    (sid: string, patch: { last_activity: string; title?: string }) => {
      setSessions((prev) =>
        sortSessionsByActivity(prev.map((s) => (s.id === sid ? { ...s, ...patch } : s)))
      )
    },
    []
  )

  const requestDeleteSession = useCallback((sid: string, e: MouseEvent) => {
    e.stopPropagation()
    if (!userId) return
    setPendingDeleteSessionId(sid)
  }, [userId])

  const confirmDeleteSession = async () => {
    if (!pendingDeleteSessionId || !userId || isDeletingSession) return
    setIsDeletingSession(true)
    try {
      const ok = await deleteSessionCascadeDb(pendingDeleteSessionId, userId)
      if (!ok) throw new Error('delete session failed')
      setSessions((prev) => prev.filter((s) => s.id !== pendingDeleteSessionId))
      if (activeSessionId === pendingDeleteSessionId) navigate('/chatbot')
      setPendingDeleteSessionId(null)
      notify('success', 'Percakapan berhasil dihapus.')
    } catch {
      notify('error', 'Gagal menghapus percakapan di server.')
    } finally {
      setIsDeletingSession(false)
    }
  }

  const handleToggleDesktopSidebar = () => {
    pendingDesktopFocusRef.current = isSidebarCollapsed ? 'collapse' : 'expand'
    setIsSidebarCollapsed((prev) => !prev)
  }

  return {
    location,
    navigate,
    activeSessionId,
    sessions,
    setSessions,
    isLoadingSessions,
    pendingDeleteSessionId,
    setPendingDeleteSessionId,
    isDeletingSession,
    toastNotice,
    setToastNotice,
    isSidebarCollapsed,
    isMobileDrawerOpen,
    isMobileViewport,
    mobileTriggerRef,
    collapseButtonRef,
    expandButtonRef,
    openMobileDrawer,
    closeMobileDrawer,
    handleToggleDesktopSidebar,
    createNewSession,
    touchSessionLocal,
    requestDeleteSession,
    confirmDeleteSession,
    notify,
  }
}
