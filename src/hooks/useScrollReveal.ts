import { useEffect } from 'react'

/**
 * useScrollReveal
 * Lightweight IntersectionObserver hook for optional scroll reveal elements
 * ([data-reveal], [data-reveal-group]) with reduced-motion and safety fallbacks.
 */
export function useScrollReveal(options?: {
  threshold?: number
  rootMargin?: string
  depKey?: unknown
}) {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-group]')
    if (!elements.length) return

    const revealElement = (el: Element) => {
      el.setAttribute('data-revealed', 'true')
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      elements.forEach(revealElement)
      return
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
        if (el.getAttribute('data-revealed') === 'true') return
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
