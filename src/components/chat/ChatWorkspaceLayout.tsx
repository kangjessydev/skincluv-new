// src/components/chat/ChatWorkspaceLayout.tsx
// Dedicated Chat-First workspace shell combining collapsible sidebar, single topbar & auth actions.

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import { hasStaffRole } from '@/components/layout/appLayoutNav'
import type { Session } from '@/pages/app/chatbotTypes'
import ChatWorkspaceSidebar from './ChatWorkspaceSidebar'
import ChatWorkspaceTopbar from './ChatWorkspaceTopbar'

interface ChatWorkspaceLayoutProps {
  sessions: Session[]
  activeSessionId?: string
  activeSessionTitle?: string
  memoryCount: number
  hasResettableMessages: boolean
  showConsentBanner: boolean
  onCreateNewChat: () => void
  onSelectSession: (sid: string) => void
  onDeleteSession: (sid: string, e: MouseEvent) => void
  onOpenMemory: () => void
  onRequestResetSession: () => void
  onSetMemoryConsent: (consent: boolean) => void
  children: ReactNode
}

const MOBILE_QUERY = '(max-width: 1024px)'

export default function ChatWorkspaceLayout({
  sessions,
  activeSessionId,
  activeSessionTitle,
  memoryCount,
  hasResettableMessages,
  showConsentBanner,
  onCreateNewChat,
  onSelectSession,
  onDeleteSession,
  onOpenMemory,
  onRequestResetSession,
  onSetMemoryConsent,
  children,
}: ChatWorkspaceLayoutProps) {
  const { profile, coinBalance, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const navigate = useNavigate()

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
    const mq = window.matchMedia(MOBILE_QUERY)
    const handleChange = () => {
      const mobile = mq.matches
      setIsMobileViewport(mobile)
      if (!mobile) setIsMobileDrawerOpen(false)
    }
    handleChange()
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    if (!isMobileDrawerOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('.cluv-sheet-overlay')) {
        setIsMobileDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileDrawerOpen])

  useEffect(() => {
    if (isMobileViewport || !pendingDesktopFocusRef.current) return
    const target = pendingDesktopFocusRef.current
    pendingDesktopFocusRef.current = null
    const rafId = window.requestAnimationFrame(() => {
      if (target === 'expand') expandButtonRef.current?.focus()
      else collapseButtonRef.current?.focus()
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [isSidebarCollapsed, isMobileViewport])

  useEffect(() => {
    if (wasDrawerOpenRef.current && !isMobileDrawerOpen && isMobileViewport) {
      mobileTriggerRef.current?.focus()
    }
    wasDrawerOpenRef.current = isMobileDrawerOpen
  }, [isMobileDrawerOpen, isMobileViewport])

  useEffect(() => {
    setIsMobileDrawerOpen(false)
  }, [activeSessionId])

  const handleToggleDesktopSidebar = () => {
    const nextCollapsed = !isSidebarCollapsed
    pendingDesktopFocusRef.current = nextCollapsed ? 'expand' : 'collapse'
    setIsSidebarCollapsed(nextCollapsed)
  }

  const canAccessAdmin = hasStaffRole(isAdmin, userRoles)
  const isPro = isActivePremium(subscription)
  const fullUserName = profile?.full_name || 'Pengguna Skincluv'
  const userInitials = profile?.full_name
    ? profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'SC'

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Signout error:', err)
    } finally {
      reset()
      await clearClientSessionArtifacts()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div
      className={`cluv-chat-shell cluv-surface-app${isSidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}
    >
      <ChatWorkspaceSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        isCollapsed={isSidebarCollapsed}
        isMobileDrawerOpen={isMobileDrawerOpen}
        isMobileViewport={isMobileViewport}
        collapseButtonRef={collapseButtonRef}
        fullUserName={fullUserName}
        userInitials={userInitials}
        isPro={isPro}
        coinBalance={coinBalance?.balance ?? 0}
        canAccessAdmin={canAccessAdmin}
        onToggleCollapse={handleToggleDesktopSidebar}
        onCloseMobileDrawer={() => setIsMobileDrawerOpen(false)}
        onCreateNewChat={onCreateNewChat}
        onSelectSession={onSelectSession}
        onDeleteSession={onDeleteSession}
        onSignOut={() => void handleSignOut()}
      />

      <div className="cluv-chat-main">
        <ChatWorkspaceTopbar
          activeSessionTitle={activeSessionTitle}
          memoryCount={memoryCount}
          coinBalance={coinBalance?.balance ?? 0}
          hasResettableMessages={hasResettableMessages}
          showConsentBanner={showConsentBanner}
          isSidebarCollapsed={isSidebarCollapsed}
          isMobileDrawerOpen={isMobileDrawerOpen}
          mobileMenuTriggerRef={mobileTriggerRef}
          expandButtonRef={expandButtonRef}
          onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
          onExpandDesktopSidebar={handleToggleDesktopSidebar}
          onCreateNewChat={onCreateNewChat}
          onOpenMemory={onOpenMemory}
          onRequestResetSession={onRequestResetSession}
          onSetMemoryConsent={onSetMemoryConsent}
        />

        {children}
      </div>
    </div>
  )
}
