// tests/tahap2ZeroVanillaCssAndSingleUi.test.ts
// Permanent architectural guards for Tahap 2 (ADR 004):
// Pure Tailwind CSS v4 (single src/index.css) + unified src/components/ui/ + pruned legacy pages.

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

function walkFiles(relDir: string, exts?: readonly string[], out: string[] = []): string[] {
  const absDir = path.join(ROOT_DIR, relDir)
  if (!fs.existsSync(absDir)) return out
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(relPath, exts, out)
    } else if (!exts || exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(relPath)
    }
  }
  return out
}

function readRepo(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

function countLines(text: string): number {
  if (text.length === 0) return 0
  return text.replace(/\r?\n$/, '').split(/\r?\n/).length
}

function stripJsCommentsKeepStrings(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n')
}

function stripJsCommentsAndStrings(source: string): string {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/gm,
    (match) => (match.startsWith('//') || match.startsWith('/*') ? '' : match)
  )
}

function extractRouteBlock(source: string, elementExpr: string): string {
  const marker = `element={${elementExpr}}>`
  const start = source.indexOf(marker)
  if (start === -1) return ''
  const end = source.indexOf('</Route>', start)
  return end === -1 ? '' : source.slice(start, end)
}

describe('Tahap 2 — Zero Vanilla CSS & Single UI Registry (ADR 004)', () => {
  const srcTsFiles = walkFiles('src', ['.ts', '.tsx'])

  it('menjamin hanya ada tepat satu file CSS di src/: src/index.css', () => {
    const cssFiles = walkFiles('src', ['.css']).sort()
    expect(cssFiles).toEqual(['src/index.css'])
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles'))).toBe(false)
  })

  it('menjaga src/index.css < 150 baris, pure Tailwind v4 + tw-animate-css, 0 @layer legacy, 0 ./styles/, 0 --cluv-', () => {
    const indexCss = readRepo('src/index.css')
    expect(countLines(indexCss)).toBeLessThan(150)
    expect(indexCss).toContain('@import "tailwindcss"')
    expect(indexCss).toContain('@import "tw-animate-css"')
    expect(indexCss).not.toContain('@layer legacy')
    expect(indexCss).not.toContain('./styles/')
    expect(indexCss).not.toContain('--cluv-')
    expect(indexCss).toContain('prefers-reduced-motion: reduce')
    expect(indexCss).not.toMatch(/transition\s*:\s*all\b|transition-property\s*:\s*all\b/i)
  })

  it('menjamin 0 referensi class cluv- di seluruh src/**/*.{ts,tsx} (brand skincluv- tetap diizinkan)', () => {
    const cluvHits: string[] = []
    for (const rel of srcTsFiles) {
      const lines = readRepo(rel).split(/\r?\n/)
      lines.forEach((line, idx) => {
        const sanitized = line.replace(/skincluv-/gi, '')
        if (/\bcluv-/i.test(sanitized)) {
          cluvHits.push(`${rel}:${idx + 1}: ${line.trim()}`)
        }
      })
    }
    expect(cluvHits).toEqual([])
  })

  it('menjamin impor .css di src/ hanya ada di src/main.tsx (import ./index.css)', () => {
    const cssImports: string[] = []
    for (const rel of srcTsFiles) {
      const code = stripJsCommentsKeepStrings(readRepo(rel))
      const matches = code.match(/\bimport\s+(?:[^;\n]*?from\s+)?['"][^'"]*\.css['"]/g) ?? []
      for (const m of matches) {
        cssImports.push(`${rel}: ${m}`)
      }
    }
    expect(cssImports).toEqual(["src/main.tsx: import './index.css'"])
  })

  it('menjamin src/components/ui/shadcn/ terhapus, 0 impor lama, dan components.json mengarah ke @/components/ui', () => {
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/components/ui/shadcn'))).toBe(false)

    const staleShadcnImports = srcTsFiles.filter((rel) =>
      /@\/components\/ui\/shadcn\b|components\/ui\/shadcn\b/.test(readRepo(rel))
    )
    expect(staleShadcnImports).toEqual([])

    const componentsJson = JSON.parse(readRepo('components.json')) as {
      aliases?: { ui?: string }
    }
    expect(componentsJson.aliases?.ui).toBe('@/components/ui')
  })

  it('menjamin 8 halaman yang dipangkas dan src/styles/ tidak lagi ada secara fisik', () => {
    const deletedPaths = [
      'src/styles',
      'src/pages/DesignSystemPage.tsx',
      'src/pages/DownloadPage.tsx',
      'src/pages/public/DownloadPage.tsx',
      'src/pages/AboutPage.tsx',
      'src/pages/public/AboutPage.tsx',
      'src/pages/app/NotificationsPage.tsx',
      'src/pages/app/AppPricingPage.tsx',
      'src/pages/app/AppFaqPage.tsx',
      'src/pages/app/TransactionHistoryPage.tsx',
      'src/pages/app/CoinHistoryPage.tsx',
    ]
    const lingering = deletedPaths.filter((rel) => fs.existsSync(path.join(ROOT_DIR, rel)))
    expect(lingering).toEqual([])
  })

  it('menjamin ConsumerSubRouter me-redirect 6 rute lama via <Navigate replace /> & menyatukan PricingPage/FaqPage', () => {
    const router = stripJsCommentsAndStrings(readRepo('src/routes/ConsumerSubRouter.tsx'))

    const expectedRedirects: ReadonlyArray<[string, string]> = [
      ['about', '/'],
      ['download', '/'],
      ['unduh', '/'],
      ['notifications', '/profile'],
      ['transactions', '/profile/billing?tab=tagihan'],
      ['coin-history', '/profile/billing?tab=tagihan'],
      ['face-scan', '/'],
      ['ingredient-scan', '/'],
      ['chatbot', '/'],
      ['missions', '/dashboard'],
      ['scan-history', '/dashboard'],
      ['profile/skin', '/profile'],
    ]

    for (const [fromPath, toTarget] of expectedRedirects) {
      const escFrom = fromPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const escTo = toTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const re = new RegExp(
        `<Route\\s+path="${escFrom}"\\s+element=\\{<Navigate\\s+to="${escTo}"\\s+replace\\s*/>\\}\\s*/>`
      )
      expect(router, `Missing safe redirect ${fromPath} -> ${toTarget}`).toMatch(re)
    }

    const publicBlock = extractRouteBlock(router, '<PublicLayout />')
    const authBlock = extractRouteBlock(
      router,
      'user ? <ConsumerShell /> : <Navigate to="/login" replace />'
    )

    expect(publicBlock).toMatch(/<Route\s+path="paket"\s+element=\{<PricingPage\s*\/>\}\s*\/>/)
    expect(publicBlock).toMatch(/<Route\s+path="faq"\s+element=\{<FaqPage\s*\/>\}\s*\/>/)
    expect(authBlock).toMatch(/<Route\s+path="paket"\s+element=\{<PricingPage\s*\/>\}\s*\/>/)
    expect(authBlock).toMatch(/<Route\s+path="faq"\s+element=\{<FaqPage\s*\/>\}\s*\/>/)
    expect(router).not.toMatch(/AppPricingPage|AppFaqPage|TransactionHistoryPage|CoinHistoryPage|NotificationsPage|DownloadPage|AboutPage|DesignSystemPage/)
  })

  it('menjamin ProfileBillingPage merender <Tabs> terpadu untuk paket dan tagihan (tanpa CoinHistoryTab legacy)', () => {
    const billing = stripJsCommentsKeepStrings(readRepo('src/pages/profile/ProfileBillingPage.tsx'))
    expect(billing).toMatch(/import\s*\{[^}]*\bTabs\b[^}]*\}\s*from\s*['"]@\/components\/ui['"]/)
    expect(billing).toContain('<Tabs')
    expect(billing).toContain("value: 'paket'")
    expect(billing).toContain("value: 'tagihan'")
    expect(billing).not.toContain("value: 'credits'")
    expect(billing).toContain('<TransactionHistoryTab')
    expect(billing).not.toContain('<CoinHistoryTab')
    expect(billing).toContain('<BillingPlanCard')
  })

  it('menjamin seluruh src/**/*.{ts,tsx} <= 300L, 0 any, 0 transition-all, 0 raw motion/domMax/layoutId', () => {
    const lineExcluded = new Set(['src/types/database.types.ts', 'src/types/database.ts'])
    const anyExcluded = new Set(['src/types/database.types.ts'])

    const oversized: string[] = []
    const anyHits: string[] = []
    const transitionAllHits: string[] = []
    const motionViolations: string[] = []

    const anyRe = /(:\s*any\b|\bas\s+any\b|<any>|\bany\s*\[\]|\bany\s*\||\|\s*any\b)/
    const rawMotionRe =
      /\bimport\s*(?:type\s+)?\{[^}]*\bmotion\b[^}]*\}\s*from\s*['"](?:motion\/react|framer-motion)['"]/

    for (const rel of srcTsFiles) {
      const raw = readRepo(rel)
      const lines = countLines(raw)
      if (!lineExcluded.has(rel) && lines > 300) {
        oversized.push(`${rel}: ${lines}L`)
      }

      const codeNoComments = stripJsCommentsKeepStrings(raw)
      const codeNoStrings = stripJsCommentsAndStrings(raw)

      if (!anyExcluded.has(rel) && anyRe.test(codeNoStrings)) {
        anyHits.push(rel)
      }
      if (/\btransition-all\b|transition\s*:\s*all\b/i.test(codeNoComments)) {
        transitionAllHits.push(rel)
      }
      if (rawMotionRe.test(codeNoComments)) {
        motionViolations.push(`${rel}: raw motion import`)
      }
      if (/\bdomMax\b/.test(codeNoComments)) {
        motionViolations.push(`${rel}: domMax`)
      }
      if (/\blayoutId\s*=/.test(codeNoComments)) {
        motionViolations.push(`${rel}: layoutId`)
      }
    }

    expect(oversized).toEqual([])
    expect(anyHits).toEqual([])
    expect(transitionAllHits).toEqual([])
    expect(motionViolations).toEqual([])
  })

  it('menjamin 0 literal warna #hex atau rgb()/rgba() di src/components/ui/ dan seluruh src/**/*.{ts,tsx}', () => {
    const colorRe = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/i
    const uiHits: string[] = []
    const allSrcHits: string[] = []

    for (const rel of srcTsFiles) {
      const lines = stripJsCommentsKeepStrings(readRepo(rel)).split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (colorRe.test(line)) {
          const hit = `${rel}:${idx + 1}: ${line.trim()}`
          if (rel.startsWith('src/components/ui/')) uiHits.push(hit)
          allSrcHits.push(hit)
        }
      })
    }

    expect(uiHits).toEqual([])
    expect(allSrcHits).toEqual([])
  })

  it('Batch 2.1: menjaga Button/Badge tanpa <span>{children}</span>, BottomSheet GPU-only, dan AdminLayout override --font-display', () => {
    const button = stripJsCommentsKeepStrings(readRepo('src/components/ui/Button.tsx'))
    const badge = stripJsCommentsKeepStrings(readRepo('src/components/ui/Badge.tsx'))
    expect(button).not.toMatch(/<span[^>]*>\s*\{children\}\s*<\/span>/)
    expect(badge).not.toMatch(/<span[^>]*>\s*\{children\}\s*<\/span>/)

    const bottomSheet = stripJsCommentsKeepStrings(readRepo('src/components/ui/BottomSheet.tsx'))
    expect(bottomSheet).not.toContain('transition-[max-height]')
    expect(bottomSheet).toContain('transition-transform')

    const adminLayout = stripJsCommentsKeepStrings(readRepo('src/components/admin/AdminLayout.tsx'))
    expect(adminLayout).toContain('[--font-display:var(--font-admin)]')
  })
})
