import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

function walkFiles(relDir: string, exts: string[], out: string[] = []): string[] {
  const absDir = path.join(ROOT_DIR, relDir)
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(relPath, exts, out)
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(relPath)
    }
  }
  return out
}

function countLines(content: string): number {
  if (content.length === 0) return 0
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length
}

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

describe('Repository Static Invariants & Regression Guards', () => {
  const srcFiles = walkFiles('src', ['.ts', '.tsx'])
  const edgeFiles = walkFiles('supabase/functions', ['.ts'])

  it('menjaga nol kebocoran service_role, dangerouslySetInnerHTML, dan window.alert di src/', () => {
    const serviceRoleHits: string[] = []
    const dangerousHtmlHits: string[] = []
    const windowAlertHits: string[] = []

    for (const relPath of srcFiles) {
      const text = readRepoFile(relPath)
      if (/SUPABASE_SERVICE_ROLE_KEY/.test(text)) serviceRoleHits.push(relPath)
      if (/dangerouslySetInnerHTML/.test(text)) dangerousHtmlHits.push(relPath)
      if (/\bwindow\.alert\s*\(/.test(text)) windowAlertHits.push(relPath)
    }

    expect(serviceRoleHits).toEqual([])
    expect(dangerousHtmlHits).toEqual([])
    expect(windowAlertHits).toEqual([])
  })

  it('menjaga nol simbol corsHeaders legacy di supabase/functions/', () => {
    const legacyCorsHits = edgeFiles.filter((relPath) => /\bcorsHeaders\b/.test(readRepoFile(relPath)))
    expect(legacyCorsHits).toEqual([])
  })

  it('menjaga nol anotasi any di src/ (di luar generated database.types.ts)', () => {
    const excluded = new Set(['src/types/database.types.ts'])
    const anyHits = srcFiles
      .filter((relPath) => !excluded.has(relPath))
      .filter((relPath) => /(:\s*any\b|\bas\s+any\b|<any>)/.test(readRepoFile(relPath)))

    expect(anyHits).toEqual([])
  })

  it('menjaga seluruh berkas produksi src/ & supabase/functions/ <= 300 baris (kecuali pengecualian resmi)', () => {
    const excludedSrc = new Set([
      'src/types/database.types.ts',
      'src/types/database.ts',
    ])

    const oversizedSrc = srcFiles
      .filter((relPath) => !excludedSrc.has(relPath))
      .map((relPath) => ({ relPath, lines: countLines(readRepoFile(relPath)) }))
      .filter((item) => item.lines > 300)

    const oversizedEdge = edgeFiles
      .map((relPath) => ({ relPath, lines: countLines(readRepoFile(relPath)) }))
      .filter((item) => item.lines > 300)

    expect(oversizedSrc).toEqual([])
    expect(oversizedEdge).toEqual([])
  })

  it('memastikan constraint DB Invarian 1 & 2 (Migration 081) dan lockdown RLS QA-01/02 (Migration 098) terpasang', () => {
    const mig081 = readRepoFile('supabase/migrations/20240001000081_db_invariant_hardening_and_ai_feedback.sql')
    expect(mig081).toContain("slug != 'face_validation' OR credit_cost = 0")
    expect(mig081).toContain("slug != 'universal_ai' OR is_active = true")

    const mig098 = readRepoFile('supabase/migrations/20240001000098_phase7a_post_refactor_rls_lockdown.sql')
    expect(mig098).toContain('public.is_super_admin()')
    expect(mig098).toContain('SET search_path = public, pg_temp')
  })

  it('mengunci aksesibilitas dialog pada 8 modal admin Handoff 027 (Radix Modal/ConfirmDialog atau ARIA literal)', () => {
    const stripComments = (src: string) =>
      src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

    const modalPrimitive = stripComments(readRepoFile('src/components/ui/Modal.tsx'))
    expect(modalPrimitive).toContain('@radix-ui/react-dialog')
    expect(modalPrimitive).toContain('Dialog.Root')
    expect(modalPrimitive).toContain('Dialog.Content')

    const confirmPrimitive = stripComments(readRepoFile('src/components/ui/ConfirmDialog.tsx'))
    expect(confirmPrimitive).toContain('@radix-ui/react-alert-dialog')
    expect(confirmPrimitive).toContain('AlertDialog.Root')
    expect(confirmPrimitive).toContain('AlertDialog.Content')

    const adminModals = [
      'src/components/admin/transactions/CreateManualPassModal.tsx',
      'src/components/admin/transactions/InvoiceDetailModal.tsx',
      'src/components/admin/users/ManageRoleModal.tsx',
      'src/components/admin/users/CsCustomerSummaryModal.tsx',
      'src/components/admin/brand-widgets/WidgetSkusModal.tsx',
      'src/components/admin/pricing/TierBulletsModal.tsx',
    ]

    const importsModalPrimitive = (src: string) =>
      /import\s*\{[^}]*\bModal\b[^}]*\}\s*from\s*['"]@\/components\/ui['"]/.test(src) &&
      /<Modal(?:\s|>)/.test(src)

    const importsConfirmPrimitive = (src: string) =>
      /import\s*\{[^}]*\bConfirmDialog\b[^}]*\}\s*from\s*['"]@\/components\/ui['"]/.test(src) &&
      /<ConfirmDialog(?:\s|>)/.test(src)

    const missingAria = adminModals.filter((relPath) => {
      const text = stripComments(readRepoFile(relPath))
      const hasLiteralAria = text.includes('role="dialog"') && text.includes('aria-modal="true"')
      return !hasLiteralAria && !importsModalPrimitive(text) && !importsConfirmPrimitive(text)
    })

    expect(missingAria).toEqual([])
  })

  it('mengizinkan domain QRIS Tripay pada CSP Cloudflare (_headers) & menjaga bucket privat face-images (Migration 099)', () => {
    const content = readRepoFile('public/_headers')
    const imgSrcLine = content.match(/img-src[^;]*/)?.[0] ?? ''
    expect(imgSrcLine).toContain('https://tripay.co.id')
    expect(imgSrcLine).toContain('https://*.tripay.co.id')

    const mig099 = readRepoFile('supabase/migrations/20240001000099_ensure_face_images_private_bucket.sql')
    expect(mig099).toContain("'face-images'")
    expect(mig099).toContain('public = false')
    expect(mig099).toContain('(storage.foldername(name))[1] = auth.uid()::text')
  })

  it('menjaga Landing Page bebas testimoni fiktif, klaim kontradiktif, dan klaim mutlak/medis terlarang (Handoff 013/064)', () => {
    const landingFiles = walkFiles('src/components/landing', ['.ts', '.tsx'])
    const forbiddenPattern =
      /Nadia Amanda|Tara Clarissa|Rania Putri|40\/100|50\/100|tanpa vonis|Cermin Alami 3 Detik|100% Aman|Etika Medis|check-in pagi dan malam/i
    const offending = landingFiles.filter((relPath) => forbiddenPattern.test(readRepoFile(relPath)))
    expect(offending).toEqual([])
  })

  it('menjaga kode runtime bebas literal model AI terlarang ADR 005 dan memvalidasi Migration 104', () => {
    const blockedModelPattern = /['"]gemini-(?:3\.6-flash|3\.8-flash|3\.1-flash-lite|3\.5-flash)['"]|['"]gpt-5\.4-nano['"]/
    const legacyPricingOnly = new Set(['supabase/functions/_shared/aiPricing.ts'])
    const runtimeFiles = [...srcFiles, ...edgeFiles].filter(
      (relPath) => !legacyPricingOnly.has(relPath)
    )

    const blockedHits = runtimeFiles.filter((relPath) =>
      blockedModelPattern.test(readRepoFile(relPath))
    )
    expect(blockedHits).toEqual([])

    const mig104 = readRepoFile(
      'supabase/migrations/20240001000104_disable_legacy_bleed_and_age_gate.sql'
    )
    expect(mig104).toContain("'gemini-2.5-flash-lite'")
    expect(mig104).toContain('confirm_age_verification_18_plus')
  })

  it('mengizinkan domain Cloudflare Turnstile di CSP script-src, frame-src, dan connect-src sambil menjaga frame-ancestors none', () => {
    const content = readRepoFile('public/_headers')
    const scriptSrc = content.match(/script-src[^;]*/)?.[0] ?? ''
    const connectSrc = content.match(/connect-src[^;]*/)?.[0] ?? ''
    const frameSrc = content.match(/frame-src[^;]*/)?.[0] ?? ''
    const frameAncestors = content.match(/frame-ancestors[^;]*/)?.[0] ?? ''

    expect(scriptSrc).toContain('https://challenges.cloudflare.com')
    expect(connectSrc).toContain('https://challenges.cloudflare.com')
    expect(frameSrc).toContain('https://challenges.cloudflare.com')
    expect(frameAncestors).toContain("'none'")
  })

  it('menjaga CORS admin.skincluv.com, isolasi ConsumerSubRouter dari AdminRoute/DesignSystemPage, dan Migration 101', () => {
    const corsFile = readRepoFile('supabase/functions/_shared/cors.ts')
    expect(corsFile).toContain("'https://admin.skincluv.com'")

    const consumerRouter = readRepoFile('src/routes/ConsumerSubRouter.tsx')
    expect(consumerRouter).not.toMatch(/import\s+AdminRoute\b/)
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/pages/DesignSystemPage.tsx'))).toBe(false)
    expect(consumerRouter).not.toContain('DesignSystemPage')

    const mig101 = readRepoFile(
      'supabase/migrations/20240001000101_batch_a_security_consent_and_ai_tuning.sql'
    )
    expect(mig101).toContain('chatbot_scan_master_consent')
    expect(mig101).toContain('profiles_insert_own')
    expect(mig101).toContain('DROP POLICY IF EXISTS "profiles_admin_update"')
    expect(mig101).toContain('FOR SELECT TO authenticated')
    expect(mig101).toContain('revoke_refunded_tripay_subscription')
  })

  it('menjaga kebersihan Tahap 2: nol file CSS legacy di src/, hanya src/index.css, dan _shared/http.ts dipakai bersama', () => {
    for (const removed of [
      'src/styles/auth.css',
      'src/components/ui/SkinRegionCropper.tsx',
      'src/styles/public/index.css',
      'src/styles/cluv/app/dashboard.css',
      'src/styles',
    ]) {
      expect(fs.existsSync(path.join(ROOT_DIR, removed))).toBe(false)
    }

    expect(walkFiles('src', ['.css'])).toEqual(['src/index.css'])

    const indexCss = readRepoFile('src/index.css')
    expect(indexCss).not.toContain('./styles/public/index.css')
    expect(indexCss).not.toContain('@layer legacy')
    expect(countLines(indexCss)).toBeLessThan(150)

    for (const fnFile of [
      'supabase/functions/admin-set-api-key/index.ts',
      'supabase/functions/admin-system-health/index.ts',
      'supabase/functions/tripay-check-status/index.ts',
      'supabase/functions/tripay-invoice/index.ts',
      'supabase/functions/check-script-compliance/index.ts',
    ]) {
      expect(readRepoFile(fnFile)).toContain('../_shared/http.ts')
    }

    for (const removed of [
      'supabase/functions/invoke-ai',
      'supabase/functions/_shared/searchProvider.ts',
      'supabase/functions/_shared/searchQuery.ts',
      'supabase/functions/_shared/geminiGrounding.ts',
      'supabase/functions/_shared/aiStreamProviders.ts',
      'supabase/functions/_shared/geminiStream.ts',
      'android',
      'capacitor.config.ts',
      '.github/workflows/build-apk.yml',
      'FACE_VALIDATION_ARCHITECTURE.md',
      'ANTIGRAVITY_RESET_PROMPT.md',
    ]) {
      expect(fs.existsSync(path.join(ROOT_DIR, removed)), `${removed} wajib terhapus`).toBe(false)
    }
  })

  it('mencegah undefined identifier di seluruh Edge Functions Deno (oxlint no-undef)', () => {
    const allowedGlobals = new Set([
      'Deno',
      'EdgeRuntime',
      'DOMException',
      'console',
      'fetch',
      'Request',
      'Response',
      'Headers',
      'URL',
      'URLSearchParams',
      'TextEncoder',
      'TextDecoder',
      'ReadableStream',
      'AbortController',
      'AbortSignal',
      'crypto',
      'setTimeout',
      'clearTimeout',
      'performance',
      'atob',
      'btoa',
      'FormData',
      'Blob',
      'File',
    ])

    const res = spawnSync(
      'npx',
      ['oxlint', '-D', 'no-undef', '--format', 'json', 'supabase/functions/'],
      {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        shell: process.platform === 'win32',
      }
    )

    expect(res.error).toBeUndefined()
    expect(res.stdout.trim().length).toBeGreaterThan(0)

    const parsed = JSON.parse(res.stdout) as {
      diagnostics?: Array<{
        message?: string
        filename?: string
        labels?: Array<{ span?: { line?: number } }>
      }>
      number_of_files?: number
    }

    expect(Array.isArray(parsed.diagnostics)).toBe(true)
    expect(parsed.number_of_files ?? 0).toBeGreaterThanOrEqual(edgeFiles.length)

    const unknowns: string[] = []
    for (const diag of parsed.diagnostics ?? []) {
      const match = diag.message?.match(/'([^']+)' is not defined/)
      if (!match) continue
      const ident = match[1]
      if (allowedGlobals.has(ident)) continue
      const line = diag.labels?.[0]?.span?.line
      const location = line !== undefined ? `${diag.filename}:${line}` : (diag.filename ?? 'unknown')
      unknowns.push(`${location} -> ${ident}`)
    }

    expect(unknowns).toEqual([])
  })
})
