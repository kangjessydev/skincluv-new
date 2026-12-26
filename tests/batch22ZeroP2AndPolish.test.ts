// tests/batch22ZeroP2AndPolish.test.ts
// Clean-room behavioral tests & permanent regression guards for Batch 2.2:
// dynamic --font-display/--font-admin, negative/zero/NaN/null currency formatters,
// CS modal reuse & WIB timezone, UI polish guards, and 0 exhaustive-deps / tests lint warnings.

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatUsd } from '@/components/admin/financials/financialCalculations'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

function readRepo(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function stripJsCommentsKeepStrings(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n')
}

function extractCssAtRuleBlock(css: string, headerPattern: RegExp): string | null {
  const match = headerPattern.exec(css)
  if (!match || match.index === undefined) return null
  const openBrace = css.indexOf('{', match.index + match[0].length - 1)
  if (openBrace === -1) return null

  let depth = 0
  for (let i = openBrace; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1
    else if (css[i] === '}') {
      depth -= 1
      if (depth === 0) return css.slice(openBrace + 1, i)
    }
  }
  return null
}

function extractCallArguments(source: string, marker: string): string[] {
  const calls: string[] = []
  let searchFrom = 0

  while (searchFrom < source.length) {
    const start = source.indexOf(marker, searchFrom)
    if (start === -1) break
    const openParen = start + marker.length - 1

    let depth = 0
    let quote: string | null = null
    let endParen = -1

    for (let i = openParen; i < source.length; i += 1) {
      const ch = source[i]
      if (quote) {
        if (ch === '\\') {
          i += 1
          continue
        }
        if (ch === quote) quote = null
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch
        continue
      }
      if (ch === '(') depth += 1
      else if (ch === ')') {
        depth -= 1
        if (depth === 0) {
          endParen = i
          break
        }
      }
    }

    if (endParen === -1) break
    calls.push(source.slice(openParen + 1, endParen))
    searchFrom = endParen + 1
  }

  return calls
}

function extractJsxOpeningTags(source: string, tagName: string): string[] {
  const tags: string[] = []
  const marker = `<${tagName}`
  let searchFrom = 0

  while (searchFrom < source.length) {
    const start = source.indexOf(marker, searchFrom)
    if (start === -1) break
    const nextChar = source[start + marker.length]
    if (nextChar && /[A-Za-z0-9_]/.test(nextChar)) {
      searchFrom = start + marker.length
      continue
    }

    let braceDepth = 0
    let quote: string | null = null
    let endIdx = -1

    for (let i = start + marker.length; i < source.length; i += 1) {
      const ch = source[i]
      if (quote) {
        if (ch === '\\') {
          i += 1
          continue
        }
        if (ch === quote) quote = null
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch
        continue
      }
      if (ch === '{') braceDepth += 1
      else if (ch === '}') braceDepth -= 1
      else if (ch === '>' && braceDepth === 0) {
        endIdx = i
        break
      }
    }

    if (endIdx === -1) break
    tags.push(source.slice(start, endIdx + 1))
    searchFrom = endIdx + 1
  }

  return tags
}

describe('Batch 2.2 — Dynamic Fonts (src/index.css & compiled CSS bundle)', () => {
  it('mendeklarasikan --font-display dan --font-admin di blok @theme non-inline (BUKAN @theme inline)', () => {
    const css = stripCssComments(readRepo('src/index.css'))
    const inlineThemeBlock = extractCssAtRuleBlock(css, /@theme\s+inline\s*\{/)
    const dynamicThemeBlock = extractCssAtRuleBlock(css, /@theme\s*\{/)

    expect(inlineThemeBlock, 'Blok @theme inline wajib ada di src/index.css').not.toBeNull()
    expect(dynamicThemeBlock, 'Blok @theme non-inline wajib ada di src/index.css').not.toBeNull()

    expect(inlineThemeBlock).not.toMatch(/--font-display\s*:/)
    expect(inlineThemeBlock).not.toMatch(/--font-admin\s*:/)

    expect(dynamicThemeBlock).toMatch(/--font-display\s*:/)
    expect(dynamicThemeBlock).toMatch(/--font-admin\s*:/)
  })

  it('memastikan dist/assets/index-*.css (jika tersedia) mengompilasi .font-display ke var(--font-display)', () => {
    const distAssetsDir = path.join(ROOT_DIR, 'dist/assets')
    if (!fs.existsSync(distAssetsDir)) return

    const indexCssFiles = fs
      .readdirSync(distAssetsDir)
      .filter((name) => /^index-.*\.css$/.test(name))
      .sort()

    for (const fileName of indexCssFiles) {
      const bundle = fs.readFileSync(path.join(distAssetsDir, fileName), 'utf8')
      const fontDisplayRules = bundle.match(/\.font-display\{[^}]*\}/g) ?? []
      const fontAdminRules = bundle.match(/\.font-admin\{[^}]*\}/g) ?? []

      expect(fontDisplayRules.length, `${fileName} harus memuat rule .font-display`).toBeGreaterThan(0)
      for (const rule of fontDisplayRules) {
        expect(rule).toContain('font-family:var(--font-display)')
        expect(rule).not.toMatch(/Nunito/i)
      }

      expect(fontAdminRules.length, `${fileName} harus memuat rule .font-admin`).toBeGreaterThan(0)
      for (const rule of fontAdminRules) {
        expect(rule).toContain('font-family:var(--font-admin)')
        expect(rule).not.toMatch(/Inter/i)
      }

      expect(bundle).toMatch(/--font-display:\s*["']?Nunito/)
      expect(bundle).toMatch(/--font-admin:\s*["']?Inter/)
      expect(bundle).toContain('--font-display:var(--font-admin)')
    }
  })
})

describe('Batch 2.2 — Behavioral Currency Formatters (negatif, -0, 0, positif kecil, NaN, null)', () => {
  it('formatIdrCurrency memformat nilai negatif, 0, positif, NaN, null, undefined, dan Infinity dengan benar', () => {
    expect(formatIdrCurrency(-253)).toBe('-Rp 253')
    expect(formatIdrCurrency(-15000)).toBe('-Rp 15.000')
    expect(formatIdrCurrency(-1)).toBe('-Rp 1')
    expect(formatIdrCurrency(0)).toBe('Rp 0')
    expect(formatIdrCurrency(1)).toBe('Rp 1')
    expect(formatIdrCurrency(15000)).toBe('Rp 15.000')
    expect(formatIdrCurrency(Number.NaN)).toBe('Rp 0')
    expect(formatIdrCurrency(null)).toBe('Rp 0')
    expect(formatIdrCurrency(undefined)).toBe('Rp 0')
    expect(formatIdrCurrency(Number.POSITIVE_INFINITY)).toBe('Rp 0')
    expect(formatIdrCurrency(Number.NEGATIVE_INFINITY)).toBe('Rp 0')

    for (const neg of [-1, -253, -15000]) {
      const formatted = formatIdrCurrency(neg)
      expect(formatted.startsWith('-Rp ')).toBe(true)
      expect(formatted).not.toContain('Rp -')
    }
  })

  it('formatIdrCurrency menormalkan -0 menjadi Rp 0 (bukan Rp -0)', () => {
    expect(formatIdrCurrency(-0)).toBe('Rp 0')
  })

  it('formatUsd memformat nilai negatif, -0, 0, positif kecil, presisi 4 desimal, NaN, dan Infinity dengan benar', () => {
    expect(formatUsd(-0.02, 2)).toBe('-$0.02')
    expect(formatUsd(-12.5, 2)).toBe('-$12.50')
    expect(formatUsd(-0, 2)).toBe('$0.00')
    expect(formatUsd(0, 2)).toBe('$0.00')
    expect(formatUsd(0.01, 2)).toBe('$0.01')
    expect(formatUsd(1.2345, 4)).toBe('$1.2345')
    expect(formatUsd(Number.NaN, 2)).toBe('$0.00')
    expect(formatUsd(Number.POSITIVE_INFINITY, 2)).toBe('$0.00')
    expect(formatUsd(Number.NEGATIVE_INFINITY, 2)).toBe('$0.00')

    expect(formatUsd(-0.02, 2)).not.toContain('$-')
  })

  it('formatUsd menormalkan nilai negatif yang membulat ke nol menjadi $0.00 (tanpa -$0.00)', () => {
    expect(formatUsd(-0.001, 2)).toBe('$0.00')
    expect(formatUsd(-0.004, 2)).toBe('$0.00')
    expect(formatUsd(-0.006, 2)).toBe('-$0.01')
  })
})

describe('Batch 2.2 — CS Modal, Responsive Table & UI Polish Regression Guards', () => {
  it('CsCustomerSummaryModal memakai ulang coinLedgerHelpers dan menyertakan timeZone Asia/Jakarta pada seluruh toLocaleDateString', () => {
    const code = stripJsCommentsKeepStrings(readRepo('src/components/admin/users/CsCustomerSummaryModal.tsx'))

    expect(code).toMatch(
      /import\s*\{[^}]*\bformatSignedCredits\b[^}]*\}\s*from\s*['"]@\/utils\/coinLedgerHelpers['"]/
    )
    expect(code).toMatch(
      /import\s*\{[^}]*\bgetCoinDirection\b[^}]*\}\s*from\s*['"]@\/utils\/coinLedgerHelpers['"]/
    )
    expect(code).toMatch(
      /import\s*\{[^}]*\bgetCoinTypeLabel\b[^}]*\}\s*from\s*['"]@\/utils\/coinLedgerHelpers['"]/
    )

    expect(code).toContain('formatSignedCredits(')
    expect(code).toContain('getCoinTypeLabel(')
    expect(code).toContain('getCoinDirection(')

    expect(code).not.toMatch(/render\s*:\s*\(\s*tx\s*\)\s*=>\s*tx\.type\b/)
    expect(code).not.toContain('`+${tx.amount}`')

    const dateCalls = extractCallArguments(code, 'toLocaleDateString(')
    expect(dateCalls.length).toBeGreaterThanOrEqual(4)
    for (const args of dateCalls) {
      expect(args).toContain("'id-ID'")
      expect(args).toMatch(/timeZone\s*:\s*['"]Asia\/Jakarta['"]/)
    }
  })

  it('IngredientEditorModal mengganti label submit menjadi Simpan Perubahan / Simpan Bahan (tanpa Simpan Parameter)', () => {
    const code = stripJsCommentsKeepStrings(
      readRepo('src/components/admin/knowledge-base/IngredientEditorModal.tsx')
    )

    expect(code).not.toMatch(/Simpan Parameter/i)
    expect(code).toContain("'Simpan Perubahan'")
    expect(code).toContain("'Simpan Bahan'")
  })

  it('DailyCheckinCard menghapus duplikasi badge Check-in Harian WIB dan memakai Mulai Streak Hari Ini', () => {
    const code = stripJsCommentsKeepStrings(readRepo('src/components/missions/DailyCheckinCard.tsx'))

    expect(code).not.toContain('Check-in Harian WIB')
    expect(code).toContain("'Mulai Streak Hari Ini'")
    expect(code).toContain('Check-in Harian (WIB)')
  })

  it('MissionsWalletCard tidak menggabungkan dot + icon={<Zap ...>} pada Badge readyCount', () => {
    const code = stripJsCommentsKeepStrings(readRepo('src/components/missions/MissionsWalletCard.tsx'))
    const badgeTags = extractJsxOpeningTags(code, 'Badge')
    const zapBadges = badgeTags.filter((tag) => /icon=\{\s*<Zap\b/.test(tag))

    expect(zapBadges.length).toBeGreaterThan(0)
    for (const tag of zapBadges) {
      expect(tag).not.toMatch(/\bdot(?:\s|=|>)/)
      expect(tag).not.toMatch(/\bpulse(?:\s|=|>)/)
    }
  })

  it('IngredientsSection memakai breakpoint 2xl: (bukan xl:) untuk pelebaran kolom dan memformat skor komedogenik /5', () => {
    const code = stripJsCommentsKeepStrings(
      readRepo('src/components/admin/knowledge-base/IngredientsSection.tsx')
    )

    expect(code).toContain('2xl:max-w-[230px]')
    expect(code).toContain('2xl:max-w-[220px]')
    expect(code).not.toMatch(/\bxl:max-w-/)
    expect(code).toContain('{item.comedogenic_rating}/5')
    expect(code).toContain('useCallback')
  })

  it('AdminUsersTable memastikan helper formatDate menyertakan timeZone Asia/Jakarta', () => {
    const code = stripJsCommentsKeepStrings(readRepo('src/components/admin/users/AdminUsersTable.tsx'))
    const formatDateBlock = extractCssAtRuleBlock(code, /function\s+formatDate\s*\([^)]*\)(?:\s*:\s*[^{]+)?\{/)

    expect(formatDateBlock, 'Fungsi formatDate wajib ada di AdminUsersTable.tsx').not.toBeNull()

    const dateCalls = extractCallArguments(formatDateBlock ?? '', 'toLocaleDateString(')
    expect(dateCalls.length).toBeGreaterThanOrEqual(1)
    for (const args of dateCalls) {
      expect(args).toContain("'id-ID'")
      expect(args).toMatch(/timeZone\s*:\s*['"]Asia\/Jakarta['"]/)
    }
  })
})

describe('Batch 2.2 — Oxlint Zero Hook Warning & Zero Test Warning Guard', () => {
  it('menjamin npx oxlint --format=github src/ tests/ memiliki 0 react-hooks(exhaustive-deps) dan 0 warning di tests/', () => {
    const oxlintBin = path.join(ROOT_DIR, 'node_modules/.bin/oxlint')
    const result = spawnSync(oxlintBin, ['--format=github', 'src/', 'tests/'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    })

    expect(result.error).toBeUndefined()
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)

    const outputLines = `${result.stdout}\n${result.stderr}`
      .split(/\r?\n/)
      .filter((line) => line.length > 0)

    const exhaustiveDepsHits = outputLines.filter((line) => /exhaustive-deps/i.test(line))
    const testDirDiagnosticHits = outputLines.filter((line) =>
      /^::(?:warning|error)\s+file=tests\//.test(line)
    )

    expect(exhaustiveDepsHits).toEqual([])
    expect(testDirDiagnosticHits).toEqual([])
  })
})
