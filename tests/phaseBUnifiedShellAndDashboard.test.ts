// tests/phaseBUnifiedShellAndDashboard.test.ts
// Independent behavioral & contract tests for Skincluv Sintesis Unified Shell & Workspace Brand `/dashboard`:
// 1. Behavioral unit tests for shouldShowMobileBottomNav(pathname, isImmersive, hideFromSlot)
// 2. Unified ConsumerShell routing (active Sintesis routes + clean B2C redirects) & deleted legacy files
// 3. Pure Workspace Brand `/dashboard` contract (Hosted Widget + Sintesis quick links, 0 B2C skin dashboard)
// 4. Privacy UU PDP ConfirmDialog & silent biometric purge inside permanentlyDeleteAccount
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
  const PRIMARY_VISIBLE_PATHS = ['/dashboard', '/paket', '/profile', '/faq']

  const SUBPAGE_HIDDEN_PATHS = [
    '/profile/billing',
    '/profile/billing?tab=tagihan',
    '/checkout',
    '/checkout/ref',
    '/checkout/INV-2026-001',
    '/payment-success',
    '/privacy-center',
  ]

  it('menampilkan bottom nav pada rute utama Sintesis saat isImmersive false/default dan menyembunyikan pada subpage', () => {
    for (const pathname of PRIMARY_VISIBLE_PATHS) {
      expect(shouldShowMobileBottomNav(pathname), `default ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false), `explicit false ${pathname}`).toBe(true)
      expect(shouldShowMobileBottomNav(pathname, false, false), `idle ${pathname}`).toBe(true)
    }
    for (const pathname of SUBPAGE_HIDDEN_PATHS) {
      expect(shouldShowMobileBottomNav(pathname), `default ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false), `explicit false ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false, false), `idle false ${pathname}`).toBe(false)
    }
  })

  it('selalu menyembunyikan bottom nav saat isImmersive = true atau hideFromSlot = true', () => {
    for (const pathname of [...PRIMARY_VISIBLE_PATHS, ...SUBPAGE_HIDDEN_PATHS]) {
      expect(shouldShowMobileBottomNav(pathname, true), `immersive ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, true, false), `immersive+idle ${pathname}`).toBe(false)
      expect(shouldShowMobileBottomNav(pathname, false, true), `hideFromSlot ${pathname}`).toBe(false)
    }
  })

  it('menjaga wiring isImmersive & hideFromSlot di ConsumerBottomNav dan ConsumerShell', () => {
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
  })
})

