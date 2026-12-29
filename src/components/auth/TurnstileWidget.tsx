// src/components/auth/TurnstileWidget.tsx
// Explicit-render Cloudflare Turnstile widget with single-use token lifecycle & graceful fallback.

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import {
  getTurnstileSiteKey,
  isTurnstileEnabled,
  isValidTurnstileAction,
  TURNSTILE_SCRIPT_URL,
  type TurnstileAction,
  type TurnstileAppearance,
} from '@/utils/turnstile'

interface TurnstileRenderOptions {
  sitekey: string
  action?: string
  appearance?: TurnstileAppearance
  theme?: 'light' | 'dark' | 'auto'
  language?: string
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: (errorCode?: string) => void
  'timeout-callback'?: () => void
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

interface TurnstileWindow extends Window {
  turnstile?: TurnstileApi
}

export interface TurnstileWidgetHandle {
  reset: () => void
}

interface TurnstileWidgetProps {
  action: TurnstileAction
  appearance?: TurnstileAppearance
  onTokenChange: (token: string | null) => void
  onWidgetError?: (message: string | null) => void
}

const FRIENDLY_CONNECTION_ERROR = 'Koneksi sempat terputus. Coba klik sekali lagi ya.'

let scriptPromise: Promise<TurnstileApi> | null = null

function loadTurnstileScript(): Promise<TurnstileApi> {
  const win = window as TurnstileWindow
  if (win.turnstile) return Promise.resolve(win.turnstile)
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-skincluv-turnstile="true"]')
    const script = existing ?? document.createElement('script')

    const cleanupFailure = (reason: string) => {
      scriptPromise = null
      script.remove()
      reject(new Error(reason))
    }

    const timer = window.setTimeout(() => {
      cleanupFailure(FRIENDLY_CONNECTION_ERROR)
    }, 12000)

    const onLoad = () => {
      window.clearTimeout(timer)
      if (win.turnstile) {
        resolve(win.turnstile)
      } else {
        cleanupFailure(FRIENDLY_CONNECTION_ERROR)
      }
    }

    const onError = () => {
      window.clearTimeout(timer)
      cleanupFailure(FRIENDLY_CONNECTION_ERROR)
    }

    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })

    if (!existing) {
      script.src = TURNSTILE_SCRIPT_URL
      script.async = true
      script.defer = true
      script.dataset.skincluvTurnstile = 'true'
      document.head.appendChild(script)
    }
  })

  return scriptPromise
}

export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ action, appearance, onTokenChange, onWidgetError }, ref) {
    const enabled = isTurnstileEnabled()
    const siteKey = getTurnstileSiteKey()
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetIdRef = useRef<string | null>(null)
    const callbacksRef = useRef({ onTokenChange, onWidgetError })
    useEffect(() => {
      callbacksRef.current = { onTokenChange, onWidgetError }
    })

    const [loadError, setLoadError] = useState<string | null>(null)
    const [retryKey, setRetryKey] = useState(0)

    useImperativeHandle(ref, () => ({
      reset: () => {
        callbacksRef.current.onTokenChange(null)
        const api = (window as TurnstileWindow).turnstile
        if (api && widgetIdRef.current) {
          try {
            api.reset(widgetIdRef.current)
          } catch {
            // Abaikan error reset jika widget belum terpasang penuh
          }
        }
      },
    }))

    useEffect(() => {
      if (!enabled || !siteKey) return
      let cancelled = false
      let mountedWidgetId: string | null = null

      setLoadError(null)
      callbacksRef.current.onTokenChange(null)

      loadTurnstileScript()
        .then((api) => {
          if (cancelled || !containerRef.current) return
          const safeAction = isValidTurnstileAction(action) ? action : undefined
          mountedWidgetId = api.render(containerRef.current, {
            sitekey: siteKey,
            action: safeAction,
            ...(appearance ? { appearance } : {}),
            theme: 'light',
            language: 'id',
            callback: (token) => {
              if (cancelled) return
              setLoadError(null)
              callbacksRef.current.onWidgetError?.(null)
              callbacksRef.current.onTokenChange(token)
            },
            'expired-callback': () => {
              if (cancelled) return
              callbacksRef.current.onTokenChange(null)
              setLoadError('Halaman sempat kedaluwarsa, sedang menyegarkan otomatis...')
              if (mountedWidgetId) {
                try {
                  api.reset(mountedWidgetId)
                } catch {
                  // Abaikan error reset saat widget sedang dilepas
                }
              }
            },
            'timeout-callback': () => {
              if (cancelled) return
              callbacksRef.current.onTokenChange(null)
              setLoadError(FRIENDLY_CONNECTION_ERROR)
              if (mountedWidgetId) {
                try {
                  api.reset(mountedWidgetId)
                } catch {
                  // Abaikan error reset saat widget sedang dilepas
                }
              }
            },
            'error-callback': (errorCode) => {
              if (cancelled) return
              callbacksRef.current.onTokenChange(null)
              console.warn('[Turnstile] error-callback:', errorCode ?? 'unknown')
              setLoadError(FRIENDLY_CONNECTION_ERROR)
              callbacksRef.current.onWidgetError?.(FRIENDLY_CONNECTION_ERROR)
            },
          })
          widgetIdRef.current = mountedWidgetId
        })
        .catch(() => {
          if (cancelled) return
          callbacksRef.current.onTokenChange(null)
          setLoadError(FRIENDLY_CONNECTION_ERROR)
          callbacksRef.current.onWidgetError?.(FRIENDLY_CONNECTION_ERROR)
        })

      return () => {
        cancelled = true
        const api = (window as TurnstileWindow).turnstile
        if (api && mountedWidgetId) {
          try {
            api.remove(mountedWidgetId)
          } catch {
            // Widget sudah terlepas
          }
        }
        widgetIdRef.current = null
      }
    }, [enabled, siteKey, action, appearance, retryKey])

    if (!enabled) return null

    const containerClass =
      appearance === 'interaction-only'
        ? 'flex items-center justify-start'
        : 'flex min-h-[66px] items-center justify-start'

    return (
      <div className="flex w-full flex-col gap-1.5">
        <div ref={containerRef} className={containerClass} />
        {loadError && (
          <p
            className="flex flex-wrap items-center gap-2 text-xs text-destructive"
            role="status"
          >
            <span>{loadError}</span>
            <button
              type="button"
              className="cursor-pointer rounded-md border border-brand-line bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand-foreground transition-colors duration-150 hover:bg-brand-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setRetryKey((prev) => prev + 1)}
            >
              Coba Lagi
            </button>
          </p>
        )}
      </div>
    )
  }
)
