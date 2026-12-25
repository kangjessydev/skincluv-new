import { useCallback, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import { cn } from '@/lib/utils'
import { Toast } from '@/components/ui'
import { AgeGateConsentModal } from '@/components/auth/AgeGateConsentModal'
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
import ScanQuickPickerSheet from './ScanQuickPickerSheet'
import OfflineStatusBanner from './OfflineStatusBanner'

export default function ConsumerShell() {
  const { user, profile, coinBalance, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const shell = useConsumerShellState(user?.id)
  const [slotState, setSlotState] = useState<ConsumerShellSlot>(EMPTY_SHELL_SLOT)
  const [isScanPickerOpen, setIsScanPickerOpen] = useState(false)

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
      prev.hideMobileBottomNav === next.hideMobileBottomNav &&
      prev.rightActions === next.rightActions &&
      prev.banner === next.banner
        ? prev
        : next
    )
  }, [])

  const resetSlot = useCallback(() => {
    setSlotState((prev) =>
      !prev.title &&
      !prev.isImmersive &&
      !prev.hideMobileBottomNav &&
      !prev.rightActions &&
      !prev.banner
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
  const firstName = (profile?.full_name || 'Pengguna').split(' ')[0]
  const userInitials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'SC'
  const pathname = shell.location.pathname
  const isChatRoute = pathname === '/chatbot' || pathname.startsWith('/chatbot/')
  const hasBottomNav = shouldShowMobileBottomNav(
    pathname,
    slotState.isImmersive,
    slotState.hideMobileBottomNav
  )
  const isChatIdle = isChatRoute && !slotState.hideMobileBottomNav

  return (
    <ConsumerShellContext.Provider value={shellValue}>
      <ConsumerTopbarSlotContext.Provider value={slotActions}>
        <div
          className={cn(
            'flex w-full bg-background text-foreground font-sans',
            isChatRoute ? 'h-dvh overflow-hidden' : 'min-h-dvh'
          )}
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
            canAccessAdmin={canAccessAdmin}
            onToggleCollapse={shell.handleToggleDesktopSidebar}
            onCloseMobileDrawer={shell.closeMobileDrawer}
            onCreateNewChat={() => void handleSidebarNewChat()}
            onSelectSession={(sid) => navigate(`/chatbot/${sid}`)}
            onDeleteSession={shell.requestDeleteSession}
            onSignOut={() => void handleSignOut()}
          />

          <div
            className={cn(
              'flex min-w-0 flex-1 flex-col',
              isChatRoute ? 'h-dvh overflow-hidden' : 'min-h-dvh'
            )}
          >
            <OfflineStatusBanner />
            <ConsumerTopbar
              pathname={pathname}
              slotTitle={slotState.title}
              slotRightActions={slotState.rightActions}
              firstName={firstName}
              userInitials={userInitials}
              isPro={isPro}
              isChatIdle={isChatIdle}
              coinBalance={coinBalance?.balance ?? 0}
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
              className={cn(
                'flex-1 min-w-0',
                isChatRoute
                  ? 'flex min-h-0 flex-col overflow-hidden'
                  : hasBottomNav && 'pb-20 lg:pb-0'
              )}
            >
              <Outlet />
            </main>
          </div>

          <ConsumerBottomNav
            pathname={pathname}
            isImmersive={slotState.isImmersive}
            hideFromSlot={slotState.hideMobileBottomNav}
            onOpenScanPicker={() => setIsScanPickerOpen(true)}
          />

          <ScanQuickPickerSheet open={isScanPickerOpen} onOpenChange={setIsScanPickerOpen} />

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

          <AgeGateConsentModal
            open={Boolean(user && profile && !profile.age_verified_at)}
            onSignOut={() => void handleSignOut()}
          />
        </div>
      </ConsumerTopbarSlotContext.Provider>
    </ConsumerShellContext.Provider>
  )
}
