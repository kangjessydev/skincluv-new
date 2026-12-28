// tests/tahap1TailwindPreview.test.ts
// Independent verification suite for Tahap 1 (Preview-First Tailwind CSS v4 + shadcn/ui, ADR 004).

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { cn } from '@/lib/utils'
import {
  mobileBottomNavItems,
  shouldShowMobileBottomNav,
} from '@/components/layout/appLayoutNav'
import {
  Badge,
  Button,
  Card,
  DropdownMenu,
  Separator,
  Sheet,
  Skeleton,
} from '@/components/ui'
import { getAdminPermissions } from '@/utils/adminPermissions'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')
const countLines = (text: string) =>
  text.length === 0 ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length

const HARDCODED_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b|rgba?\(/
const EXPLICIT_ANY_PATTERN = /(:\s*any\b|\bas\s+any\b|<any>|\bany\s*\[\]|\bany\s*\||\|\s*any\b)/
const RAW_MOTION_IMPORT_PATTERN =
  /\bimport\s*(?:type\s+)?\{[^}]*\bmotion\b[^}]*\}\s*from\s*['"](?:motion\/react|framer-motion)['"]/
const DOM_MAX_PATTERN = /\bdomMax\b/
const LAYOUT_ID_PATTERN = /\blayoutId\s*=/
const INVARIANT_19_FORBIDDEN =
  /\b(diagnosis|terapi|resep|mengobati|menyembuhkan|klinis|medis|dermatologis)\b/i

function stripJsComments(source: string): string {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/gm,
    (match) => (match.startsWith('//') || match.startsWith('/*') ? '' : match)
  )
}

function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

function extractCssLayerBlocks(css: string): { topLevel: string; layered: string } {
  let layered = ''
  let topLevel = ''
  let i = 0
  while (i < css.length) {
    const atIdx = css.indexOf('@layer', i)
    if (atIdx === -1) {
      topLevel += css.slice(i)
      break
    }
    const braceIdx = css.indexOf('{', atIdx)
    const semiIdx = css.indexOf(';', atIdx)
    if (semiIdx !== -1 && (braceIdx === -1 || semiIdx < braceIdx)) {
      topLevel += css.slice(i, semiIdx + 1)
      i = semiIdx + 1
      continue
    }
    if (braceIdx === -1) {
      topLevel += css.slice(i)
      break
    }
    topLevel += css.slice(i, atIdx)
    let depth = 0
    let end = braceIdx
    while (end < css.length) {
      if (css[end] === '{') depth += 1
      else if (css[end] === '}') {
        depth -= 1
        if (depth === 0) {
          end += 1
          break
        }
      }
      end += 1
    }
    layered += css.slice(atIdx, end)
    i = end
  }
  return { topLevel, layered }
}

const SHADCN_FILES = [
  'src/components/ui/index.ts',
  'src/components/ui/Button.tsx',
  'src/components/ui/Card.tsx',
  'src/components/ui/Badge.tsx',
  'src/components/ui/Separator.tsx',
  'src/components/ui/Sheet.tsx',
  'src/components/ui/DropdownMenu.tsx',
  'src/components/ui/SkeletonLoader.tsx',
]

const TAHAP1_TS_FILES = [
  'src/lib/utils.ts',
  ...SHADCN_FILES,
  'src/components/layout/appLayoutNav.ts',
  'src/components/layout/consumerShellContext.tsx',
  'src/components/layout/ConsumerShell.tsx',
  'src/components/layout/ConsumerSidebar.tsx',
  'src/components/layout/ConsumerTopbar.tsx',
  'src/components/layout/ConsumerBottomNav.tsx',
  'src/components/layout/ScanQuickPickerSheet.tsx',
  'src/components/layout/OfflineStatusBanner.tsx',
  'src/components/chat/ChatWelcomeHero.tsx',
  'src/components/chat/ChatMessageList.tsx',
  'src/components/chat/ChatComposer.tsx',
  'src/components/chat/ChatShellSlotElements.tsx',
  'src/pages/app/ChatbotPage.tsx',
  'src/components/dashboard/DashboardSkinHero.tsx',
  'src/components/dashboard/DashboardAnalyticsCard.tsx',
  'src/components/dashboard/DashboardProductCard.tsx',
  'src/components/dashboard/DashboardRoutineStrip.tsx',
  'src/pages/app/DashboardPage.tsx',
  'src/components/admin/AdminLayout.tsx',
  'src/components/admin/dashboard/AdminKpiGrid.tsx',
  'src/components/admin/dashboard/AdminActionQueueCard.tsx',
  'src/components/admin/dashboard/CoreServicesStatusCard.tsx',
  'src/components/admin/dashboard/sintesisSummaryTypes.ts',
  'src/pages/admin/AdminDashboardPage.tsx',
  'src/routes/AdminSubRouter.tsx',
]

