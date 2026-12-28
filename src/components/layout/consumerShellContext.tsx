// src/components/layout/consumerShellContext.tsx
// Context terpisah untuk kontrol drawer/toast & slot topbar/banner tanpa loop re-render.

import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from 'react'

export interface ConsumerShellSlot {
  title?: string
  rightActions?: ReactNode
  banner?: ReactNode
  isImmersive?: boolean
  hideMobileBottomNav?: boolean
}

export const EMPTY_SHELL_SLOT: ConsumerShellSlot = {}

export interface ConsumerShellContextValue {
  openMobileDrawer: () => void
  closeMobileDrawer: () => void
  notify: (variant: 'success' | 'error' | 'warning' | 'info', message: string) => void
}

export interface ConsumerTopbarSlotActions {
  setSlot: (next: ConsumerShellSlot) => void
  resetSlot: () => void
}

export const ConsumerShellContext = createContext<ConsumerShellContextValue | null>(null)
export const ConsumerTopbarSlotContext = createContext<ConsumerTopbarSlotActions | null>(null)

export function useConsumerShell(): ConsumerShellContextValue {
  const ctx = useContext(ConsumerShellContext)
  if (!ctx) {
    throw new Error('useConsumerShell harus digunakan di dalam <ConsumerShell />')
  }
  return ctx
}

/**
 * Menyuntikkan title, rightActions, banner, atau flag isImmersive ke ConsumerTopbar & BottomNav.
 * Membandingkan properti satu per satu agar object literal baru tidak memicu infinite loop.
 */
export function useConsumerShellSlot(slot: ConsumerShellSlot): void {
  const ctx = useContext(ConsumerTopbarSlotContext)
  const { title, rightActions, banner, isImmersive, hideMobileBottomNav } = slot

  useEffect(() => {
    if (!ctx) return
    ctx.setSlot({ title, rightActions, banner, isImmersive, hideMobileBottomNav })
  }, [ctx, title, rightActions, banner, isImmersive, hideMobileBottomNav])

  useEffect(() => {
    if (!ctx) return
    return () => ctx.resetSlot()
  }, [ctx])
}
