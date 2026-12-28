// src/components/layout/useConsumerShellState.ts
// State & side-effects untuk ConsumerShell: drawer responsif, focus restoration & toast.

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ToastVariant } from '@/components/ui'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'

const MOBILE_QUERY = '(max-width: 1024px)'

export function useConsumerShellState() {
  const location = useLocation()
  const navigate = useNavigate()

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
        document.querySelector('[data-slot="modal-content"]')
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

  const handleToggleDesktopSidebar = () => {
    pendingDesktopFocusRef.current = isSidebarCollapsed ? 'collapse' : 'expand'
    setIsSidebarCollapsed((prev) => !prev)
  }

  return {
    location,
    navigate,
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
    notify,
  }
}