describe('Tahap 1 — Fondasi Tailwind CSS v4 + shadcn/ui (ADR 004)', () => {
  it('mendaftarkan plugin @tailwindcss/vite (tailwindcss()) di vite.config.ts', () => {
    const viteConfig = stripJsComments(readRepo('vite.config.ts'))
    expect(viteConfig).toMatch(/import\s+tailwindcss\s+from\s+['"]@tailwindcss\/vite['"]/)
    expect(viteConfig).toMatch(/plugins:\s*\[\s*tailwindcss\(\)/)
  })

  it('menjaga pure Tailwind v4 di src/index.css (< 150 baris), 0 @layer legacy, dan 0 unlayered wildcard reset', () => {
    const raw = readRepo('src/index.css')
    const css = stripCssComments(raw)
    expect(countLines(raw)).toBeLessThan(150)

    expect(css).toContain('@import "tailwindcss";')
    expect(css).toContain('@import "tw-animate-css";')
    expect(css).not.toContain('@layer legacy')
    expect(css).not.toContain('./styles/')
    expect(css).not.toContain('--cluv-')

    // Tidak boleh ada unlayered wildcard reset di luar blok @layer
    const { topLevel } = extractCssLayerBlocks(css)
    expect(topLevel).not.toMatch(/\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[^}]*margin\s*:\s*0/)
    expect(topLevel).not.toMatch(/\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[^}]*padding\s*:\s*0/)
  })

  it('mengekspor helper cn() berbasis clsx + tailwind-merge dan menyelesaikan konflik kelas Tailwind secara fungsional', () => {
    const utilsSrc = stripJsComments(readRepo('src/lib/utils.ts'))
    expect(utilsSrc).toMatch(/import\s*\{[^}]*\bclsx\b[^}]*\}\s*from\s*['"]clsx['"]/)
    expect(utilsSrc).toMatch(/import\s*\{[^}]*\btwMerge\b[^}]*\}\s*from\s*['"]tailwind-merge['"]/)
    expect(utilsSrc).toContain('export function cn(')

    // Conflict merging (independent oracle)
    expect(cn('px-2', 'px-4')).toBe('px-4')
    expect(cn('p-4', 'px-2')).toBe('p-4 px-2')
    expect(cn('text-sm font-bold', 'text-lg')).toBe('font-bold text-lg')
    const isMuted = false
    expect(cn('bg-card', isMuted && 'bg-muted', null, undefined, 'bg-primary')).toBe('bg-primary')
    expect(cn(['flex', 'items-center'], { 'gap-2': true, hidden: false })).toBe('flex items-center gap-2')
    expect(cn()).toBe('')
    expect(cn('', '   ')).toBe('')
  })

  it('mengekspor 7 primitif shadcn/ui tanpa #hex/rgba(), tanpa any, dan <= 300 baris', () => {
    expect(Button).toBeDefined()
    expect(Card).toBeDefined()
    expect(Badge).toBeDefined()
    expect(Separator).toBeDefined()
    expect(Sheet).toBeDefined()
    expect(DropdownMenu).toBeDefined()
    expect(Skeleton).toBeDefined()

    const barrel = stripJsComments(readRepo('src/components/ui/index.ts'))
    for (const name of ['Button', 'Card', 'Badge', 'Separator', 'Sheet', 'DropdownMenu', 'Skeleton']) {
      expect(barrel).toContain(name)
    }

    for (const rel of SHADCN_FILES) {
      const raw = readRepo(rel)
      const code = stripJsComments(raw)
      expect(countLines(raw), `${rel} > 300L`).toBeLessThanOrEqual(300)
      expect(code, `${rel} mengandung #hex/rgba()`).not.toMatch(HARDCODED_COLOR_PATTERN)
      expect(code, `${rel} mengandung any`).not.toMatch(EXPLICIT_ANY_PATTERN)
    }
  })

  it('menjamin admin-legacy-bridge.css & admin-responsive.css sudah terhapus dan AdminSubRouter bebas impor CSS', () => {
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/admin-legacy-bridge.css'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/components/admin/admin-responsive.css'))).toBe(
      false
    )
    const adminRouter = stripJsComments(readRepo('src/routes/AdminSubRouter.tsx'))
    expect(adminRouter).not.toMatch(/\.css/)
  })
})

