import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  consumerNavItems,
  getPageContextTitle,
  isSubpagePath,
  mobileBottomNavItems,
} from '@/components/layout/appLayoutNav'
import { toSafeExternalHref } from '@/components/widget/artifactTypes'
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

function extractRouteBlock(source: string, elementExpr: string): string {
  const marker = `element={${elementExpr}}>`
  const start = source.indexOf(marker)
  if (start === -1) return ''
  const end = source.indexOf('</Route>', start)
  return end === -1 ? '' : source.slice(start, end)
}

describe('Skincluv Sintesis Navigation, Accessibility & Clean-Room Contracts', () => {
  it('menyelaraskan consumerNavItems & 4 tab mobile Sintesis tanpa rute B2C mati', () => {
    expect(consumerNavItems.map((i) => i.to)).toEqual(['/dashboard', '/', '/paket', '/faq'])
    expect(consumerNavItems[0].label).toBe('Workspace Brand')

    expect(mobileBottomNavItems).toHaveLength(4)
    expect(mobileBottomNavItems.map((i) => i.label)).toEqual([
      'Workspace',
      'Cek Skrip',
      'Paket',
      'Akun',
    ])
    expect(mobileBottomNavItems.map((i) => i.to)).toEqual([
      '/dashboard',
      '/',
      '/paket',
      '/profile',
    ])

    expect(getPageContextTitle('/dashboard')).toBe('Workspace Brand')
    expect(getPageContextTitle('/paket')).toBe('Paket Akses')
    expect(getPageContextTitle('/profile')).toBe('Profil Saya')
    expect(getPageContextTitle('/profile/billing')).toBe('Paket & Tagihan')
    expect(getPageContextTitle('/rute-tidak-dikenal')).toBe('Skincluv Sintesis')

    expect(isSubpagePath('/dashboard')).toBe(false)
    expect(isSubpagePath('/profile')).toBe(false)
    expect(isSubpagePath('/profile/billing')).toBe(true)
    expect(isSubpagePath('/privacy-center')).toBe(true)
  })

  it('memvalidasi kontrak Unified ConsumerShell Sintesis (navigasi bersih, focus restore, Radix Sheet, 0 B2C)', () => {
    const router = readRepo('src/routes/ConsumerSubRouter.tsx')
    const shellRouteBlock = extractRouteBlock(router, 'user ? <ConsumerShell /> : <Navigate to="/login" replace />')

    expect(shellRouteBlock.length).toBeGreaterThan(0)
    expect(router).not.toContain('<AppLayout')
    expect(router).not.toContain('<ChatWorkspaceLayout')

    expect(readRepo('src/components/layout/PublicLayout.tsx')).toContain('to="/dashboard"')
    expect(readRepo('src/components/layout/PublicLayout.tsx')).not.toContain('to="/chatbot"')
    expect(shellRouteBlock).toContain('<Route path="app" element={<Navigate to="/dashboard" replace />} />')

    const topbar = readRepo('src/components/layout/ConsumerTopbar.tsx')
    expect(topbar).toContain('to="/paket"')
    expect(topbar).toContain('planBadge.shortLabel')
    expect(topbar).not.toContain('Credits')

    const legacyRefPattern =
      /\b(ChatHeaderBar|ChatHistoryModal|ChatbotMobileMenu|AppLayout|AppTopbar|ChatWorkspaceLayout|ChatWorkspaceSidebar|ChatWorkspaceTopbar|ScanQuickPickerSheet)\b|cluv:chatbot-/
    const srcFiles = walkSourceFiles('src', ['.ts', '.tsx', '.css'])
    const staleRefs = srcFiles.filter((rel) => legacyRefPattern.test(stripComments(readRepo(rel))))
    expect(staleRefs).toEqual([])

    const shellFiles = [
      'src/components/layout/ConsumerShell.tsx',
      'src/components/layout/ConsumerSidebar.tsx',
      'src/components/layout/consumerSidebarItems.tsx',
      'src/components/layout/ConsumerTopbar.tsx',
      'src/components/layout/ConsumerBottomNav.tsx',
      'src/components/layout/OfflineStatusBanner.tsx',
      'src/components/layout/consumerShellContext.tsx',
      'src/components/layout/useConsumerShellState.ts',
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

    const shellState = readRepo('src/components/layout/useConsumerShellState.ts')
    expect(shellState).toContain("if (event.key !== 'Escape' || event.defaultPrevented) return")
    expect(shellState).toContain('mobileTriggerRef.current?.focus()')
    expect(shellState).toContain('pendingDesktopFocusRef')

    const sidebar = readRepo('src/components/layout/ConsumerSidebar.tsx')
    const sidebarItems = readRepo('src/components/layout/consumerSidebarItems.tsx')
    expect(sidebar).toContain('id="consumer-sidebar"')
    expect(sidebar).toContain('to="/dashboard"')
    expect(sidebar).not.toContain('to="/chatbot"')
    expect(sidebar).not.toContain('Chat Baru')
    expect(sidebar).not.toContain('Alat Kulit')
    expect(sidebar).toContain('<DropdownMenu')
    expect(sidebar).toContain('<Sheet')
    expect(sidebar).toContain('<SheetContent')
    expect(sidebar).toContain('side="left"')
    expect(sidebar).toContain('<SheetTitle className="sr-only">')
    expect(sidebarItems).toContain('<Lock className="h-4 w-4" aria-hidden="true" />')

    expect(topbar).toContain('ref={mobileMenuTriggerRef}')
    expect(topbar).toContain('ref={expandButtonRef}')
    expect(topbar).toContain('aria-controls="consumer-sidebar"')
    expect(topbar).toContain('aria-expanded={isMobileDrawerOpen}')

    const accountMenuPaths = [...sidebarItems.matchAll(/onNavigatePath\('(\/[^']+)'\)/g)].map((m) => m[1])
    const reachableRoutes = new Set([
      ...consumerNavItems.map((i) => i.to),
      ...accountMenuPaths,
    ])
    for (const target of [
      '/dashboard',
      '/',
      '/paket',
      '/profile',
      '/profile/billing?tab=tagihan',
      '/privacy-center',
      '/faq',
    ]) {
      expect(reachableRoutes.has(target), `Tautan navigasi ${target} hilang dari ConsumerSidebar`).toBe(true)
    }
    expect(reachableRoutes.has('/face-scan')).toBe(false)
    expect(reachableRoutes.has('/missions')).toBe(false)
    expect(reachableRoutes.has('/chatbot')).toBe(false)
    expect(reachableRoutes.has('/ingredient-scan')).toBe(false)
    expect(reachableRoutes.has('/scan-history')).toBe(false)
  })

  it('memvalidasi toSafeExternalHref pada widget/artifactTypes.ts terhadap XSS javascript:/data:', () => {
    expect(toSafeExternalHref('https://shopee.co.id/brand')).toBe('https://shopee.co.id/brand')
    expect(toSafeExternalHref('http://example.com/p')).toBe('http://example.com/p')
    expect(toSafeExternalHref('javascript:alert(1)')).toBeNull()
    expect(toSafeExternalHref('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(toSafeExternalHref('')).toBeNull()
    expect(toSafeExternalHref(null)).toBeNull()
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

    expect(parseIngredientNamesFromText(`A, ${'b'.repeat(81)}, Zn, ${'c'.repeat(80)}`)).toEqual([
      'Zn',
      'c'.repeat(80),
    ])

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

    const len60 = `flek ${'x'.repeat(55)}`
    const len61 = `flek ${'x'.repeat(56)}`
    expect(len60).toHaveLength(60)
    expect(len61).toHaveLength(61)
    expect(normalizeMarketConcern(len60)).toBe('Flek Hitam')
    expect(normalizeMarketConcern(len61)).toBeNull()

    expect(normalizeMarketConcern('f\u200Blek')).toBeNull()
    expect(normalizeMarketConcern('fl\u0435k')).toBeNull()
    expect(normalizeMarketConcern('✨🌸🔥')).toBeNull()
    expect(normalizeMarketConcern('   ')).toBeNull()
    expect(normalizeMarketConcern(null)).toBeNull()
    expect(normalizeMarketConcern(undefined)).toBeNull()
    expect(normalizeMarketConcern('flek 0812-3456-7890')).toBeNull()
    expect(normalizeMarketConcern('jerawat +62 812 3456 7890')).toBeNull()
  })

  it('isTurnstileUiError membedakan error Turnstile dari error auth biasa', () => {
    expect(isTurnstileUiError(CAPTCHA_REQUIRED_MSG)).toBe(true)
    expect(isTurnstileUiError(CAPTCHA_FAILED_MSG)).toBe(true)
    expect(isTurnstileUiError('Waktu verifikasi habis, silakan coba lagi.')).toBe(true)
    expect(isTurnstileUiError('Verifikasi kedaluwarsa')).toBe(true)

    expect(isTurnstileUiError('Invalid login credentials')).toBe(false)
    expect(isTurnstileUiError('User already registered')).toBe(false)
    expect(isTurnstileUiError('Network request failed')).toBe(false)
    expect(isTurnstileUiError('')).toBe(false)
    expect(isTurnstileUiError(null)).toBe(false)
    expect(isTurnstileUiError(undefined)).toBe(false)
  })

  it('validateContactPayload menerapkan batas ukuran, kategori legal, anti-XSS, dan siteverify fail-closed', () => {
    const base = {
      name: 'Nadia',
      email: 'nadia@example.com',
      category: 'transaksi',
      message: 'Halo tim CS Skincluv',
      captcha_token: 'cf-token-valid',
    }

    expect(validateContactPayload({ ...base, name: '' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, name: 'N' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(120) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(121) }).ok).toBe(false)
    expect(validateContactPayload({ ...base, message: 'abcd' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, message: 'abcde' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4000) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4001) }).ok).toBe(false)
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2048) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2049) }).ok).toBe(false)
    expect(validateContactPayload({ ...base, category: 'admin' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, name: '<script>alert(1)</script>' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, captcha_token: '' }).ok).toBe(false)
    expect(
      validateContactPayload(
        { name: 'Sari', email: 'sari@example.com', category: 'transaksi', message: 'Pesan dev lokal' },
        { requireCaptcha: false }
      )
    ).toMatchObject({ ok: true, data: { captchaToken: null } })

    const hosts = new Set(['skincluv.com'])
    expect(
      verifyTurnstileSiteverifyPayload({ success: 'true', action: 'contact', hostname: 'skincluv.com' }, 'contact', hosts)
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload({ success: true, action: 'contact', hostname: 'skincluv.com' }, 'contact', new Set())
    ).toBe(false)
  })

  it('scrubPiiFromSearchText dan buildSearchQuery menghapus email, URL, & nomor HP Indonesia namun menjaga entitas skincare', () => {
    const raw =
      'cari jurnal terbaru niacinamide untuk jerawat email budi@gmail.com https://evil.test/u www.spam.id telp 0812-3456-7890 +62 812 3456 7890 081234567890'
    const scrubbed = scrubPiiFromSearchText(raw)
    expect(scrubbed).not.toContain('budi@gmail.com')
    expect(scrubbed).not.toContain('https://evil.test')
    expect(scrubbed).not.toMatch(/0812|3456|7890/)
    expect(scrubbed.toLowerCase()).toContain('niacinamide')

    const built = buildSearchQuery(raw)
    expect(built.toLowerCase()).toContain('skincare dermatologi')
    expect(buildSearchQuery('budi@gmail.com 0812-3456-7890 https://evil.test')).toBe('skincare dermatologi')
  })

  it('appSurface.ts menolak origin javascript:/data:/vbscript:/ftp: dan fallback ke canonical /dashboard', () => {
    const badOrigins = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'ftp://skincluv.com',
      '//evil.example/dashboard',
      '',
      '   ',
    ]

    for (const bad of badOrigins) {
      expect(getSafeHttpOrigin(bad), `Origin berbahaya lolos: ${bad}`).toBeNull()
      expect(getMainAppDashboardHref('admin', bad)).toEqual({
        href: 'https://skincluv.com/dashboard',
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
