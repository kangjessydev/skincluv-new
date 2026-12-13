import { useEffect } from 'react'

/**
 * useScrollReveal
 * =============================================================================
 * Lightweight, zero-dependency IntersectionObserver hook for scroll reveal
 * animations (.cluv-reveal, .cluv-reveal-group) with reduced-motion and safety
 * timeout fallbacks so tall mobile grids never get stuck at opacity: 0.
 */
export function useScrollReveal(options?: {
  threshold?: number
  rootMargin?: string
  depKey?: unknown
}) {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('.cluv-reveal, .cluv-reveal-group')
    if (!elements.length) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-revealed'))
      return
    }

    const revealElement = (el: Element) => {
      el.classList.add('is-revealed')
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target)
            obs.unobserve(entry.target)
          }
        })
      },
      {
        threshold: options?.threshold ?? 0.02,
        rootMargin: options?.rootMargin ?? '0px',
      }
    )

    elements.forEach((el) => observer.observe(el))

    const fallbackTimer = window.setTimeout(() => {
      const viewportLimit = window.innerHeight * 1.15
      elements.forEach((el) => {
        if (el.classList.contains('is-revealed')) return
        if (el.getBoundingClientRect().top <= viewportLimit) {
          revealElement(el)
          observer.unobserve(el)
        }
      })
    }, 1200)

    return () => {
      window.clearTimeout(fallbackTimer)
      observer.disconnect()
    }
  }, [options?.threshold, options?.rootMargin, options?.depKey])
}