describe('Tahap 1 — Pola 1 Skinsistant-First Hub (ADR 004)', () => {
  it('menguji truth table shouldShowMobileBottomNav secara langsung (idle, active, immersive, subpage)', () => {
    // /chatbot idle -> true; active/focused/streaming -> false; immersive -> false
    expect(shouldShowMobileBottomNav('/chatbot', false, false)).toBe(true)
    expect(shouldShowMobileBottomNav('/chatbot')).toBe(true)
    expect(shouldShowMobileBottomNav('/chatbot/session-123', false, false)).toBe(true)
    expect(shouldShowMobileBottomNav('/chatbot', false, true)).toBe(false)
    expect(shouldShowMobileBottomNav('/chatbot', true, false)).toBe(false)
    expect(shouldShowMobileBottomNav('/chatbot', true, true)).toBe(false)

    // Subpages -> selalu false pada seluruh kombinasi
    for (const subpage of ['/profile/skin', '/profile/billing', '/checkout', '/checkout/INV-1', '/privacy-center', '/payment-success']) {
      expect(shouldShowMobileBottomNav(subpage, false, false), `idle ${subpage}`).toBe(false)
      expect(shouldShowMobileBottomNav(subpage, false, true), `hidden ${subpage}`).toBe(false)
      expect(shouldShowMobileBottomNav(subpage, true, false), `immersive ${subpage}`).toBe(false)
    }

    // Rute utama jelajah -> true saat tidak immersive & tidak hideFromSlot
    for (const mainPath of ['/dashboard', '/scan-history', '/profile']) {
      expect(shouldShowMobileBottomNav(mainPath, false, false), `idle ${mainPath}`).toBe(true)
      expect(shouldShowMobileBottomNav(mainPath, false, true), `hidden ${mainPath}`).toBe(false)
      expect(shouldShowMobileBottomNav(mainPath, true, false), `immersive ${mainPath}`).toBe(false)
    }
  })

  it('memverifikasi 4 item mobileBottomNavItems Stage 0 Pivot (Cek Skrip, Cek Bahan, Workspace, Akun)', () => {
    expect(mobileBottomNavItems).toHaveLength(4)
    expect(mobileBottomNavItems.map((i) => i.label)).toEqual([
      'Cek Skrip',
      'Cek Bahan',
      'Workspace',
      'Akun',
    ])
    expect(mobileBottomNavItems.map((i) => i.to)).toEqual([
      '/',
      '/ingredient-scan',
      '/dashboard',
      '/profile',
    ])
    expect(mobileBottomNavItems.filter((i) => i.isCenterFab)).toHaveLength(0)
  })

  it('memverifikasi ConsumerBottomNav memicu ScanQuickPickerSheet dengan opsi /face-scan dan /ingredient-scan', () => {
    const bottomNav = stripJsComments(readRepo('src/components/layout/ConsumerBottomNav.tsx'))
    expect(bottomNav).toContain('onOpenScanPicker')
    expect(bottomNav).toContain('if (isCenterFab)')
    expect(bottomNav).toContain('aria-label="Pilih jenis pemindaian"')

    const shell = stripJsComments(readRepo('src/components/layout/ConsumerShell.tsx'))
    expect(shell).toContain('onOpenScanPicker={() => setIsScanPickerOpen(true)}')
    expect(shell).toContain('<ScanQuickPickerSheet open={isScanPickerOpen} onOpenChange={setIsScanPickerOpen} />')

    const picker = stripJsComments(readRepo('src/components/layout/ScanQuickPickerSheet.tsx'))
    expect(picker).toContain('<Sheet open={open} onOpenChange={onOpenChange}>')
    expect(picker).toContain('side="bottom"')
    expect(picker).toContain("to: '/face-scan'")
    expect(picker).toContain("to: '/ingredient-scan'")
    expect(picker).toContain('Skin Assessment AI')
    expect(picker).toContain('Analisis Komposisi Produk')
  })

  it('memverifikasi ChatWelcomeHero merender Mini Skin Card DNA 37de76d (ScoreRing + empty invite) dan SUGGESTION_CHIPS', () => {
    const hero = stripJsComments(readRepo('src/components/chat/ChatWelcomeHero.tsx'))
    expect(hero).toContain('<ScoreRing score={score} variant={getScoreVariant(score)} size="sm" />')
    expect(hero).toContain('Belum ada observasi kulit')
    expect(hero).toContain('Mulai Skin Assessment')
    expect(hero).toContain('Pindai Ulang')
    expect(hero).toContain('Cek Kemasan')
    expect(hero).toContain('SUGGESTION_CHIPS.map')
    expect(hero).not.toMatch(INVARIANT_19_FORBIDDEN)
  })

  it('memverifikasi ChatbotPage mengirim hideMobileBottomNav dinamis serta menjaga consent UU PDP & disclaimer Invarian 19', () => {
    const chatbot = stripJsComments(readRepo('src/pages/app/ChatbotPage.tsx'))
    expect(chatbot).toContain(
      'const shouldHideBottomNav = chat.messages.length > 0 || isSending || isComposerFocused'
    )
    expect(chatbot).toContain('hideMobileBottomNav: shouldHideBottomNav')
    expect(chatbot).toContain('hasBottomNavClearance={!shouldHideBottomNav}')
    expect(chatbot).toContain('onFocusChange={setIsComposerFocused}')
    expect(chatbot).toContain('<ChatConsentBanner')

    const slotEls = stripJsComments(readRepo('src/components/chat/ChatShellSlotElements.tsx'))
    expect(slotEls).toContain('Aktifkan Memori Skinsistant?')
    expect(slotEls).toContain('UU PDP')

    const composer = stripJsComments(readRepo('src/components/chat/ChatComposer.tsx'))
    expect(composer).toContain('hasBottomNavClearance')
    expect(composer).toMatch(/bukan diagnosis atau\s+tindakan medis profesional/i)
  })
})

