// src/hooks/useAdminOpenCsCount.ts
// Lightweight unread/open CS ticket counter for the Admin sidebar badge.

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

export const CS_INBOX_UPDATED_EVENT = 'skincluv:cs-inbox-updated'

export function dispatchCsInboxUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CS_INBOX_UPDATED_EVENT))
  }
}

export function useAdminOpenCsCount(enabled: boolean, routeKey: string): number {
  const [openCount, setOpenCount] = useState(0)
  const reqSeqRef = useRef(0)

  const refresh = useCallback(async () => {
    if (!enabled) {
      setOpenCount(0)
      return
    }
    const seq = ++reqSeqRef.current
    try {
      const { count, error } = await supabase
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open')

      if (seq !== reqSeqRef.current) return
      if (!error && typeof count === 'number') {
        setOpenCount(count)
      }
    } catch {
      // Non-critical sidebar indicator; fail silently
    }
  }, [enabled])

  useEffect(() => {
    void refresh()
  }, [refresh, routeKey])

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    const handleUpdated = () => {
      void refresh()
    }
    window.addEventListener(CS_INBOX_UPDATED_EVENT, handleUpdated)
    return () => {
      window.removeEventListener(CS_INBOX_UPDATED_EVENT, handleUpdated)
    }
  }, [enabled, refresh])

  return enabled ? openCount : 0
}
