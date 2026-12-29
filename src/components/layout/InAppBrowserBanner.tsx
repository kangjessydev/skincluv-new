// src/components/layout/InAppBrowserBanner.tsx
// Non-intrusive WebView detector banner guiding TikTok/IG/Shopee users to Chrome/Safari (Invariant 27).

import { useMemo, useState } from 'react'
import { Check, Copy, ExternalLink, X } from 'lucide-react'
import { detectInAppBrowser } from '@/utils/webviewDetector'

const DISMISS_KEY = 'skincluv_webview_banner_dismissed'

function readDismissed(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage?.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export function InAppBrowserBanner() {
  const detection = useMemo(() => detectInAppBrowser(), [])
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissed())
  const [copied, setCopied] = useState(false)

  if (!detection.isInAppBrowser || dismissed) return null

  const handleDismiss = () => {
    setDismissed(true)
    try {
      window.sessionStorage?.setItem(DISMISS_KEY, '1')
    } catch {
      // Ignore strict WebView storage restrictions
    }
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      role="status"
      className="border-b border-gold-line bg-gold-soft px-3 py-2.5 text-foreground sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 sm:items-center">
        <div className="flex min-w-0 items-start gap-2.5">
          <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-foreground">
            <strong className="font-bold">
              Kamu membuka Skincluv dari aplikasi {detection.appLabel}.
            </strong>{' '}
            {detection.openInstruction} Atau langsung <strong>masuk cepat pakai kode email</strong>{' '}
            di sini.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopyUrl()}
            className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-gold-line bg-card px-2.5 text-[11px] font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup panduan browser"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
