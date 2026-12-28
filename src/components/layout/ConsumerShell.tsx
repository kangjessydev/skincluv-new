import { useCallback, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { getSubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'
import { cn } from '@/lib/utils'
import { Toast } from '@/components/ui'
import { AgeGateConsentModal } from '@/components/auth/AgeGateConsentModal'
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
  const { user, profile, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const shell = useConsumerShellState()
  const [slotState, setSlotState] = useState<ConsumerShellSlot>(EMPTY_SHELL_SLOT)

  const { navigate } = shell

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
      openMobileDrawer: shell.openMobileDrawer,
      closeMobileDrawer: shell.closeMobileDrawer,
      notify: shell.notify,
    }),
    [shell.openMobileDrawer, shell.closeMobileDrawer, shell.notify]
  )

  const canAccessAdmin = hasStaffRole(isAdmin, userRoles)
  const planBadge = getSubscriptionBadgeMeta(subscription)
  const fullUserName = profile?.full_name || 'Pengguna Skincluv'
  const userInitials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'SC'
  const pathname = shell.location.pathname
  const hasBottomNav = shouldShowMobileBottomNav(
    pathname,
    slotState.isImmersive,
    slotState.hideMobileBottomNav
  )

  return (
    <ConsumerShellContext.Provider value={shellValue}>
      <ConsumerTopbarSlotContext.Provider value={slotActions}>
        <div className="flex min-h-dvh w-full bg-background font-sans text-foreground">
          <ConsumerSidebar
            isCollapsed={shell.isSidebarCollapsed}
            isMobileDrawerOpen={shell.isMobileDrawerOpen}
            isMobileViewport={shell.isMobileViewport}
            collapseButtonRef={shell.collapseButtonRef}
            fullUserName={fullUserName}
            userInitials={userInitials}
            planBadge={planBadge}
            canAccessAdmin={canAccessAdmin}
            onToggleCollapse={shell.handleToggleDesktopSidebar}
            onCloseMobileDrawer={shell.closeMobileDrawer}
            onSignOut={() => void handleSignOut()}
          />

          <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <OfflineStatusBanner />
            <ConsumerTopbar
              pathname={pathname}
              slotTitle={slotState.title}
              slotRightActions={slotState.rightActions}
              planBadge={planBadge}
              isSidebarCollapsed={shell.isSidebarCollapsed}
              isMobileDrawerOpen={shell.isMobileDrawerOpen}
              mobileMenuTriggerRef={shell.mobileTriggerRef}
              expandButtonRef={shell.expandButtonRef}
              onOpenMobileDrawer={shell.openMobileDrawer}
              onExpandDesktopSidebar={shell.handleToggleDesktopSidebar}
            />
            {slotState.banner}
            <main className={cn('min-w-0 flex-1', hasBottomNav && 'pb-20 lg:pb-0')}>
              <Outlet />
            </main>
          </div>

          <ConsumerBottomNav
            pathname={pathname}
            isImmersive={slotState.isImmersive}
            hideFromSlot={slotState.hideMobileBottomNav}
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
