// src/utils/webviewDetector.ts
// In-app browser (WebView) detector for TikTok, Instagram, Facebook, LINE, and Shopee (Invariant 27).

export type InAppBrowserApp = 'tiktok' | 'instagram' | 'facebook' | 'line' | 'shopee' | 'other'
export type MobilePlatform = 'ios' | 'android' | 'desktop'

export interface WebViewDetectionResult {
  isInAppBrowser: boolean
  app: InAppBrowserApp | null
  appLabel: string | null
  platform: MobilePlatform
  recommendedBrowser: 'Safari' | 'Chrome' | 'Chrome/Safari'
  openInstruction: string
}

const APP_PATTERNS: ReadonlyArray<{ app: InAppBrowserApp; label: string; regex: RegExp }> = [
  { app: 'tiktok', label: 'TikTok', regex: /\b(?:BytedanceWebview|musical_ly|TikTok|Trill)\b/i },
  { app: 'instagram', label: 'Instagram', regex: /\bInstagram\b/i },
  { app: 'shopee', label: 'Shopee', regex: /\bShopee(?:App|RN|ID|SG|MY|PH|TH|VN|TW)?\b/i },
  { app: 'line', label: 'LINE', regex: /\bLine\//i },
  { app: 'facebook', label: 'Facebook', regex: /\b(?:FBAN|FBAV|FB_IAB)\b/i },
]

export function detectInAppBrowser(userAgent?: string): WebViewDetectionResult {
  const ua =
    userAgent !== undefined
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent || ''
        : ''

  const platform: MobilePlatform = /iPhone|iPad|iPod/i.test(ua)
    ? 'ios'
    : /Android/i.test(ua)
      ? 'android'
      : 'desktop'

  const recommendedBrowser: WebViewDetectionResult['recommendedBrowser'] =
    platform === 'ios' ? 'Safari' : platform === 'android' ? 'Chrome' : 'Chrome/Safari'

  for (const entry of APP_PATTERNS) {
    if (entry.regex.test(ua)) {
      const openInstruction =
        platform === 'ios'
          ? 'Ketuk ikon titik tiga (•••) lalu pilih "Buka di Safari" agar login dan unggah foto berjalan lancar.'
          : 'Ketuk ikon titik tiga (⋮) di pojok kanan atas lalu pilih "Buka di Browser / Chrome" agar login dan unggah foto berjalan lancar.'

      return {
        isInAppBrowser: true,
        app: entry.app,
        appLabel: entry.label,
        platform,
        recommendedBrowser,
        openInstruction,
      }
    }
  }

  return {
    isInAppBrowser: false,
    app: null,
    appLabel: null,
    platform,
    recommendedBrowser,
    openInstruction: '',
  }
}
