import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  chatWorkspaceTools,
  getPageContextTitle,
  isSubpagePath,
  mobileBottomNavItems,
  navMainItems,
  navOtherItems,
} from '@/components/layout/appLayoutNav'
import { SUGGESTION_CHIPS, sanitizeUuid } from '@/pages/app/chatbotTypes'
import {
  getMainAppDashboardHref,
  getAdminPortalHref,
  getSafeHttpOrigin,
  resolveAppSurface,
} from '@/utils/appSurface'
import {
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isTurnstileUiError,
} from '@/utils/turnstile'
import {
  buildSearchQuery,
  scrubPiiFromSearchText,
} from '../supabase/functions/_shared/searchQuery'
import {
  normalizeMarketConcern,
  parseIngredientNamesFromText,
} from '../supabase/functions/invoke-ai/analyticsTracking'
import {
  validateContactPayload,
  verifyTurnstileSiteverifyPayload,
} from '../supabase/functions/submit-contact/validation'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')
const countLines = (text: string) =>
  text.length === 0 ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length

const INVARIANT_19_FORBIDDEN =
  /\b(diagnosis|terapi|resep|mengobati|menyembuhkan|klinis|medis|dermatologis)\b/i

const HARDCODED_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b|rgba?\(/
const INLINE_STYLE_PATTERN = /\bstyle=\{\{/
const CLICKABLE_DIV_PATTERN = /<div\b[^>]*\bonClick=/s
const EXPLICIT_ANY_ANNOTATION_PATTERN = /(:\s*any\b|\bas\s+any\b|<any>|\bany\s*\[\]|\bany\s*\||\|\s*any\b)/

function walkSourceFiles(relDir: string, exts: string[], out: string[] = []): string[] {
  const absDir = path.join(ROOT_DIR, relDir)
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir, entry.name)
    if (entry.isDirectory()) {
      walkSourceFiles(relPath, exts, out)
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(relPath)
    }
  }
  return out
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

function extractOpeningTags(source: string, tagName: string): string[] {
  const tags: string[] = []
  const marker = `<${tagName}`
  let idx = 0
  while (idx < source.length) {
    const found = source.indexOf(marker, idx)
    if (found === -1) break
    const nextChar = source[found + marker.length]
    if (!nextChar || !/[\s/>]/.test(nextChar)) {
      idx = found + marker.length
      continue
    }
    let pos = found + marker.length
    let braceDepth = 0
    let quote: string | null = null
    while (pos < source.length) {
      const ch = source[pos]
      if (quote) {
        if (ch === '\\') {
          pos += 2
          continue
        }
        if (ch === quote) quote = null
      } else if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch
      } else if (ch === '{') {
        braceDepth += 1
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1)
      } else if (ch === '>' && braceDepth === 0) {
        tags.push(source.slice(found, pos + 1))
        pos += 1
        break
      }
      pos += 1
    }
    idx = pos
  }
  return tags
}

function extractBraceBlock(text: string, openBraceIndex: number): string {
  let depth = 0
  for (let i = openBraceIndex; i < text.length; i++) {
    if (text[i] === '{') depth += 1
    else if (text[i] === '}') {
      depth -= 1
      if (depth === 0) return text.slice(openBraceIndex + 1, i)
    }
  }
  return ''
}

function extractRouteBlock(source: string, elementExpr: string): string {
  const marker = `element={${elementExpr}}>`
  const start = source.indexOf(marker)
  if (start === -1) return ''
  const end = source.indexOf('</Route>', start)
  return end === -1 ? '' : source.slice(start, end)
}

function extractCssRuleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{`))
  if (!match || match.index === undefined) return null
  const openIdx = css.indexOf('{', match.index)
  return openIdx === -1 ? null : extractBraceBlock(css, openIdx)
}

describe('Skinsistant-First Navigation, Accessibility & Clean-Room Contracts', () => {
  it('menempatkan Skinsistant AI di posisi pertama navMainItems, menjaga Ringkasan Kulit, label Invarian 23 & Center FAB mobile', () => {
    expect(navMainItems[0].to).toBe('/chatbot')
    expect(navMainItems[0].label).toBe('Skinsistant AI')
    expect(navMainItems[0].badge).toBe('AI')

    const dashboardItem = navMainItems.find((i) => i.to === '/dashboard')
    expect(dashboardItem?.label).toBe('Ringkasan Kulit')

    const faceScanItem = navMainItems.find((i) => i.to === '/face-scan')
    expect(faceScanItem?.label).toBe('Skin Assessment')

    const ingredientItem = navMainItems.find((i) => i.to === '/ingredient-scan')
    expect(ingredientItem?.label).toBe('Analisis Komposisi')

    expect(navOtherItems.map((i) => i.to)).toEqual([
      '/scan-history',
      '/missions',
      '/paket',
      '/faq',
    ])

    expect(mobileBottomNavItems).toHaveLength(5)
    expect(mobileBottomNavItems[2]).toMatchObject({
      to: '/chatbot',
      isCenterFab: true,
    })

    expect(getPageContextTitle('/chatbot')).toBe('Skinsistant AI')
    expect(getPageContextTitle('/chatbot/abc-123')).toBe('Skinsistant AI')
    expect(getPageContextTitle('/dashboard')).toBe('Ringkasan Kulit')
    expect(getPageContextTitle('/face-scan')).toBe('Skin Assessment')
    expect(getPageContextTitle('/ingredient-scan')).toBe('Analisis Komposisi')
    expect(getPageContextTitle('/rute-tidak-dikenal')).toBe('Skinsistant AI')

    expect(isSubpagePath('/chatbot')).toBe(false)
    expect(isSubpagePath('/dashboard')).toBe(false)
    expect(isSubpagePath('/profile/skin')).toBe(true)
  })

  it('memvalidasi kontrak Unified ConsumerShell (17 rute konsumen terpadu, hapus file legacy, a11y, token murni, hitbox & disclaimer mobile)', () => {
    // 1. ConsumerSubRouter routes all 17 authenticated consumer routes (incl. /chatbot & /chatbot/:sessionId) inside <ConsumerShell />
    const router = readRepo('src/routes/ConsumerSubRouter.tsx')
    const shellRouteBlock = extractRouteBlock(router, 'user ? <ConsumerShell /> : <Navigate to="/login" replace />')

    expect(shellRouteBlock.length).toBeGreaterThan(0)
    expect(router).not.toContain('<AppLayout')
    expect(router).not.toContain('<ChatWorkspaceLayout')
    expect(extractRouteBlock(router, 'user ? <Outlet /> : <Navigate to="/login" replace />')).toBe('')

    for (const authedRoute of [
      'chatbot',
      'chatbot/:sessionId',
      'dashboard',
      'face-scan',
      'scan-history',
      'ingredient-scan',
      'missions',
      'paket',
      'faq',
      'checkout',
      'checkout/:reference',
      'transactions',
      'coin-history',
      'payment-success',
      'profile',
      'profile/skin',
      'profile/billing',
      'privacy-center',
      'notifications',
    ]) {
      expect(shellRouteBlock, `Rute ${authedRoute} hilang dari <ConsumerShell />`).toContain(
        `path="${authedRoute}"`
      )
    }
    expect(shellRouteBlock).toContain('<ChatbotPage />')

    // Cross-impact check: authenticated public CTA, /app redirect, and LoginPage open-redirect list
    expect(readRepo('src/components/layout/PublicLayout.tsx')).toContain('to="/chatbot"')
    expect(shellRouteBlock).toContain('<Route path="app" element={<Navigate to="/chatbot" replace />} />')
    expect(readRepo('src/pages/auth/LoginPage.tsx')).toContain("'/chatbot'")

    // ConsumerTopbar no longer uses legacy ChatbotMobileMenu or isChatbotRoute branch
    const topbar = readRepo('src/components/layout/ConsumerTopbar.tsx')
    expect(topbar).not.toContain('ChatbotMobileMenu')
    expect(topbar).not.toContain('isChatbotRoute')
    expect(topbar).toContain('cluv-consumer-bell-btn')
    expect(topbar).toContain('is-desktop-only')

    // 2. Deleted legacy files are absent on disk and unreferenced in active src/ code
    const removedLegacy = [
      'src/components/chat/ChatHeaderBar.tsx',
      'src/components/chat/ChatHistoryModal.tsx',
      'src/components/layout/ChatbotMobileMenu.tsx',
      'src/components/layout/AppLayout.tsx',
      'src/components/layout/AppTopbar.tsx',
      'src/components/chat/ChatWorkspaceLayout.tsx',
      'src/components/chat/ChatWorkspaceSidebar.tsx',
      'src/components/chat/ChatWorkspaceTopbar.tsx',
    ]
    for (const rel of removedLegacy) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel)), `${rel} seharusnya sudah dihapus`).toBe(false)
    }

    const legacyRefPattern =
      /\b(ChatHeaderBar|ChatHistoryModal|ChatbotMobileMenu|AppLayout|AppTopbar|ChatWorkspaceLayout|ChatWorkspaceSidebar|ChatWorkspaceTopbar)\b|cluv:chatbot-/
    const srcFiles = walkSourceFiles('src', ['.ts', '.tsx', '.css'])
    const staleRefs = srcFiles.filter((rel) => legacyRefPattern.test(stripComments(readRepo(rel))))
    expect(staleRefs).toEqual([])

    // 3. New Unified ConsumerShell components satisfy clean-room, Invarian 19, a11y & <= 300 lines
    const shellFiles = [
      'src/components/layout/ConsumerShell.tsx',
      'src/components/layout/ConsumerSidebar.tsx',
      'src/components/layout/consumerSidebarItems.tsx',
      'src/components/layout/ConsumerTopbar.tsx',
      'src/components/layout/ConsumerBottomNav.tsx',
      'src/components/layout/OfflineStatusBanner.tsx',
      'src/components/layout/consumerShellContext.tsx',
      'src/components/layout/useConsumerShellState.ts',
      'src/components/chat/ChatConfirmSheet.tsx',
      'src/components/chat/ChatShellSlotElements.tsx',
    ]

    for (const rel of shellFiles) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel)), `${rel} harus ada`).toBe(true)
      const src = readRepo(rel)
      const codeOnly = stripComments(src)

      expect(countLines(src), `${rel} melebihi 300 baris`).toBeLessThanOrEqual(300)
      expect(codeOnly, `${rel} mengandung hardcoded color`).not.toMatch(HARDCODED_COLOR_PATTERN)
      expect(codeOnly, `${rel} mengandung inline style`).not.toMatch(INLINE_STYLE_PATTERN)
      expect(codeOnly, `${rel} mengandung <div onClick>`).not.toMatch(CLICKABLE_DIV_PATTERN)
      expect(codeOnly, `${rel} mengandung anotasi any eksplisit`).not.toMatch(EXPLICIT_ANY_ANNOTATION_PATTERN)
      expect(codeOnly, `${rel} mengandung identifier any eksplisit`).not.toMatch(/\bany\b/)
      expect(codeOnly, `${rel} mengandung istilah terlarang Invarian 19`).not.toMatch(INVARIANT_19_FORBIDDEN)
      expect(codeOnly, `${rel} mengandung dangerouslySetInnerHTML`).not.toContain('dangerouslySetInnerHTML')

      const buttonTags = extractOpeningTags(codeOnly, 'button')
      for (const tag of buttonTags) {
        expect(tag, `${rel} memiliki <button> tanpa type valid: ${tag}`).toMatch(
          /\btype="(button|submit)"/
        )
      }
    }

    // Escape handler, focus return, focus trap & inert contracts (P1-02)
    const shellState = readRepo('src/components/layout/useConsumerShellState.ts')
    expect(shellState).toContain("event.key === 'Escape'")
    expect(shellState).toContain("document.querySelector('.cluv-sheet-overlay')")
    expect(shellState).toContain("document.querySelector('.cluv-modal-overlay')")
    expect(shellState).toContain("document.querySelector('.cluv-menu-content')")
    expect(shellState).toContain('setIsMobileDrawerOpen(false)')
    expect(shellState).toContain('mobileTriggerRef.current?.focus()')
    expect(shellState).toContain('pendingDesktopFocusRef')
    expect(shellState).toContain('const handleToggleDesktopSidebar = () =>')
    expect(shellState).toContain(
      "const focusEl = () => (target === 'expand' ? expandButtonRef.current : collapseButtonRef.current)"
    )
    expect(shellState).toContain('window.requestAnimationFrame(() => focusEl()?.focus())')
    expect(shellState).toContain('if (expected && document.activeElement !== expected) expected.focus()')

    const shellComponent = readRepo('src/components/layout/ConsumerShell.tsx')
    expect(shellComponent).toContain('onToggleCollapse={shell.handleToggleDesktopSidebar}')
    expect(shellComponent).toContain('onExpandDesktopSidebar={shell.handleToggleDesktopSidebar}')

    const sidebar = readRepo('src/components/layout/ConsumerSidebar.tsx')
    const sidebarItems = readRepo('src/components/layout/consumerSidebarItems.tsx')
    expect(sidebar).toContain('id="cluv-consumer-sidebar"')
    expect(sidebar).toContain('<DropdownMenu')
    expect(sidebar).toContain('side="top"')
    expect(sidebar).toContain('items={accountMenuItems}')
    expect(sidebar).toContain('buildConsumerAccountItems')
    expect(sidebar).toContain("role={isMobileViewport && isMobileDrawerOpen ? 'dialog' : undefined}")
    expect(sidebar).toContain("aria-modal={isMobileViewport && isMobileDrawerOpen ? 'true' : undefined}")
    expect(sidebar).toContain('inert={isSidebarHidden || undefined}')
    expect(sidebar).toContain('closeDrawerBtnRef.current?.focus()')
    expect(sidebar).toContain("event.key !== 'Tab'")
    expect(sidebar).toContain('FOCUSABLE_SELECTOR')
    expect(sidebar).toContain("document.querySelector('.cluv-sheet-overlay')")
    expect(sidebar).toContain("document.querySelector('.cluv-modal-overlay')")
    expect(sidebar).toContain("document.querySelector('.cluv-menu-content')")
    expect(sidebar).toContain('ref={collapseButtonRef}')
    expect(sidebar).toContain('chatWorkspaceTools.map')
    // Backdrop button must not be keyboard-tabbable
    const backdropTag = extractOpeningTags(sidebar, 'button').find((t) =>
      t.includes('cluv-consumer-sidebar-backdrop')
    )
    expect(backdropTag, 'Backdrop button harus ada').toBeDefined()
    expect(backdropTag).toContain('tabIndex={-1}')
    // Canonical label "Paket Akses" (P2-01) & distinct icons
    expect(sidebar).toContain('<span>Paket Akses</span>')
    expect(sidebar).not.toContain('Paket &amp; Credits')
    expect(sidebar).not.toContain('Paket & Credits')
    expect(sidebar).toContain('<Crown size={15} aria-hidden="true" />')
    expect(sidebarItems).toContain('<Lock size={15} aria-hidden="true" />')

    expect(topbar).toContain('ref={mobileMenuTriggerRef}')
    expect(topbar).toContain('ref={expandButtonRef}')
    expect(topbar).toContain('aria-controls="cluv-consumer-sidebar"')
    expect(topbar).toContain('aria-expanded={isMobileDrawerOpen}')

    // P1-01: Confirmed session deletion via ChatConfirmSheet + ChatConfirmAction
    const chatbotTypes = readRepo('src/pages/app/chatbotTypes.ts')
    expect(chatbotTypes).toMatch(/type ChatConfirmAction\s*=[^;\n]*'delete_session'/)

    const confirmSheet = readRepo('src/components/chat/ChatConfirmSheet.tsx')
    expect(confirmSheet).toContain('<BottomSheet')
    expect(confirmSheet).toContain('onClose={onCancel}')
    expect(confirmSheet).toContain('Hapus Percakapan Ini?')

    expect(shellState).toContain('requestDeleteSession')
    expect(shellState).toContain('deleteSessionCascadeDb')
    expect(shellComponent).toContain("shell.pendingDeleteSessionId ? 'delete_session' : null")
    expect(shellComponent).toContain('void shell.confirmDeleteSession()')

    const sessionHook = readRepo('src/hooks/useChatbotSession.ts')
    expect(sessionHook).toContain('useConsumerShell()')
    expect(sessionHook).toContain('requestDeleteSession')
    expect(sessionHook).toContain('cancelPendingConfirm')

    const chatbotPageSrc = readRepo('src/pages/app/ChatbotPage.tsx')
    expect(chatbotPageSrc).toContain('chat.cancelPendingConfirm')
    expect(chatbotPageSrc).toContain('chat.confirmPendingAction')

    // Navigation links to all secondary app destinations exist in sidebar + chatWorkspaceTools + account menu
    const literalSidebarLinks = [...sidebar.matchAll(/\bto="(\/[^"]+)"/g)].map((m) => m[1])
    const accountMenuPaths = [...sidebarItems.matchAll(/onNavigatePath\('(\/[^']+)'\)/g)].map((m) => m[1])
    const reachableRoutes = new Set([
      ...chatWorkspaceTools.map((i) => i.to),
      ...literalSidebarLinks,
      ...accountMenuPaths,
    ])
    for (const target of [
      '/dashboard',
      '/face-scan',
      '/ingredient-scan',
      '/scan-history',
      '/missions',
      '/paket',
      '/profile',
      '/transactions',
      '/privacy-center',
      '/notifications',
      '/faq',
    ]) {
      expect(reachableRoutes.has(target), `Tautan navigasi ${target} hilang dari ConsumerSidebar`).toBe(true)
    }

    // 4. ChatFeedbackBar exposes data-feedback-rating, aria-hidden icons & activeLogIdRef race guard (P2-06)
    const feedbackBar = readRepo('src/components/chat/ChatFeedbackBar.tsx')
    expect(feedbackBar).toContain('data-feedback-rating={rating}')
    expect(feedbackBar).toContain('<ThumbsUp size={13} aria-hidden="true" />')
    expect(feedbackBar).toContain('<ThumbsDown size={13} aria-hidden="true" />')
    expect(feedbackBar).toContain('activeLogIdRef')
    expect(feedbackBar).toContain('activeLogIdRef.current !== requestLogId')
    expect(feedbackBar).toContain('activeLogIdRef.current === requestLogId')

    // 5. consumer-shell.css uses pure var(--cluv-*) tokens, avoids grid-template-columns transition (P2-03), safe-area & 36px touch delete target
    const consumerShellCss = readRepo('src/styles/cluv/app/consumer-shell.css').replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    )
    expect(consumerShellCss).not.toMatch(HARDCODED_COLOR_PATTERN)
    expect(consumerShellCss).not.toMatch(/transition\s*:[^;]*grid-template-columns/i)
    expect(consumerShellCss).toContain('env(safe-area-inset-bottom')
    expect(readRepo('src/styles/cluv/index.css')).toContain("@import './app/consumer-shell.css'")

    const tabletMediaMatch = consumerShellCss.match(/@media\s*\(\s*max-width\s*:\s*1024px\s*\)\s*\{/)
    expect(tabletMediaMatch).not.toBeNull()
    const tabletBlock = extractBraceBlock(
      consumerShellCss,
      consumerShellCss.indexOf('{', tabletMediaMatch?.index ?? 0)
    )
    const touchDeleteRule = extractCssRuleBody(tabletBlock, '.cluv-consumer-session-del')
    expect(touchDeleteRule).not.toBeNull()
    expect(touchDeleteRule).toMatch(/\bwidth\s*:\s*36px\b/)
    expect(touchDeleteRule).toMatch(/\bheight\s*:\s*36px\b/)

    // 6. chat.css removes .cluv-chat-feedback-btn::after overlay, uses real >=32px box (36px mobile/touch) & gap>=8px, stacks .cluv-chat-banner & keeps .cluv-chat-disclaimer visible on mobile
    const chatCss = readRepo('src/styles/cluv/components/chat.css')
    expect(chatCss).not.toContain('.cluv-chat-feedback-btn::after')
    const feedbackRule = extractCssRuleBody(chatCss, '.cluv-chat-feedback')
    const feedbackBtnRule = extractCssRuleBody(chatCss, '.cluv-chat-feedback-btn')
    expect(feedbackRule, '.cluv-chat-feedback rule harus ada').not.toBeNull()
    expect(feedbackBtnRule, '.cluv-chat-feedback-btn rule harus ada').not.toBeNull()

    const gapMatch = feedbackRule?.match(/\bgap\s*:\s*(\d+(?:\.\d+)?)px/i)
    const gapPx = gapMatch ? Number(gapMatch[1]) : 0
    const btnWidthMatch = feedbackBtnRule?.match(/\bwidth\s*:\s*(\d+(?:\.\d+)?)px/i)
    const btnHeightMatch = feedbackBtnRule?.match(/\bheight\s*:\s*(\d+(?:\.\d+)?)px/i)
    expect(gapPx).toBeGreaterThanOrEqual(8)
    expect(btnWidthMatch ? Number(btnWidthMatch[1]) : 0).toBeGreaterThanOrEqual(32)
    expect(btnHeightMatch ? Number(btnHeightMatch[1]) : 0).toBeGreaterThanOrEqual(32)

    const feedbackTouchMedia = chatCss.match(
      /@media\s*\(\s*max-width\s*:\s*768px\s*\)\s*,\s*\(\s*hover\s*:\s*none\s*\)\s*\{/
    )
    expect(feedbackTouchMedia).not.toBeNull()
    const feedbackTouchBlock = extractBraceBlock(
      chatCss,
      chatCss.indexOf('{', feedbackTouchMedia?.index ?? 0)
    )
    const feedbackTouchBtnRule = extractCssRuleBody(feedbackTouchBlock, '.cluv-chat-feedback-btn')
    expect(feedbackTouchBtnRule).toMatch(/\bwidth\s*:\s*36px\b/)
    expect(feedbackTouchBtnRule).toMatch(/\bheight\s*:\s*36px\b/)

    const mobileMediaMatch = chatCss.match(/@media\s*\(\s*max-width\s*:\s*768px\s*\)\s*\{/)
    expect(mobileMediaMatch, '@media (max-width: 768px) harus ada di chat.css').not.toBeNull()
    const mobileOpenBrace = chatCss.indexOf('{', mobileMediaMatch?.index ?? 0)
    const mobileBlock = extractBraceBlock(chatCss, mobileOpenBrace)
    const mobileBannerRule = extractCssRuleBody(mobileBlock, '.cluv-chat-banner')
    expect(mobileBannerRule, '.cluv-chat-banner rule di mobile harus ada').not.toBeNull()
    expect(mobileBannerRule).toMatch(/\bflex-direction\s*:\s*column\b/i)
    const mobileDisclaimerRule = extractCssRuleBody(mobileBlock, '.cluv-chat-disclaimer')
    expect(mobileDisclaimerRule, '.cluv-chat-disclaimer rule di mobile harus ada').not.toBeNull()
    expect(mobileDisclaimerRule).not.toMatch(/\bdisplay\s*:\s*none\b/i)

    // ChatComposer decorative warning icon hidden from AT
    expect(readRepo('src/components/chat/ChatComposer.tsx')).toContain(
      '<ShieldAlert size={12} aria-hidden="true" />'
    )
  })

  it('memvalidasi SUGGESTION_CHIPS, ChatWelcomeHero (Invarian 19, a11y, zero hex/style), dan ChatComposer', () => {
    expect(SUGGESTION_CHIPS).toHaveLength(4)
    for (const chip of SUGGESTION_CHIPS) {
      expect(chip.trim().length).toBeGreaterThan(10)
      expect(chip).not.toMatch(INVARIANT_19_FORBIDDEN)
    }

    const hero = readRepo('src/components/chat/ChatWelcomeHero.tsx')
    expect(hero).not.toMatch(INVARIANT_19_FORBIDDEN)
    expect(hero).not.toMatch(HARDCODED_COLOR_PATTERN)
    expect(hero).not.toMatch(INLINE_STYLE_PATTERN)
    expect(hero).not.toMatch(CLICKABLE_DIV_PATTERN)
    expect(hero).not.toContain('dangerouslySetInnerHTML')
    expect(hero).toContain("onNavigate('/face-scan')")
    expect(hero).toContain("onNavigate('/dashboard')")
    expect(hero).toContain('onTriggerPhotoUpload')
    expect(hero).toContain('SUGGESTION_CHIPS.map')

    const heroButtons = hero.match(/<button\b[^>]*>/g) ?? []
    expect(heroButtons.length).toBeGreaterThanOrEqual(4)
    for (const btn of heroButtons) {
      expect(btn).toContain('type="button"')
    }

    const composer = readRepo('src/components/chat/ChatComposer.tsx')
    expect(composer).toContain('fileInputRef?: RefObject<HTMLInputElement | null>')
    expect(composer).toContain('const activeFileInputRef = fileInputRef ?? internalFileInputRef')
    expect(composer).toContain('accept="image/jpeg,image/png,image/webp"')
    expect(composer).toContain('aria-label="Lampirkan foto kemasan skincare"')
    expect(composer).toContain("onNavigate('/face-scan')")
    expect(composer).toContain('aria-label="Buka Skin Assessment AI"')
    expect(composer).not.toMatch(HARDCODED_COLOR_PATTERN)
    expect(composer).not.toMatch(INLINE_STYLE_PATTERN)
    expect(composer).not.toMatch(CLICKABLE_DIV_PATTERN)
    // Disclaimer must remain explicitly negative regarding medical/diagnostic claims
    expect(composer).toMatch(/bukan diagnosis atau\s+tindakan medis profesional/i)

    const composerButtons = composer.match(/<button\b[^>]*>/g) ?? []
    expect(composerButtons.length).toBeGreaterThanOrEqual(5)
    for (const btn of composerButtons) {
      expect(btn).toMatch(/type="(button|submit)"/)
    }

    const chatbotPage = readRepo('src/pages/app/ChatbotPage.tsx')
    expect(chatbotPage).toContain('const composerFileInputRef = useRef<HTMLInputElement>(null)')
    expect(chatbotPage).toContain('fileInputRef={composerFileInputRef}')
    expect(chatbotPage).toContain('onTriggerPhotoUpload={() => composerFileInputRef.current?.click()}')
  })

  it('menjaga seluruh file Skinsistant-First & ConsumerShell terbaru tetap ramping <= 300 baris', () => {
    const targets = [
      'src/components/layout/ConsumerShell.tsx',
      'src/components/layout/ConsumerSidebar.tsx',
      'src/components/layout/consumerSidebarItems.tsx',
      'src/components/layout/ConsumerTopbar.tsx',
      'src/components/layout/ConsumerBottomNav.tsx',
      'src/components/layout/OfflineStatusBanner.tsx',
      'src/components/layout/consumerShellContext.tsx',
      'src/components/layout/useConsumerShellState.ts',
      'src/components/chat/ChatShellSlotElements.tsx',
      'src/components/chat/ChatConfirmSheet.tsx',
      'src/components/chat/ChatMemoryModal.tsx',
      'src/components/chat/ChatWelcomeHero.tsx',
      'src/pages/app/ChatbotPage.tsx',
      'src/components/chat/ChatMessageList.tsx',
      'src/components/chat/ChatComposer.tsx',
    ]

    for (const relPath of targets) {
      expect(countLines(readRepo(relPath)), `${relPath} melebihi 300 baris`).toBeLessThanOrEqual(300)
    }
  })
})

describe('Adversarial Regression Probes (Batch A–D-2)', () => {
  it('parseIngredientNamesFromText menangani spasi ganda, duplikat, separator, batas panjang, dan injeksi URL/JSON', () => {
    expect(
      parseIngredientNamesFromText(
        'Komposisi Bahan:   Aqua  ,  niacinamide ;  NIACINAMIDE •  Glycerin\n  zinc   pca. '
      )
    ).toEqual(['Aqua', 'niacinamide', 'Glycerin', 'zinc pca'])

    expect(parseIngredientNamesFromText('Ingredients- Aqua, Glycerin')).toEqual(['Aqua', 'Glycerin'])
    expect(parseIngredientNamesFromText('Aqua')).toEqual([])
    expect(parseIngredientNamesFromText('')).toEqual([])
    expect(parseIngredientNamesFromText('   \u200B\uFEFF  ')).toEqual([])

    // 3-value BVA token length: 1 (reject), 2 (accept), 80 (accept), 81 (reject)
    expect(parseIngredientNamesFromText(`A, ${'b'.repeat(81)}, Zn, ${'c'.repeat(80)}`)).toEqual([
      'Zn',
      'c'.repeat(80),
    ])

    // URL, email, JSON braces filtered out
    expect(
      parseIngredientNamesFromText(
        'https://evil.example, http://a.b, x@y.co, {"role":"system"}, Aqua, Ceramide NP'
      )
    ).toEqual(['Aqua', 'Ceramide NP'])
  })

  it('parseIngredientNamesFromText menolak fragmen SQL-like, tag HTML XSS, dan skema javascript:', () => {
    expect(
      parseIngredientNamesFromText(
        "Aqua, '; DROP TABLE users; --, <script>alert(1)</script>, javascript:alert(1), Glycerin"
      )
    ).toEqual(['Aqua', 'Glycerin'])
  })

  it('normalizeMarketConcern memprioritaskan Flek Hitam dan menolak email, telepon kontinu, URL, panjang > 60 & Unicode noise', () => {
    expect(normalizeMarketConcern('Flek Hitam & Noda Bekas Jerawat')).toBe('Flek Hitam')
    expect(normalizeMarketConcern('Jerawat & Beruntusan')).toBe('Jerawat')
    expect(normalizeMarketConcern('flek user@example.com')).toBeNull()
    expect(normalizeMarketConcern('jerawat 081234567890')).toBeNull()
    expect(normalizeMarketConcern('https://skincluv.com/flek')).toBeNull()
    expect(normalizeMarketConcern('http://evil.test jerawat')).toBeNull()

    // 3-value BVA length: 60 (accept), 61 (reject)
    const len60 = `flek ${'x'.repeat(55)}`
    const len61 = `flek ${'x'.repeat(56)}`
    expect(len60).toHaveLength(60)
    expect(len61).toHaveLength(61)
    expect(normalizeMarketConcern(len60)).toBe('Flek Hitam')
    expect(normalizeMarketConcern(len61)).toBeNull()

    // Unicode noise & homoglyphs
    expect(normalizeMarketConcern('f\u200Blek')).toBeNull()
    expect(normalizeMarketConcern('fl\u0435k')).toBeNull() // Cyrillic 'е'
    expect(normalizeMarketConcern('✨🌸🔥')).toBeNull()
    expect(normalizeMarketConcern('   ')).toBeNull()
    expect(normalizeMarketConcern(null)).toBeNull()
    expect(normalizeMarketConcern(undefined)).toBeNull()
  })

  it('normalizeMarketConcern menolak nomor telepon Indonesia berformat strip/spasi yang mengandung keyword', () => {
    expect(normalizeMarketConcern('flek 0812-3456-7890')).toBeNull()
    expect(normalizeMarketConcern('jerawat +62 812 3456 7890')).toBeNull()
  })

  it('sanitizeUuid hanya meloloskan UUID valid dan menolak SQLi, XSS, whitespace, null-byte, dan tipe non-string', () => {
    const valid = '11111111-2222-4333-8444-555555555555'
    expect(sanitizeUuid(valid)).toBe(valid)
    expect(sanitizeUuid(`  ${valid.toUpperCase()}  `)).toBe(valid.toUpperCase())

    expect(sanitizeUuid(`${valid}' OR '1'='1`)).toBeUndefined()
    expect(sanitizeUuid('<script>alert(1)</script>')).toBeUndefined()
    expect(sanitizeUuid(`${valid}<img src=x onerror=alert(1)>`)).toBeUndefined()
    expect(sanitizeUuid(`${valid}\0`)).toBeUndefined()
    expect(sanitizeUuid('11111111-2222-4333-8444-55555555555g')).toBeUndefined()
    expect(sanitizeUuid('11111111222243338444555555555555')).toBeUndefined()
    expect(sanitizeUuid(valid.slice(0, 35))).toBeUndefined()
    expect(sanitizeUuid(`${valid}a`)).toBeUndefined()
    expect(sanitizeUuid('')).toBeUndefined()
    expect(sanitizeUuid('   \n\t  ')).toBeUndefined()
    expect(sanitizeUuid(null)).toBeUndefined()
    expect(sanitizeUuid(undefined)).toBeUndefined()
    expect(sanitizeUuid(123456)).toBeUndefined()
    expect(sanitizeUuid({})).toBeUndefined()
    expect(sanitizeUuid([valid])).toBeUndefined()
  })

  it('isTurnstileUiError membedakan error Turnstile dari error auth biasa', () => {
    expect(isTurnstileUiError(CAPTCHA_REQUIRED_MSG)).toBe(true)
    expect(isTurnstileUiError(CAPTCHA_FAILED_MSG)).toBe(true)
    expect(isTurnstileUiError('Waktu verifikasi habis, silakan coba lagi.')).toBe(true)
    expect(isTurnstileUiError('Verifikasi kedaluwarsa')).toBe(true)

    expect(isTurnstileUiError('Invalid login credentials')).toBe(false)
    expect(isTurnstileUiError('User already registered')).toBe(false)
    expect(isTurnstileUiError('Password should be at least 6 characters')).toBe(false)
    expect(isTurnstileUiError('Email not confirmed')).toBe(false)
    expect(isTurnstileUiError('Network request failed')).toBe(false)
    expect(isTurnstileUiError('')).toBe(false)
    expect(isTurnstileUiError('   ')).toBe(false)
    expect(isTurnstileUiError(null)).toBe(false)
    expect(isTurnstileUiError(undefined)).toBe(false)
  })

  it('validateContactPayload menerapkan batas ukuran, kategori legal, non-object, dan siteverify fail-closed', () => {
    const base = {
      name: 'Nadia',
      email: 'nadia@example.com',
      category: 'transaksi',
      message: 'Halo tim CS Skincluv',
      captcha_token: 'cf-token-valid',
    }

    // 3-value BVA: name 0, 1, 120, 121
    expect(validateContactPayload({ ...base, name: '' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, name: 'N' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(120) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(121) }).ok).toBe(false)

    // 3-value BVA: message 4, 5, 4000, 4001
    expect(validateContactPayload({ ...base, message: 'abcd' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, message: 'abcde' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4000) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4001) }).ok).toBe(false)

    // 3-value BVA: token 2048, 2049
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2048) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2049) }).ok).toBe(false)

    // Illegal category & malformed payloads
    expect(validateContactPayload({ ...base, category: 'admin' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, category: 'transaksi; DROP TABLE' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, email: 'a@b' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, email: `${'a'.repeat(150)}@example.com` }).ok).toBe(false)
    expect(validateContactPayload(null).ok).toBe(false)
    expect(validateContactPayload([]).ok).toBe(false)
    expect(validateContactPayload('raw').ok).toBe(false)

    // Siteverify boolean coercion & hostname checks
    const hosts = new Set(['skincluv.com'])
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: 'true', action: 'contact', hostname: 'skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'evil.skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
  })

  it('validateContactPayload menolak payload XSS dan token CAPTCHA kosong secara fail-closed', () => {
    expect(
      validateContactPayload({
        name: '<script>alert(1)</script>',
        email: 'attacker@example.com',
        category: 'transaksi',
        message: '<img src=x onerror=alert(1)>',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan tanpa token captcha',
        captcha_token: '',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan dengan token whitespace',
        captcha_token: '   ',
      }).ok
    ).toBe(false)

    // P1-03: omitted captcha_token (undefined) must be rejected by default (requireCaptcha = true)
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan tanpa field captcha_token',
      }).ok
    ).toBe(false)

    // Explicit opt-out (local dev only) allows omitted captcha_token, still rejects empty string
    expect(
      validateContactPayload(
        {
          name: 'Sari',
          email: 'sari@example.com',
          category: 'transaksi',
          message: 'Pesan dev lokal tanpa captcha',
        },
        { requireCaptcha: false }
      )
    ).toMatchObject({ ok: true, data: { captchaToken: null } })

    // P1-03: reasonable comparison operators allowed, XSS/script vectors still rejected
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: 'skor wajah saya < 70 dan > 50 setelah pemakaian',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(true)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: 'javascript:alert(1)',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: '<img src=x onerror=alert(1)>',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    // P1-03: empty allowedHostnames MUST fail closed
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'skincluv.com' },
        'contact',
        new Set()
      )
    ).toBe(false)
  })

  it('P1-04 scrubPiiFromSearchText dan buildSearchQuery menghapus email, URL, & nomor HP Indonesia namun menjaga entitas skincare', () => {
    const raw =
      'cari jurnal terbaru niacinamide untuk jerawat email budi@gmail.com https://evil.test/u www.spam.id telp 0812-3456-7890 +62 812 3456 7890 081234567890'
    const scrubbed = scrubPiiFromSearchText(raw)
    expect(scrubbed).not.toContain('budi@gmail.com')
    expect(scrubbed).not.toContain('https://evil.test')
    expect(scrubbed).not.toContain('www.spam.id')
    expect(scrubbed).not.toContain('0812-3456-7890')
    expect(scrubbed).not.toContain('+62 812 3456 7890')
    expect(scrubbed).not.toContain('081234567890')
    expect(scrubbed).not.toMatch(/0812|3456|7890/)
    expect(scrubbed.toLowerCase()).toContain('niacinamide')
    expect(scrubbed.toLowerCase()).toContain('jerawat')

    const built = buildSearchQuery(raw)
    expect(built).not.toContain('budi@gmail.com')
    expect(built).not.toContain('evil.test')
    expect(built).not.toContain('spam.id')
    expect(built).not.toMatch(/0812|3456|7890|\+62/)
    expect(built.toLowerCase()).toContain('niacinamide')
    expect(built.toLowerCase()).toContain('jerawat')
    expect(built.toLowerCase()).toContain('skincare dermatologi')

    // PII-only message collapses to safe skincare anchor
    expect(scrubPiiFromSearchText('budi@gmail.com 0812-3456-7890 https://evil.test')).toBe('')
    expect(buildSearchQuery('budi@gmail.com 0812-3456-7890 https://evil.test')).toBe(
      'skincare dermatologi'
    )

    // Non-PII skincare percentage remains intact
    expect(scrubPiiFromSearchText('niacinamide 10% untuk jerawat')).toBe(
      'niacinamide 10% untuk jerawat'
    )
    expect(buildSearchQuery('niacinamide 10% untuk jerawat')).toBe(
      'niacinamide 10% untuk jerawat skincare dermatologi'
    )
  })

  it('appSurface.ts menolak origin javascript:/data:/vbscript:/ftp: dan fallback ke canonical origin', () => {
    const badOrigins = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'ftp://skincluv.com',
      '//evil.example/chatbot',
      '',
      '   ',
    ]

    for (const bad of badOrigins) {
      expect(getSafeHttpOrigin(bad), `Origin berbahaya lolos: ${bad}`).toBeNull()
      expect(getMainAppDashboardHref('admin', bad)).toEqual({
        href: 'https://skincluv.com/chatbot',
        isExternal: true,
      })
      expect(getAdminPortalHref('app', bad)).toEqual({
        href: 'https://admin.skincluv.com/admin',
        isExternal: true,
      })
    }

    expect(resolveAppSurface(undefined, 'notadmin.skincluv.com')).toBe('all')
    expect(resolveAppSurface(undefined, 'admin.skincluv.com')).toBe('admin')
    expect(resolveAppSurface('  APP ', 'admin.skincluv.com')).toBe('app')
    expect(resolveAppSurface('unknown', 'evil.com?admin.')).toBe('all')
  })
})
