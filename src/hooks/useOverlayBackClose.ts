// src/hooks/useOverlayBackClose.ts
// Thin React hook binding an open overlay (BottomSheet / Modal) to the LIFO history back stack.

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { getSharedOverlayBackStack } from '@/utils/overlayBackStack'

export function useOverlayBackClose(isOpen: boolean, onClose: () => void) {
  const location = useLocation()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const routeKeyRef = useRef(`${location.pathname}${location.search}`)
  routeKeyRef.current = `${location.pathname}${location.search}`

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return
    const stack = getSharedOverlayBackStack()
    const unregister = stack.register(() => onCloseRef.current(), routeKeyRef.current)
    return () => {
      unregister(`${window.location.pathname}${window.location.search}`)
    }
  }, [isOpen])
}