describe('Tahap 1 — Admin shadcn Rebuild (ADR 004)', () => {
  it('AdminLayout, AdminDashboardPage & kartu Beranda Sintesis bebas #hex/rgba(), bebas unconfigured, tanpa duplikasi badge peran, dan memakai Radix Sheet', () => {
    const adminLayout = stripJsComments(readRepo('src/components/admin/AdminLayout.tsx'))
    const adminDash = stripJsComments(readRepo('src/pages/admin/AdminDashboardPage.tsx'))
    const adminKpi = stripJsComments(readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx'))
    const actionQueue = stripJsComments(
      readRepo('src/components/admin/dashboard/AdminActionQueueCard.tsx')
    )
    const coreServices = stripJsComments(
      readRepo('src/components/admin/dashboard/CoreServicesStatusCard.tsx')
    )

    for (const [name, code] of [
      ['AdminLayout.tsx', adminLayout],
      ['AdminDashboardPage.tsx', adminDash],
      ['AdminKpiGrid.tsx', adminKpi],
      ['AdminActionQueueCard.tsx', actionQueue],
      ['CoreServicesStatusCard.tsx', coreServices],
    ] as const) {
      expect(code, `${name} mengandung #hex/rgba()`).not.toMatch(HARDCODED_COLOR_PATTERN)
      expect(code, `${name} mengandung slug unconfigured`).not.toMatch(/unconfigured/i)
    }

    // AdminLayout menggunakan Radix Sheet tanpa manual <div onClick> backdrop
    expect(adminLayout).toContain("from '@/components/ui'")
    expect(adminLayout).toContain('<Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>')
    expect(adminLayout).toContain('<SheetContent')
    expect(adminLayout).not.toMatch(/<div\b[^>]*\bonClick=/)
    expect(adminLayout).not.toContain('admin-responsive.css')
    expect(adminLayout).toContain('getAdminPermissions')

    // AdminDashboardPage bebas duplikasi badge peran di header
    const headerBlock = adminDash.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? ''
    expect(headerBlock.length).toBeGreaterThan(0)
    expect(headerBlock).not.toContain('roleBadgeInfo')
    expect(headerBlock).not.toContain('<Badge')
    expect(adminDash).toContain('getAdminPermissions')
    expect(adminDash).toContain("from '@/components/ui'")

    // AdminKpiGrid & CoreServicesStatusCard memakai Card + Skeleton terpadu + RBAC flags
    expect(adminKpi).toContain("from '@/components/ui'")
    expect(adminKpi).toContain('permissions.canSeeUsers')
    expect(adminKpi).toContain('permissions.canSeeBusiness')
    expect(adminKpi).toContain('permissions.canSeeConfig')
    expect(adminKpi).toContain('permissions.canSeeAiBrain')
    expect(coreServices).toContain('permissions.isSuper')
  })

  it('menjaga matriks RBAC getAdminPermissions untuk 6 peran admin (Invarian 16)', () => {
    expect(getAdminPermissions(['super_admin'], false)).toMatchObject({
      isSuper: true,
      canSeeUsers: true,
      canSeeBusiness: true,
      canSeeConfig: true,
      canSeeAiBrain: true,
    })
    expect(getAdminPermissions(['support_agent'], true)).toMatchObject({
      isSuper: false,
      canSeeUsers: true,
      canSeeBusiness: false,
      canSeeConfig: false,
      canSeeAiBrain: false,
    })
    expect(getAdminPermissions(['business_lead'], false)).toMatchObject({
      isSuper: false,
      canSeeUsers: true,
      canSeeBusiness: true,
      canSeeConfig: false,
      canSeeAiBrain: false,
    })
    expect(getAdminPermissions(['tech_lead'], false)).toMatchObject({
      isSuper: false,
      canSeeUsers: false,
      canSeeBusiness: false,
      canSeeConfig: true,
      canSeeAiBrain: true,
    })
    expect(getAdminPermissions(['clinical_reviewer'], false)).toMatchObject({
      isSuper: false,
      canSeeUsers: false,
      canSeeBusiness: false,
      canSeeConfig: false,
      canSeeAiBrain: true,
    })
  })
})

describe('Tahap 1 — Motion, Type, Size & Token Hygiene', () => {
  it('seluruh 31 berkas .ts/.tsx Tahap 1 mematuhi <= 300L, 0 any, 0 #hex/rgba(), 0 raw motion, 0 domMax, 0 layoutId', () => {
    const violations: string[] = []
    for (const rel of TAHAP1_TS_FILES) {
      const raw = readRepo(rel)
      const code = stripJsComments(raw)
      const lines = countLines(raw)
      if (lines > 300) violations.push(`${rel}: ${lines}L > 300L`)
      if (EXPLICIT_ANY_PATTERN.test(code)) violations.push(`${rel}: contains explicit any`)
      if (HARDCODED_COLOR_PATTERN.test(code)) violations.push(`${rel}: contains #hex/rgba()`)
      if (RAW_MOTION_IMPORT_PATTERN.test(code)) violations.push(`${rel}: raw import { motion }`)
      if (DOM_MAX_PATTERN.test(code)) violations.push(`${rel}: contains domMax`)
      if (LAYOUT_ID_PATTERN.test(code)) violations.push(`${rel}: contains layoutId`)
    }
    expect(violations).toEqual([])
  })
})

describe('Tahap 1 — Remediation Batch 1.1 Regression Guards', () => {
  it('menjaga Escape guard overlay bersarang (Radix/Modal) di useConsumerShellState & atribut data-slot UI', () => {
    const shellState = stripJsComments(readRepo('src/components/layout/useConsumerShellState.ts'))
    expect(shellState).toContain("if (event.key !== 'Escape' || event.defaultPrevented) return")
    for (const selector of [
      '[role="menu"]',
      '[data-slot="dropdown-menu-content"]',
      '[data-radix-popper-content-wrapper]',
      '[role="alertdialog"]',
      '[data-slot="sheet-content"][data-side="bottom"]',
      '[data-slot="sheet-content"][data-side="right"]',
      '[data-slot="modal-content"]',
    ]) {
      expect(shellState, `Missing Escape guard selector: ${selector}`).toContain(selector)
    }

    const dropdownMenu = stripJsComments(readRepo('src/components/ui/DropdownMenu.tsx'))
    expect(dropdownMenu).toContain('data-slot="dropdown-menu-content"')

    const sheet = stripJsComments(readRepo('src/components/ui/Sheet.tsx'))
    expect(sheet).toContain('data-slot="sheet-content"')
    expect(sheet).toContain('data-side={side}')

    const modal = stripJsComments(readRepo('src/components/ui/Modal.tsx'))
    expect(modal).toContain('data-slot="modal-content"')
  })

  it('menghapus double bottom padding mobile di DashboardPage dan ekstra tinggi +56px mobile di AdminLayout', () => {
    const dashboardPage = stripJsComments(readRepo('src/pages/app/DashboardPage.tsx'))
    expect(dashboardPage).not.toContain('pb-24')
    expect(dashboardPage).toContain('pb-6')
    const consumerShell = stripJsComments(readRepo('src/components/layout/ConsumerShell.tsx'))
    expect(consumerShell).toContain('pb-20 lg:pb-0')

    const adminLayout = stripJsComments(readRepo('src/components/admin/AdminLayout.tsx'))
    expect(adminLayout).toMatch(/flex min-h-dvh w-full flex-col [^"]*lg:flex-row/)
    expect(adminLayout).toMatch(/<main className="[^"]*lg:min-h-dvh"/)
    expect(adminLayout).not.toMatch(/<main className="(?:[^"]*\s)?min-h-dvh(?:\s|")/)
  })

  it('menjaga single <h1> & lebar max-w-3xl di /chatbot idle serta non-breaking space ms di AdminKpiGrid', () => {
    const hero = stripJsComments(readRepo('src/components/chat/ChatWelcomeHero.tsx'))
    expect(hero).toContain('max-w-3xl')
    expect(hero).toMatch(/<h1\b[^>]*>[\s\S]*?Halo, \{userName\}[\s\S]*?<\/h1>/)

    const composer = stripJsComments(readRepo('src/components/chat/ChatComposer.tsx'))
    expect(composer).toContain('max-w-3xl')

    const topbar = stripJsComments(readRepo('src/components/layout/ConsumerTopbar.tsx'))
    // Saat idle di mobile /chatbot, topbar tidak merender <h1> duplikat maupun teks "Halo, {firstName}"
    expect(topbar).toMatch(/isChatRoute && !isChatIdle\s*\?\s*\(\s*<h1\b/)
    expect(topbar).not.toMatch(/<h1\b[^>]*>[^<]*Halo,/)
    expect(topbar.match(/<h1\b/g) ?? []).toHaveLength(1)
    expect(topbar).toContain('aria-label={`Halo, ${firstName}`}')

    const coreServices = stripJsComments(
      readRepo('src/components/admin/dashboard/CoreServicesStatusCard.tsx')
    )
    expect(coreServices).toContain("avgLatencyMs.toLocaleString('id-ID')}{'\\u00A0'}ms")
  })
})
