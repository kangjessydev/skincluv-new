// src/hooks/useDocumentScrollSpy.ts
// Scroll-spy dokumen legal dengan pembersihan timer scrollTo yang aman saat unmount.

import { useEffect, useRef, useState } from 'react'

export interface LegalClauseMeta {
  id: string
  num: string
  title: string
}

export function useDocumentScrollSpy(clauseIds: readonly string[]) {
  const [activeSection, setActiveSection] = useState(clauseIds[0] ?? '')
  const isClickingRef = useRef(false)
  const clickTimerRef = useRef<number | null>(null)
  const idsKey = clauseIds.join('|')

  useEffect(() => {
    const ids = idsKey ? idsKey.split('|') : []
    if (ids.length === 0) return

    const handleScroll = () => {
      if (isClickingRef.current) return

      const readingAnchor = 120
      let foundId = ids[0]

      for (let i = 0; i < ids.length; i++) {
        const el = document.getElementById(ids[i])
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= readingAnchor && rect.bottom > readingAnchor) {
          foundId = ids[i]
          break
        }
        if (rect.top <= readingAnchor) {
          foundId = ids[i]
        }
      }

      setActiveSection(foundId)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [idsKey])

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current)
      }
    }
  }, [])

  const scrollTo = (id: string) => {
    setActiveSection(id)
    isClickingRef.current = true
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current)
    }

    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      clickTimerRef.current = window.setTimeout(() => {
        isClickingRef.current = false
        clickTimerRef.current = null
      }, 700)
    } else {
      isClickingRef.current = false
    }
  }

  return { activeSection, scrollTo }
}
