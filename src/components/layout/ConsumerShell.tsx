// src/components/layout/ConsumerShell.tsx
// Unified Mobile-First Consumer Shell (ADR 003) untuk seluruh 17 rute konsumen terautentikasi.

import { useCallback, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { useNotifications } from '@/hooks/useNotifications'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import { Toast } from '@/components/ui'
import ChatConfirmSheet from '@/components/chat/ChatConfirmSheet'
import { hasStaffRole, shouldShowMobileBottomNav } from './appLayoutNav'
import {
  ConsumerShellContext,
  ConsumerTopbarSlotContext,
  EMPTY_SHELL_SLOT,
  type ConsumerShellContextValue,
  type ConsumerShellSlot,
} from './consumerShellContext'
import { useConsumerShellState } from './useConsumerShellState'
import ConsumerSidebar from './ConsumerSidebar'
import ConsumerTopbar from './ConsumerTopbar'
import ConsumerBottomNav from './ConsumerBottomNav'
import OfflineStatusBanner from './OfflineStatusBanner'

export default function ConsumerShell() {
  const { user, profile, coinBalance, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const { unreadCount } = useNotifications()
  const shell = useConsumerShellState(user?.id)
  const [slotState, setSlotState] = useState<ConsumerShellSlot>(EMPTY_SHELL_SLOT)

  const { navigate, createNewSession } = shell

  const handleSidebarNewChat = useCallback(async () => {
    const newSid = await createNewSession()
    if (newSid) navigate(`/chatbot/${newSid}`)
  }, [createNewSession, navigate])

  const handleSignOut = useCallback(async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Signout error:', err)
    } finally {
      reset()
      await clearClientSessionArtifacts()
      navigate('/login', { replace: true })
    }
  }, [navigate, reset])

  const setSlot = useCallback((next: ConsumerShellSlot) => {
    setSlotState((prev) =>
      prev.title === next.title &&
      prev.isImmersive === next.isImmersive &&
      prev.rightActions === next.rightActions &&
      prev.banner === next.banner
        ? prev
        : next
    )
  }, [])

  const resetSlot = useCallback(() => {
    setSlotState((prev) =>
      !prev.title && !prev.isImmersive && !prev.rightActions && !prev.banner
        ? prev
        : EMPTY_SHELL_SLOT
    )
  }, [])

  const slotActions = useMemo(() => ({ setSlot, resetSlot }), [setSlot, resetSlot])

  const shellValue = useMemo<ConsumerShellContextValue>(
    () => ({
      sessions: shell.sessions,
      setSessions: shell.setSessions,
      isLoadingSessions: shell.isLoadingSessions,
      createNewSession: shell.createNewSession,
      requestDeleteSession: shell.requestDeleteSession,
      touchSessionLocal: shell.touchSessionLocal,
      openMobileDrawer: shell.openMobileDrawer,
      closeMobileDrawer: shell.closeMobileDrawer,
      notify: shell.notify,
    }),
    [
      shell.sessions,
      shell.setSessions,
      shell.isLoadingSessions,
      shell.createNewSession,
      shell.requestDeleteSession,
      shell.touchSessionLocal,
      shell.openMobileDrawer,
      shell.closeMobileDrawer,
      shell.notify,
    ]
  )

  const canAccessAdmin = hasStaffRole(isAdmin, userRoles)
  const isPro = isActivePremium(subscription)
  const fullUserName = profile?.full_name || 'Pengguna Skincluv'
  const userInitials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'SC'
  const pathname = shell.location.pathname
  const hasBottomNav = shouldShowMobileBottomNav(pathname, slotState.isImmersive)
  const isChatRoute = pathname === '/chatbot' || pathname.startsWith('/chatbot/')

  return (
    <ConsumerShellContext.Provider value={shellValue}>
      <ConsumerTopbarSlotContext.Provider value={slotActions}>
        <div
          className={`cluv-consumer-shell cluv-surface-app${shell.isSidebarCollapsed ? ' is-sidebar-collapsed' : ''}${slotState.isImmersive ? ' is-immersive' : ''}`}
        >
          <ConsumerSidebar
            sessions={shell.sessions}
            activeSessionId={shell.activeSessionId}
            isCollapsed={shell.isSidebarCollapsed}
            isMobileDrawerOpen={shell.isMobileDrawerOpen}
            isMobileViewport={shell.isMobileViewport}
            collapseButtonRef={shell.collapseButtonRef}
            fullUserName={fullUserName}
            userInitials={userInitials}
            isPro={isPro}
            coinBalance={coinBalance?.balance ?? 0}
            unreadCount={unreadCount}
            canAccessAdmin={canAccessAdmin}
            onToggleCollapse={shell.handleToggleDesktopSidebar}
            onCloseMobileDrawer={shell.closeMobileDrawer}
            onCreateNewChat={() => void handleSidebarNewChat()}
            onSelectSession={(sid) => navigate(`/chatbot/${sid}`)}
            onDeleteSession={shell.requestDeleteSession}
            onSignOut={() => void handleSignOut()}
          />

          <div className="cluv-consumer-main">
            <OfflineStatusBanner />
            <ConsumerTopbar
              pathname={pathname}
              slotTitle={slotState.title}
              slotRightActions={slotState.rightActions}
              coinBalance={coinBalance?.balance ?? 0}
              unreadCount={unreadCount}
              isSidebarCollapsed={shell.isSidebarCollapsed}
              isMobileDrawerOpen={shell.isMobileDrawerOpen}
              mobileMenuTriggerRef={shell.mobileTriggerRef}
              expandButtonRef={shell.expandButtonRef}
              onOpenMobileDrawer={shell.openMobileDrawer}
              onExpandDesktopSidebar={shell.handleToggleDesktopSidebar}
              onCreateNewChat={() => void handleSidebarNewChat()}
            />
            {slotState.banner}
            <main
              className={`cluv-consumer-content${isChatRoute ? ' is-bleed' : ''}${hasBottomNav ? ' has-bottom-nav' : ''}`}
            >
              <Outlet />
            </main>
          </div>

          <ConsumerBottomNav pathname={pathname} isImmersive={slotState.isImmersive} />

          <ChatConfirmSheet
            pendingConfirm={shell.pendingDeleteSessionId ? 'delete_session' : null}
            isProcessingConfirm={shell.isDeletingSession}
            onCancel={() => shell.setPendingDeleteSessionId(null)}
            onConfirm={() => void shell.confirmDeleteSession()}
          />

          <Toast
            isOpen={Boolean(shell.toastNotice)}
            onClose={() => shell.setToastNotice(null)}
            variant={shell.toastNotice?.variant ?? 'info'}
            message={shell.toastNotice?.message ?? ''}
          />
        </div>
      </ConsumerTopbarSlotContext.Provider>
    </ConsumerShellContext.Provider>
  )
}
