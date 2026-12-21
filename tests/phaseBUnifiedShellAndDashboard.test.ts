// tests/phaseBUnifiedShellAndDashboard.test.ts
// Independent behavioral & contract tests for Phase B (ADR 003):
// 1. Behavioral unit tests for shouldShowMobileBottomNav(pathname, isImmersive)
// 2. Unified ConsumerShell routing (all 17 authenticated routes) & 14 deleted legacy files
// 3. Slim /dashboard contract, useDashboardData 1:1 canonical fields, Invariants 9, 13, 14 & 19
// 4. Consumer P1/P2 fixes & Phase A primitive migrations
// 5. Anti-regression CSS, Motion, <= 300L, zero any, and pure token guards

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { shouldShowMobileBottomNav } from '@/components/layout/appLayoutNav'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')
const countLines = (text: string) =>
  text.length === 0 ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length

const INVARIANT_19_FORBIDDEN =
  /\b(diagnosis|terapi|resep|mengobati|menyembuhkan|klinis|medis|dermatologis)\b/i
const HARDCODED_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b|rgba?\(/
const INLINE_STYLE_PATTERN = /\bstyle=\{\{/
const EXPLICIT_ANY_PATTERN = /(:\s*any\b|\bas\s+any\b|<any>|\bany\s*\[\]|\bany\s*\||\|\s*any\b)/
const DIV_ROLE_BUTTON_PATTERN = /<div\b[^>]*\brole\s*=\s*(?:"button"|'button'|\{['"]button['"]\})/s
const DIV_ONCLICK_PATTERN = /<div\b[^>]*\bonClick=/s
const RAW_MOTION_IMPORT_PATTERN =
  /\bimport\s*(?:type\s+)?\{[^}]*\bmotion\b[^}]*\}\s*from\s*['"](?:motion\/react|framer-motion)['"]/
const LAYOUT_ID_PATTERN = /\blayoutId\s*=/
const TRANSITION_ALL_PATTERN = /transition\s*:[^;]*\ball\b[^;]*/i

function stripJsComments(source: string): string {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/gm,
    (match) => (match.startsWith('//') || match.startsWith('/*') ? '' : match)
  )
}

function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

function walkFiles(relDir: string, exts: string[], out: string[] = []): string[] {
  const absDir = path.join(ROOT_DIR, relDir)
  if (!fs.existsSync(absDir)) return out
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir, entry.name)
    if (entry.isDirectory()) walkFiles(relPath, exts, out)
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(relPath)
  }
  return out
}

function extractRouteBlock(source: string, elementExpr: string): string {
  const marker = `element={${elementExpr}}>`
  const start = source.indexOf(marker)
  if (start === -1) return ''
  const end = source.indexOf('</Route>', start)
  return end === -1 ? '' : source.slice(start, end)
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

describe('Phase B — shouldShowMobileBottomNav behavioral truth table', () => {
  const PRIMARY_VISIBLE_PATHS = [
    '/dashboard',
    '/face-scan',
    '/ingredient-scan',
    '/scan-history',
    '/missions',
    '/paket',
    '/profile',
    '/faq',
  ]

  const IDLE_CHAT_PATHS = [
    '/chatbot',
    '/chatbot/abc-123',
    '/chatbot/11111111-2222-4333-8444-555555555555',
  ]

  const SUBPAGE_HIDDEN_PATHS = [
    '/profile/skin',
    '/profile/billing',
    '/profile/billing?tab=tagihan',
    '/profile/billing?tab=credits',
    '/checkout',
    '/checkout/ref',
    '/checkout/INV-2026-001',
    '/payment-success',
    '/privacy-center',
  ]

  it('menampilkan bottom nav pada 8 rute jelajah & alat utama saat isImmersive false/default', () => {
    for (const pathname of PRIMARY_VISIBLE_PATHS) {
      expect(shouldShowMobileBottomNav(pathname), `default ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false), `explicit false ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false, false), `idle ${pathname}`).toBe(true)
    }
  })

  it('ADR 004 Pola 1: menampilkan bottom nav di /chatbot saat idle, menyembunyikannya saat hideFromSlot=true, dan selalu menyembunyikan di subpage', () => {
    for (const pathname of IDLE_CHAT_PATHS) {
      expect(shouldShowMobileBottomNav(pathname), `default idle ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false, false), `explicit idle ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false, true), `active chat ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, true, false), `immersive ${pathname}`).toBe(false)
    }
    for (const pathname of SUBPAGE_HIDDEN_PATHS) {
      expect(shouldShowMobileBottomNav(pathname), `default ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false), `explicit false ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false, false), `idle false ${pathname}`).toBe(false)
    }
  })

  it('selalu menyembunyikan bottom nav saat isImmersive = true (termasuk /face-scan & /ingredient-scan)', () => {
    for (const pathname of [...PRIMARY_VISIBLE_PATHS, ...IDLE_CHAT_PATHS, ...SUBPAGE_HIDDEN_PATHS]) {
      expect(shouldShowMobileBottomNav(pathname, true), `immersive ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, true, false), `immersive+idle ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false, true), `hideFromSlot ${pathname}`).toBe(false)
    }
  })

  it('menangani boundary prefix rute tanpa false-match (/chatbot/ vs /chatbot-info, /profile vs /profile/skin)', () => {
    expect(shouldShowMobileBottomNav('/chatbot/')).toBe(true)
    expect(shouldShowMobileBottomNav('/chatbot/', false, true)).toBe(false)
    expect(shouldShowMobileBottomNav('/chatbot-info')).toBe(true)
    expect(shouldShowMobileBottomNav('/chatbot-info', false, true)).toBe(false)
    expect(shouldShowMobileBottomNav('/profile')).toBe(true)
    expect(shouldShowMobileBottomNav('/profile/skin')).toBe(false)
    expect(shouldShowMobileBottomNav('/profile/billing')).toBe(false)
  })

  it('menjaga wiring isImmersive & hideFromSlot di ConsumerBottomNav, ConsumerShell, ChatbotPage, FaceScanPage & IngredientScanPage', () => {
    const bottomNav = stripJsComments(readRepo('src/components/layout/ConsumerBottomNav.tsx'))
    expect(bottomNav).toContain('if (!shouldShowMobileBottomNav(pathname, isImmersive, hideFromSlot))')
    expect(bottomNav).toContain('return null')

    const shell = stripJsComments(readRepo('src/components/layout/ConsumerShell.tsx'))
    expect(shell).toMatch(
      /shouldShowMobileBottomNav\(\s*pathname,\s*slotState\.isImmersive,\s*slotState\.hideMobileBottomNav\s*\)/
    )
    expect(shell).toMatch(
      /<ConsumerBottomNav\s+pathname=\{pathname\}\s+isImmersive=\{slotState\.isImmersive\}\s+hideFromSlot=\{slotState\.hideMobileBottomNav\}/
    )

    const chatbot = stripJsComments(readRepo('src/pages/app/ChatbotPage.tsx'))
    expect(chatbot).toContain(
      'const shouldHideBottomNav = chat.messages.length > 0 || isSending || isComposerFocused'
    )
    expect(chatbot).toMatch(
      /useConsumerShellSlot\(\{[^}]*isImmersive:\s*false,[^}]*hideMobileBottomNav:\s*shouldHideBottomNav/
    )
    expect(stripJsComments(readRepo('src/pages/app/FaceScanPage.tsx'))).toContain(
      "useConsumerShellSlot({ isImmersive: flow.stage === 'scanning' })"
    )
    expect(stripJsComments(readRepo('src/pages/app/IngredientScanPage.tsx'))).toContain(
      "useConsumerShellSlot({ isImmersive: flow.stage === 'scanning' })"
    )
  })
})

describe('Phase B — Unified ConsumerShell Routing & 14 Legacy Files Cleanup', () => {
  it('membungkus seluruh 17 rute konsumen terautentikasi (+ param alias) di dalam <ConsumerShell />', () => {
    const router = stripJsComments(readRepo('src/routes/ConsumerSubRouter.tsx'))
    const shellBlock = extractRouteBlock(
      router,
      'user ? <ConsumerShell /> : <Navigate to="/login" replace />'
    )

    expect(shellBlock.length).toBeGreaterThan(0)
    const requiredRoutes = [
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
    ]

    for (const routePath of requiredRoutes) {
      expect(shellBlock, `Rute "${routePath}" wajib ada di <ConsumerShell />`).toContain(
        `path="${routePath}"`
      )
    }

    // Ensure no legacy layout remains and both /chatbot routes live inside <ConsumerShell />
    expect(router).not.toMatch(/\b(AppLayout|ChatWorkspaceLayout)\b/)
    expect(router.match(/<ChatbotPage\s*\/>/g)).toHaveLength(2)
    expect(shellBlock.match(/<ChatbotPage\s*\/>/g)).toHaveLength(2)
  })

  it('menghapus 14 file legacy secara fisik tanpa stale refs aktif di src/', () => {
    const deletedLegacyFiles = [
      'src/components/layout/AppLayout.tsx',
      'src/components/layout/AppTopbar.tsx',
      'src/components/chat/ChatWorkspaceLayout.tsx',
      'src/components/chat/ChatWorkspaceSidebar.tsx',
      'src/components/chat/ChatWorkspaceTopbar.tsx',
      'src/components/dashboard/DashboardDesktopHero.tsx',
      'src/components/dashboard/DashboardMobileHero.tsx',
      'src/components/dashboard/DailyMissionsCard.tsx',
      'src/components/dashboard/CircadianCoachCard.tsx',
      'src/components/dashboard/ServiceMenuSheet.tsx',
      'src/components/dashboard/SkinTrendCard.tsx',
      'src/components/dashboard/SkinComparisonCard.tsx',
      'src/components/dashboard/DashboardBanners.tsx',
      'src/styles/cluv/app/chat-shell.css',
    ]

    for (const rel of deletedLegacyFiles) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel)), `${rel} wajib sudah terhapus`).toBe(false)
    }

    // Tahap 2 (ADR 004): seluruh legacy CSS termasuk shell.css sudah dihapus
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/cluv/app/shell.css'))).toBe(false)

    const staleRefPattern =
      /\b(AppLayout|AppTopbar|ChatWorkspaceLayout|ChatWorkspaceSidebar|ChatWorkspaceTopbar|DashboardDesktopHero|DashboardMobileHero|DailyMissionsCard|CircadianCoachCard|ServiceMenuSheet|SkinTrendCard|SkinComparisonCard|DashboardBanners)\b|chat-shell\.css/
    const allSrc = walkFiles('src', ['.ts', '.tsx', '.css'])
    const activeHits = allSrc.filter((rel) => {
      const raw = readRepo(rel)
      const cleaned = rel.endsWith('.css') ? stripCssComments(raw) : stripJsComments(raw)
      return staleRefPattern.test(cleaned)
    })
    expect(activeHits).toEqual([])
  })

  it('menjaga single <h1> responsif di /chatbot (aktif di Topbar, idle di ChatWelcomeHero), split context anti-loop, dan tanpa transisi visibility pada sidebar', () => {
    const topbar = stripJsComments(readRepo('src/components/layout/ConsumerTopbar.tsx'))
    expect(topbar).toMatch(/isChatRoute && !isChatIdle\s*\?\s*\(\s*<h1\b/)
    expect(topbar).toMatch(/showGreetingIdentity\s*&&\s*'hidden lg:block'/)
    expect(topbar).toMatch(/:\s*\(\s*<span\b/)
    expect(topbar.match(/<h1\b/g) ?? []).toHaveLength(1)

    const shellCtx = stripJsComments(readRepo('src/components/layout/consumerShellContext.tsx'))
    expect(shellCtx).toContain('ConsumerShellContext')
    expect(shellCtx).toContain('ConsumerTopbarSlotContext')

    const shell = stripJsComments(readRepo('src/components/layout/ConsumerShell.tsx'))
    expect(shell).toContain('prev.title === next.title')
    expect(shell).toContain('prev.isImmersive === next.isImmersive')
    expect(shell).toContain('prev.hideMobileBottomNav === next.hideMobileBottomNav')
    expect(shell).toContain('prev.rightActions === next.rightActions')
    expect(shell).toContain('prev.banner === next.banner')

    const sidebar = stripJsComments(readRepo('src/components/layout/ConsumerSidebar.tsx'))
    expect(sidebar).not.toMatch(/transition-\[[^\]]*visibility|\btransition-all\b/i)
    const indexCss = stripCssComments(readRepo('src/index.css'))
    expect(indexCss).toContain('prefers-reduced-motion: reduce')
  })
})

describe('Phase B — Slim /dashboard Contract & Canonical RPC Field Parity', () => {
  it('bebas banner APK, bubble cuaca palsu, ServiceMenuSheet, dan klaim terlarang "Formula Aman"', () => {
    const dashboardFiles = [
      'src/pages/app/DashboardPage.tsx',
      ...walkFiles('src/components/dashboard', ['.ts', '.tsx']),
    ]
    expect(dashboardFiles.length).toBeGreaterThanOrEqual(5)

    for (const rel of dashboardFiles) {
      const code = stripJsComments(readRepo(rel))
      expect(code, `${rel} memuat banner APK`).not.toMatch(
        /Unduh APK|\bCapacitor\b|readDismissedAppBanner|writeDismissedAppBanner/i
      )
      expect(code, `${rel} memuat bubble cuaca palsu`).not.toMatch(
        /getEnvironmentalWeather|\bcuaca\b|UV Index/i
      )
      expect(code, `${rel} memuat ServiceMenuSheet`).not.toContain('ServiceMenuSheet')
      expect(code, `${rel} melanggar Invarian 13 "Formula Aman"`).not.toMatch(/Formula Aman/i)
    }

    // Legacy helper remains @deprecated strictly for dashboardMcid.test.ts compatibility
    const helpers = readRepo('src/utils/dashboardHelpers.ts')
    expect(helpers).toContain('@deprecated')
    expect(helpers).toContain('export function getEnvironmentalWeather')
  })

  it('menjaga kontrak 1:1 useDashboardData.ts (AGENTS.md §5.2)', () => {
    const hook = stripJsComments(readRepo('src/hooks/useDashboardData.ts'))
    expect(hook).toContain("supabase.rpc('get_user_dashboard_summary')")

    for (const canonicalField of [
      'skin_assessment: DashboardSkinAssessment',
      'product_summary: DashboardProductSummary',
      'scan_counts: DashboardScanCounts',
      'missions: DashboardMissions',
      'recent_scans: DashboardRecentScan[]',
      'face_trend: DashboardFaceTrendPoint[]',
      'face_total: number',
      'total_products_scanned: number',
      'completed: number',
      "type: 'face' | 'ingredient'",
      'score: number',
    ]) {
      expect(hook, `Field kanonikal hilang: ${canonicalField}`).toContain(canonicalField)
    }
    expect(hook).not.toContain('scan_type:')
  })

  it('DashboardAnalyticsCard memakai <Tabs>, Invarian 9 (>=3 non-repeat), dan Invarian 14 (MCID + disclaimer)', () => {
    const dashboardPage = stripJsComments(readRepo('src/pages/app/DashboardPage.tsx'))
    // Non-mutating copy before reverse for chronological chart
    expect(dashboardPage).toContain('[...(data?.face_trend ?? [])].reverse()')

    const analytics = stripJsComments(readRepo('src/components/dashboard/DashboardAnalyticsCard.tsx'))
    expect(analytics).toContain("import * as TabsPrimitive from '@radix-ui/react-tabs'")
    expect(analytics).toContain('<TabsPrimitive.Root')
    expect(analytics).toContain('<TabsPrimitive.List')
    expect(analytics).toContain('grid w-full grid-cols-2')
    expect(analytics).toContain('Grafik Tren')
    expect(analytics).toContain('Komparasi MCID')
    expect(analytics).toMatch(/uniquePointCount\s*>=\s*3/)
    expect(analytics).toMatch(/non-duplikat/i)
    expect(analytics).toContain('evaluateComparisonSummary(baselineScan, latestScan, skinAssessment)')
    expect(analytics).toMatch(/faceTrend\.length\s*>=\s*2/)
    expect(analytics).toMatch(/bukan pengganti konsultasi dokter/i)

    const productCard = stripJsComments(readRepo('src/components/dashboard/DashboardProductCard.tsx'))
    expect(productCard).toContain('Formula Sesuai')
    expect(productCard).toContain('total_products_scanned')

    const routineStrip = stripJsComments(readRepo('src/components/dashboard/DashboardRoutineStrip.tsx'))
    expect(routineStrip).toContain('missions.slice(0, 3)')
    expect(routineStrip).toContain('resolveMissionRoute(mission)')
  })
})

describe('Phase B — Consumer P1/P2 Bug Fixes & Primitive Migrations', () => {
  it('ChatbotPage menjaga scrollIntoView hanya saat pesan/stream aktif', () => {
    const chatbot = stripJsComments(readRepo('src/pages/app/ChatbotPage.tsx'))
    const callIdx = chatbot.indexOf('messagesEndRef.current?.scrollIntoView')
    expect(callIdx).toBeGreaterThan(-1)

    // Ensure scrollIntoView is wrapped inside the exact empty-state guard
    const effectMatch = chatbot.match(/useEffect\(\(\)\s*=>\s*\{([^}]*scrollIntoView[^}]*\}[^}]*)\}/s)
    expect(effectMatch, 'useEffect scrollIntoView harus ditemukan').not.toBeNull()
    const body = effectMatch?.[1] ?? ''
    expect(body).toContain('if (chat.messages.length > 0 || isSending || Boolean(stream.streamingText))')
    expect(body.indexOf('if (')).toBeLessThan(body.indexOf('scrollIntoView'))
    // Only one scrollIntoView call in ChatbotPage
    expect(chatbot.match(/scrollIntoView/g)).toHaveLength(1)
  })

  it('FaceUploadStage & IngredientUploadStage memperbaiki klaim UU PDP dan ejaan "Analisis Sekarang"', () => {
    const faceUpload = stripJsComments(readRepo('src/components/face-scan/FaceUploadStage.tsx'))
    const ingUpload = stripJsComments(readRepo('src/components/ingredient-scan/IngredientUploadStage.tsx'))

    expect(faceUpload.toLowerCase()).not.toContain('tanpa menyimpan foto mentah di server')
    expect(faceUpload).toMatch(/disimpan terenkripsi dan dapat dihapus kapan saja di Pusat Privasi/i)

    expect(faceUpload).not.toMatch(/Analisa Sekarang/i)
    expect(ingUpload).not.toMatch(/Analisa Sekarang/i)
    expect(faceUpload).toContain('Analisis Sekarang')
    expect(ingUpload).toContain('Analisis Sekarang')
  })

  it('NotificationsPage terhapus & CoinConfirmModal bebas <div role="button"> serta memakai native <button type="button">', () => {
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/pages/app/NotificationsPage.tsx'))).toBe(false)
    const router = stripJsComments(readRepo('src/routes/ConsumerSubRouter.tsx'))
    expect(router).toMatch(/<Route\s+path="notifications"\s+element=\{<Navigate\s+to="\/profile"\s+replace\s*\/>\}\s*\/>/)

    for (const rel of ['src/components/ui/CoinConfirmModal.tsx']) {
      const code = stripJsComments(readRepo(rel))
      expect(code, `${rel} masih memakai <div role="button">`).not.toMatch(DIV_ROLE_BUTTON_PATTERN)
      expect(code, `${rel} masih memakai <div onClick>`).not.toMatch(DIV_ONCLICK_PATTERN)

      const buttonTags = extractOpeningTags(code, 'button')
      expect(buttonTags.length, `${rel} harus memiliki native <button>`).toBeGreaterThanOrEqual(1)
      for (const tag of buttonTags) {
        expect(tag, `${rel} memiliki <button> tanpa type: ${tag}`).toMatch(/\btype="(button|submit)"/)
      }
    }
  })

  it('ChatMemoryModal, CoinConfirmModal, PrivacyConfirmSheets, ScanHistoryFilterBar & ChatConfirmSheet mengadopsi primitif Fase A', () => {
    const memoryModal = stripJsComments(readRepo('src/components/chat/ChatMemoryModal.tsx'))
    expect(memoryModal).toContain('<Modal')
    expect(memoryModal).toContain('size="lg"')

    const coinModal = stripJsComments(readRepo('src/components/ui/CoinConfirmModal.tsx'))
    expect(coinModal).toContain('<Modal')
    expect(coinModal).toContain('size="sm"')

    const privacySheets = stripJsComments(readRepo('src/components/privacy/PrivacyConfirmSheets.tsx'))
    const dialogTags = extractOpeningTags(privacySheets, 'ConfirmDialog')
    expect(dialogTags).toHaveLength(3)
    expect(privacySheets).toContain('variant="danger"')
    expect(privacySheets).toContain('variant="warning"')
    expect(privacySheets).toContain('const cleanInput = confirmationInput.trim().toLowerCase()')
    // Anti-bypass: empty input must NEVER evaluate as valid even if target were empty
    expect(privacySheets).toContain('cleanInput.length > 0 && cleanInput === target.expected')
    const deleteAccountTag = dialogTags.find((t) => t.includes('Pemusnahan Akun Permanen'))
    expect(deleteAccountTag).toBeDefined()
    expect(deleteAccountTag).toContain('disabled={!isConfirmationValid}')

    const filterBar = stripJsComments(readRepo('src/components/scans/ScanHistoryFilterBar.tsx'))
    expect(filterBar).toContain('<Tabs')
    expect(filterBar).toContain('variant="segmented"')
    expect(filterBar).toContain('fullWidth')

    const confirmSheet = stripJsComments(readRepo('src/components/chat/ChatConfirmSheet.tsx'))
    expect(confirmSheet).toContain('<BottomSheet')
    expect(confirmSheet).toContain('expandable={false}')
    expect(confirmSheet).toContain('footer={')
  })
})

describe('Phase B — Anti-Regression (Size, Type, Tokens, Motion, CSS & Invarian 19)', () => {
  const PHASE_B_NEW_TSX_TS = [
    'src/components/layout/ConsumerShell.tsx',
    'src/components/layout/ConsumerSidebar.tsx',
    'src/components/layout/consumerSidebarItems.tsx',
    'src/components/layout/ConsumerTopbar.tsx',
    'src/components/layout/ConsumerBottomNav.tsx',
    'src/components/layout/OfflineStatusBanner.tsx',
    'src/components/layout/consumerShellContext.tsx',
    'src/components/layout/useConsumerShellState.ts',
    'src/components/dashboard/DashboardSkinHero.tsx',
    'src/components/dashboard/DashboardAnalyticsCard.tsx',
    'src/components/dashboard/DashboardProductCard.tsx',
    'src/components/dashboard/DashboardRoutineStrip.tsx',
    'src/components/chat/ChatShellSlotElements.tsx',
  ]

  const PHASE_B_INV19_SCOPE = [
    ...PHASE_B_NEW_TSX_TS,
    'src/components/layout/appLayoutNav.ts',
    'src/pages/app/DashboardPage.tsx',
    'src/components/face-scan/FaceUploadStage.tsx',
    'src/components/ingredient-scan/IngredientUploadStage.tsx',
  ]

  it('menjaga seluruh berkas baru Fase B <= 300L, 0 any, 0 #hex/rgba(), 0 inline style statis & patuh Invarian 19', () => {
    for (const rel of PHASE_B_NEW_TSX_TS) {
      const raw = readRepo(rel)
      const code = stripJsComments(raw)
      expect(countLines(raw), `${rel} melebihi 300 baris`).toBeLessThanOrEqual(300)
      expect(code, `${rel} mengandung anotasi any`).not.toMatch(EXPLICIT_ANY_PATTERN)
      expect(code, `${rel} mengandung identifier any`).not.toMatch(/\bany\b/)
      expect(code, `${rel} mengandung #hex atau rgba()`).not.toMatch(HARDCODED_COLOR_PATTERN)
      expect(code, `${rel} mengandung dangerouslySetInnerHTML`).not.toContain('dangerouslySetInnerHTML')

      if (rel === 'src/components/dashboard/DashboardAnalyticsCard.tsx') {
        const inlineMatches = code.match(/style=\{\{(?:(?!\}\})[\s\S])*\}\}/g) ?? []
        expect(inlineMatches).toEqual([
          'style={{ height: `${h}%` }}',
          'style={{ height: `${scoreVal}%` }}',
        ])
      } else {
        expect(code, `${rel} mengandung inline style statis`).not.toMatch(INLINE_STYLE_PATTERN)
      }
    }

    for (const rel of PHASE_B_INV19_SCOPE) {
      const code = stripJsComments(readRepo(rel))
      expect(code, `${rel} melanggar Invarian 19`).not.toMatch(INVARIANT_19_FORBIDDEN)
    }
  })

  it('menjaga consumer-shell.css & dashboard.css terhapus, TSX 0 #hex/rgba(), dan prefers-reduced-motion aktif di index.css', () => {
    for (const cssPath of [
      'src/styles/cluv/app/consumer-shell.css',
      'src/styles/cluv/app/dashboard.css',
    ]) {
      expect(fs.existsSync(path.join(ROOT_DIR, cssPath))).toBe(false)
    }

    const indexCss = stripCssComments(readRepo('src/index.css'))
    expect(indexCss).toContain('prefers-reduced-motion: reduce')

    for (const rel of PHASE_B_NEW_TSX_TS) {
      const code = stripJsComments(readRepo(rel))
      expect(code, `${rel} mengandung warna literal #hex/rgba()`).not.toMatch(
        HARDCODED_COLOR_PATTERN
      )
    }
  })

  it('menjaga 0 legacy CSS, 0 transition: all di index.css, dan 0 transition-all di seluruh src/', () => {
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/cluv'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/scan-modals.css'))).toBe(false)

    const indexCss = stripCssComments(readRepo('src/index.css'))
    expect(TRANSITION_ALL_PATTERN.test(indexCss)).toBe(false)

    const offending: string[] = []
    for (const rel of walkFiles('src', ['.ts', '.tsx'])) {
      const code = stripJsComments(readRepo(rel))
      if (/\btransition-all\b/.test(code) || TRANSITION_ALL_PATTERN.test(code)) offending.push(rel)
    }
    expect(offending).toEqual([])
  })

  it('menjaga 0 raw import { motion } dan 0 layoutId di seluruh src/', () => {
    const srcFiles = walkFiles('src', ['.ts', '.tsx'])
    const rawMotionHits: string[] = []
    const layoutIdHits: string[] = []

    for (const rel of srcFiles) {
      const code = stripJsComments(readRepo(rel))
      if (RAW_MOTION_IMPORT_PATTERN.test(code)) rawMotionHits.push(rel)
      if (LAYOUT_ID_PATTERN.test(code)) layoutIdHits.push(rel)
    }

    expect(rawMotionHits).toEqual([])
    expect(layoutIdHits).toEqual([])
  })
})