describe('Phase B — Unified ConsumerShell Routing & B2C Decommission Cleanup', () => {
  it('membungkus seluruh rute aktif Sintesis di dalam <ConsumerShell /> dan mengarahkan rute B2C mati via Navigate', () => {
    const router = stripJsComments(readRepo('src/routes/ConsumerSubRouter.tsx'))
    const shellBlock = extractRouteBlock(
      router,
      'user ? <ConsumerShell /> : <Navigate to="/login" replace />'
    )

    expect(shellBlock.length).toBeGreaterThan(0)
    for (const routePath of [
      'dashboard',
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
      'missions',
      'scan-history',
    ]) {
      expect(shellBlock, `Rute "${routePath}" wajib ada di <ConsumerShell />`).toContain(
        `path="${routePath}"`
      )
    }

    expect(router).not.toMatch(
      /\b(AppLayout|ChatWorkspaceLayout|FaceScanPage|MissionsPage|ChatbotPage|IngredientScanPage|ScanHistoryPage|ProfileSkinPage)\b/
    )
  })

  it('menghapus seluruh berkas B2C & legacy secara fisik tanpa stale refs aktif di src/', () => {
    const deletedLegacyFiles = [
      'src/components/layout/AppLayout.tsx',
      'src/components/layout/AppTopbar.tsx',
      'src/components/layout/ScanQuickPickerSheet.tsx',
      'src/components/chat',
      'src/components/face-scan',
      'src/components/ingredient-scan',
      'src/components/missions',
      'src/components/scans',
      'src/components/dashboard/DashboardSkinHero.tsx',
      'src/components/dashboard/DashboardAnalyticsCard.tsx',
      'src/components/dashboard/DashboardProductCard.tsx',
      'src/components/dashboard/DashboardRoutineStrip.tsx',
      'src/components/ledger/CoinHistoryTab.tsx',
      'src/components/ledger/CoinDetailSheet.tsx',
      'src/components/ui/CoinConfirmModal.tsx',
      'src/components/profile/SkinPassportPreview.tsx',
      'src/components/profile/SkinPreferenceForm.tsx',
      'src/hooks/useDashboardData.ts',
      'src/hooks/useMissionsData.ts',
      'src/hooks/useScanHistory.ts',
      'src/hooks/useCoinHistory.ts',
      'src/hooks/useNotifications.ts',
      'src/hooks/notificationBuilders.ts',
      'src/utils/skinProfileOptions.ts',
      'src/utils/coinLedgerHelpers.ts',
    ]

    for (const rel of deletedLegacyFiles) {
      expect(fs.existsSync(path.join(ROOT_DIR, rel)), `${rel} wajib sudah terhapus`).toBe(false)
    }

    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/cluv'))).toBe(false)

    // Widget cards were safely relocated to src/components/widget/ & src/constants/skinTypes.ts
    for (const keptRel of [
      'src/components/widget/artifactTypes.ts',
      'src/components/widget/InChatConflictMatrixCard.tsx',
      'src/components/widget/InChatProductComparisonCard.tsx',
      'src/components/widget/InChatRoutineCard.tsx',
      'src/constants/skinTypes.ts',
    ]) {
      expect(fs.existsSync(path.join(ROOT_DIR, keptRel)), `${keptRel} wajib tersedia`).toBe(true)
    }
  })

  it('menjaga split context anti-loop dan tanpa transisi visibility pada sidebar', () => {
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

describe('Phase B — Beranda 3-Lapis /dashboard, /dashboard/toko & UU PDP Privacy Guard', () => {
  it('DashboardPage menjadi Beranda 3-lapis & BrandWidgetManagerPanel pindah ke /dashboard/toko tanpa B2C', () => {
    const dashboardFiles = [
      'src/pages/app/DashboardPage.tsx',
      'src/pages/app/BrandStorePage.tsx',
      ...walkFiles('src/components/dashboard', ['.ts', '.tsx']),
    ]
    expect(dashboardFiles.length).toBeGreaterThanOrEqual(7)

    const dashboardPage = stripJsComments(readRepo('src/pages/app/DashboardPage.tsx'))
    expect(dashboardPage).toContain('DashboardContextualCard')
    expect(dashboardPage).toContain('/dashboard/toko')
    expect(dashboardPage).not.toContain('useDashboardData')
    expect(dashboardPage).not.toContain('Ringkasan Kulit')
    expect(dashboardPage).not.toContain('/ingredient-scan')
    expect(dashboardPage).not.toContain('coinBalance')

    const brandStorePage = stripJsComments(readRepo('src/pages/app/BrandStorePage.tsx'))
    expect(brandStorePage).toContain('<BrandWidgetManagerPanel />')

    for (const rel of dashboardFiles) {
      const code = stripJsComments(readRepo(rel))
      expect(code, `${rel} memuat banner APK`).not.toMatch(
        /Unduh APK|\bCapacitor\b|readDismissedAppBanner|writeDismissedAppBanner/i
      )
      expect(code, `${rel} memuat bubble cuaca palsu`).not.toMatch(
        /getEnvironmentalWeather|\bcuaca\b|UV Index/i
      )
      expect(code, `${rel} melanggar Invarian 13 "Formula Aman"`).not.toMatch(/Formula Aman/i)
    }
  })

  it('PrivacyConfirmSheets menjaga anti-bypass hapus akun permanen & privacyActions tetap membersihkan face-images diam-diam', () => {
    const privacySheets = stripJsComments(readRepo('src/components/privacy/PrivacyConfirmSheets.tsx'))
    const dialogTags = extractOpeningTags(privacySheets, 'ConfirmDialog')
    expect(dialogTags).toHaveLength(1)
    expect(privacySheets).toContain('variant="danger"')
    expect(privacySheets).toContain('const cleanInput = confirmationInput.trim().toLowerCase()')
    expect(privacySheets).toContain('cleanInput.length > 0 && cleanInput === target.expected')
    expect(dialogTags[0]).toContain('Hapus Akun Permanen')
    expect(dialogTags[0]).toContain('disabled={!isConfirmationValid}')

    const privacyCards = stripJsComments(readRepo('src/components/privacy/PrivacyActionCards.tsx'))
    expect(privacyCards).not.toContain('Hapus Data Scan Wajah Saja')
    expect(privacyCards).not.toContain('Hapus Scan Wajah')

    const privacyActions = stripJsComments(readRepo('src/lib/privacyActions.ts'))
    expect(privacyActions).toContain("from('face-images')")
    expect(privacyActions).toContain('await cleanupUserFaceStorage(userId)')
    expect(privacyActions).toContain("supabase.rpc('delete_user_account'")
  })
})

describe('Phase B — Anti-Regression (Size, Type, Tokens, Motion, CSS & Invarian 19)', () => {
  const SINTESIS_SHELL_FILES = [
    'src/components/layout/ConsumerShell.tsx',
    'src/components/layout/ConsumerSidebar.tsx',
    'src/components/layout/consumerSidebarItems.tsx',
    'src/components/layout/ConsumerTopbar.tsx',
    'src/components/layout/ConsumerBottomNav.tsx',
    'src/components/layout/OfflineStatusBanner.tsx',
    'src/components/layout/consumerShellContext.tsx',
    'src/components/layout/useConsumerShellState.ts',
    'src/pages/app/DashboardPage.tsx',
    'src/components/profile/ProfileIdentityCard.tsx',
    'src/components/profile/ProfileNavigationHub.tsx',
    'src/components/profile/BillingInfoGuides.tsx',
  ]

  it('menjaga seluruh berkas shell & profil Sintesis <= 300L, 0 any, 0 #hex/rgba(), 0 inline style statis & patuh Invarian 19', () => {
    for (const rel of SINTESIS_SHELL_FILES) {
      const raw = readRepo(rel)
      const code = stripJsComments(raw)
      expect(countLines(raw), `${rel} melebihi 300 baris`).toBeLessThanOrEqual(300)
      expect(code, `${rel} mengandung anotasi any`).not.toMatch(EXPLICIT_ANY_PATTERN)
      expect(code, `${rel} mengandung identifier any`).not.toMatch(/\bany\b/)
      expect(code, `${rel} mengandung #hex atau rgba()`).not.toMatch(HARDCODED_COLOR_PATTERN)
      expect(code, `${rel} mengandung dangerouslySetInnerHTML`).not.toContain('dangerouslySetInnerHTML')
      expect(code, `${rel} mengandung inline style statis`).not.toMatch(INLINE_STYLE_PATTERN)
      expect(code, `${rel} melanggar Invarian 19`).not.toMatch(INVARIANT_19_FORBIDDEN)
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
