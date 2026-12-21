import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import {
  calcDelta,
  computeMacroFinancials,
} from '@/components/admin/financials/financialCalculations'
import type { AdminFinancialSummary } from '@/components/admin/financials/types'
import {
  buildModelParametersPayload,
  isZeroThinkingLockedFeature,
} from '@/components/admin/models/modelPresets'
import {
  isLockedInvariantFeature,
  LOCKED_INVARIANT_SLUGS,
} from '@/components/admin/pricing/types'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

function readRepo(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function stripJsComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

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

function extractStringArray(source: string, pattern: RegExp): string[] {
  const match = source.match(pattern)
  if (!match) return []
  return Array.from(match[1].matchAll(/['"]([^'"]+)['"]/g), (m) => m[1])
}

describe('Phase C — Admin 5-Menu Rebuild (ADR 003)', () => {
  describe('calcDelta & Dual-Track Macro Financials (Invarian 17)', () => {
    it('menangani prev null, prev nol (termasuk curr negatif -187), prev negatif, dan prev positif secara akurat', () => {
      // Null previous -> null
      expect(calcDelta(0, null)).toBeNull()
      expect(calcDelta(100, null)).toBeNull()
      expect(calcDelta(-187, null)).toBeNull()

      // Prev = 0 (3-value boundary around 0)
      expect(calcDelta(0, 0)).toEqual({ pct: 0, text: '0%', direction: 'flat' })
      expect(calcDelta(100, 0)).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(calcDelta(-187, 0)).toEqual({ pct: -100, text: '-100%', direction: 'down' })
      expect(calcDelta(0.01, 0)).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(calcDelta(-0.01, 0)).toEqual({ pct: -100, text: '-100%', direction: 'down' })

      // Prev negatif wajib membagi dengan Math.abs(prev) agar arah tidak terbalik
      expect(calcDelta(-50, -100)).toEqual({ pct: 50, text: '+50.0%', direction: 'up' })
      expect(calcDelta(-200, -100)).toEqual({ pct: -100, text: '-100.0%', direction: 'down' })
      expect(calcDelta(-100, -100)).toEqual({ pct: 0, text: '0.0%', direction: 'flat' })
      expect(calcDelta(0, -100)).toEqual({ pct: 100, text: '+100.0%', direction: 'up' })
      expect(calcDelta(50, -100)).toEqual({ pct: 150, text: '+150.0%', direction: 'up' })

      // Prev positif standar
      expect(calcDelta(125, 100)).toEqual({ pct: 25, text: '+25.0%', direction: 'up' })
      expect(calcDelta(75, 100)).toEqual({ pct: -25, text: '-25.0%', direction: 'down' })
      expect(calcDelta(100, 100)).toEqual({ pct: 0, text: '0.0%', direction: 'flat' })
      expect(calcDelta(0, 100)).toEqual({ pct: -100, text: '-100.0%', direction: 'down' })
      expect(calcDelta(-50, 100)).toEqual({ pct: -150, text: '-150.0%', direction: 'down' })
    })

    it('menghitung grossProfitIdr berbasis akrual (cost_usd * wac_rate_idr), bukan cash deposit, dan mempropagasi deltaProfit -100%', () => {
      const summary: AdminFinancialSummary = {
        wac_rate_idr: 16_000,
        wac_rate_source: 'deposits',
        current: {
          revenue_idr: 1_000_000,
          paid_invoices_count: 10,
          cost_usd: 10,
          total_calls: 100,
          total_tokens: 50_000,
          input_tokens: 30_000,
          output_tokens: 20_000,
          deposit_paid_idr: 5_000_000,
          deposit_credited_usd: 300,
          deposit_credited_tokens: 0,
          deposits_count: 2,
        },
        previous: {
          revenue_idr: 160_000,
          paid_invoices_count: 2,
          cost_usd: 10,
          total_calls: 50,
          total_tokens: 25_000,
          input_tokens: 15_000,
          output_tokens: 10_000,
          deposit_paid_idr: 0,
          deposit_credited_usd: 0,
          deposit_credited_tokens: 0,
          deposits_count: 0,
        },
        feature_breakdown: [],
        provider_runway: [],
        daily_series: [],
      }

      const macro = computeMacroFinancials(summary, 30)
      // COGS = 10 * 16_000 = 160_000 -> Laba kotor = 840_000 (bukan 1_000_000 - 5_000_000)
      expect(macro.totalCostIdr).toBe(160_000)
      expect(macro.grossProfitIdr).toBe(840_000)
      expect(macro.grossMarginPercent).toBe(84)
      expect(macro.prevGrossProfitIdr).toBe(0)
      expect(macro.deltaProfit).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(macro.deltaDeposits).toEqual({ pct: 100, text: '+100%', direction: 'up' })

      // Skenario rugi saat periode sebelumnya tepat impas (prevGrossProfitIdr = 0, curr = -187)
      const lossMacro = computeMacroFinancials(
        {
          ...summary,
          current: { ...summary.current, revenue_idr: 159_813, cost_usd: 10 },
        },
        30
      )
      expect(lossMacro.grossProfitIdr).toBe(-187)
      expect(lossMacro.deltaProfit).toEqual({ pct: -100, text: '-100%', direction: 'down' })
    })
  })

  describe('RBAC Per-Tab & Route Isolation (Invarian 16)', () => {
    const subRouter = stripJsComments(readRepo('src/routes/AdminSubRouter.tsx'))
    const adminRoute = stripJsComments(readRepo('src/components/admin/AdminRoute.tsx'))
    const productsPage = stripJsComments(readRepo('src/pages/admin/AdminProductsPage.tsx'))
    const settingsPage = stripJsComments(readRepo('src/pages/admin/AdminSettingsPage.tsx'))

    it('mengunci allowlist rute AdminSubRouter.tsx dan ROLE_GROUP_MAP AdminRoute.tsx', () => {
      const productsAllowed = extractStringArray(
        subRouter,
        /const\s+PRODUCTS_ALLOWED_ROLES\s*=\s*\[([\s\S]*?)\]\s*as const/
      )
      expect(productsAllowed).toEqual(['super_admin', 'admin', 'tech_lead', 'clinical_reviewer'])
      expect(productsAllowed).not.toContain('support_agent')
      expect(productsAllowed).not.toContain('business_lead')

      const settingsAllowed = extractStringArray(
        subRouter,
        /const\s+SETTINGS_ALLOWED_ROLES\s*=\s*\[([\s\S]*?)\]\s*as const/
      )
      expect(settingsAllowed).toEqual([
        'super_admin',
        'admin',
        'tech_lead',
        'business_lead',
        'support_agent',
      ])
      expect(settingsAllowed).not.toContain('clinical_reviewer')

      // Pastikan setiap path dilindungi guard yang tepat dan unauthorizedRedirectTo="/admin"
      expect(subRouter).toMatch(
        /<AdminRoute\s+roleGroup="users"\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="users"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute\s+roleGroup="business"\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="transactions"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute\s+allowedRoles=\{PRODUCTS_ALLOWED_ROLES\}\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="products"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute\s+allowedRoles=\{SETTINGS_ALLOWED_ROLES\}\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="settings"/
      )

      const roleGroupBlock = adminRoute.match(/const\s+ROLE_GROUP_MAP\s*=\s*\{([\s\S]*?)\}\s*as const/)?.[1] ?? ''
      expect(extractStringArray(roleGroupBlock, /business\s*:\s*\[([^\]]+)\]/)).toEqual([
        'super_admin',
        'admin',
        'business_lead',
      ])
      expect(extractStringArray(roleGroupBlock, /users\s*:\s*\[([^\]]+)\]/)).toEqual([
        'super_admin',
        'admin',
        'business_lead',
        'support_agent',
      ])
      expect(extractStringArray(roleGroupBlock, /config\s*:\s*\[([^\]]+)\]/)).toEqual([
        'super_admin',
        'admin',
        'tech_lead',
      ])
      expect(extractStringArray(roleGroupBlock, /ai_hub\s*:\s*\[([^\]]+)\]/)).toEqual([
        'super_admin',
        'admin',
        'tech_lead',
        'clinical_reviewer',
      ])

      // Legacy admin fallback hanya aktif saat userRoles benar-benar kosong
      expect(adminRoute).toContain('const isLegacyAdminFallback = userRoles.length === 0 && isAdmin')
    })

    it('memastikan isolasi mount panel per-tab di AdminSettingsPage (support_agent, business_lead, tech_lead)', () => {
      // Oracle peran untuk daftar tab Settings
      const deriveSettingsTabs = (roles: string[], isAdmin: boolean) => {
        const p = getAdminPermissions(roles, isAdmin)
        const tabs: Array<'model' | 'prompt' | 'pesan-cs'> = []
        if (p.canSeeConfig) tabs.push('model', 'prompt')
        if (p.canSeeUsers) tabs.push('pesan-cs')
        return tabs
      }

      // support_agent bahkan dengan isAdmin=true hanya mendapat pesan-cs
      expect(deriveSettingsTabs(['support_agent'], true)).toEqual(['pesan-cs'])
      expect(resolveAllowedAdminTab('model', deriveSettingsTabs(['support_agent'], true), 'pesan-cs')).toBe(
        'pesan-cs'
      )
      expect(resolveAllowedAdminTab('prompt', deriveSettingsTabs(['support_agent'], true), 'pesan-cs')).toBe(
        'pesan-cs'
      )

      // business_lead tidak melihat model/prompt
      expect(deriveSettingsTabs(['business_lead'], false)).toEqual(['pesan-cs'])
      expect(resolveAllowedAdminTab('model', deriveSettingsTabs(['business_lead'], false), 'pesan-cs')).toBe(
        'pesan-cs'
      )

      // tech_lead tidak melihat pesan-cs
      expect(deriveSettingsTabs(['tech_lead'], false)).toEqual(['model', 'prompt'])
      expect(resolveAllowedAdminTab('pesan-cs', deriveSettingsTabs(['tech_lead'], false), 'model')).toBe(
        'model'
      )

      // clinical_reviewer tidak mendapat tab apa pun
      expect(deriveSettingsTabs(['clinical_reviewer'], false)).toEqual([])

      // Verifikasi guard struktural & mounting bersyarat langsung pada kode halaman
      expect(settingsPage).toContain('if (permissions.canSeeConfig)')
      expect(settingsPage).toContain('if (permissions.canSeeUsers)')
      expect(settingsPage).toContain('if (!allowedTabs.includes(nextTab)) return')
      expect(settingsPage).toContain('if (tabItems.length === 0) return null')

      // Cabang tab tunggal (support_agent / business_lead) HANYA me-mount AdminContactInboxPanel
      const singleBranch = settingsPage.match(/tabItems\.length\s*===\s*1\s*\?([\s\S]*?):\s*\(/)?.[1] ?? ''
      expect(singleBranch).toContain("activeTab === 'pesan-cs' && permissions.canSeeUsers")
      expect(singleBranch).toContain('<AdminContactInboxPanel')
      expect(singleBranch).not.toContain('AdminModelsPanel')
      expect(singleBranch).not.toContain('AdminPromptsPanel')

      // Setiap render site AdminModelsPanel / AdminPromptsPanel / AdminContactInboxPanel wajib dijaga izin & activeTab
      expect(settingsPage.match(/<AdminModelsPanel/g)).toHaveLength(1)
      expect(settingsPage.match(/<AdminPromptsPanel/g)).toHaveLength(1)
      expect(settingsPage.match(/<AdminContactInboxPanel/g)).toHaveLength(2)
      expect(settingsPage).toContain("{activeTab === 'model' && <AdminModelsPanel />}")
      expect(settingsPage).toContain("{activeTab === 'prompt' && <AdminPromptsPanel />}")
      expect(settingsPage).toContain("{activeTab === 'pesan-cs' && <AdminContactInboxPanel />}")
    })

    it('memastikan isolasi mount panel per-tab di AdminProductsPage (clinical_reviewer hanya bahan)', () => {
      const deriveProductsTabs = (roles: string[], isAdmin: boolean) => {
        const p = getAdminPermissions(roles, isAdmin)
        const tabs: Array<'produk' | 'bahan'> = []
        if (p.canSeeConfig) tabs.push('produk')
        if (p.canSeeAiBrain) tabs.push('bahan')
        return tabs
      }

      // clinical_reviewer hanya mendapat bahan, bahkan bila URL memaksa ?tab=produk
      expect(deriveProductsTabs(['clinical_reviewer'], false)).toEqual(['bahan'])
      expect(resolveAllowedAdminTab('produk', deriveProductsTabs(['clinical_reviewer'], false), 'bahan')).toBe(
        'bahan'
      )
      expect(deriveProductsTabs(['support_agent'], true)).toEqual([])
      expect(deriveProductsTabs(['business_lead'], false)).toEqual([])
      expect(deriveProductsTabs(['tech_lead'], false)).toEqual(['produk', 'bahan'])
      expect(deriveProductsTabs(['super_admin'], true)).toEqual(['produk', 'bahan'])

      expect(productsPage).toContain('if (permissions.canSeeConfig)')
      expect(productsPage).toContain('if (permissions.canSeeAiBrain)')
      expect(productsPage).toContain('if (!allowedTabs.includes(nextTab)) return')
      expect(productsPage).toContain('if (tabItems.length === 0) return null')

      // Cabang tunggal menjaga kedua kemungkinan dengan guard izin eksplisit
      const singleBranch = productsPage.match(/tabItems\.length\s*===\s*1\s*\?([\s\S]*?):\s*\(/)?.[1] ?? ''
      expect(singleBranch).toContain("activeTab === 'produk' && permissions.canSeeConfig")
      expect(singleBranch).toContain('permissions.canSeeAiBrain')
      expect(singleBranch).toContain('<AdminKnowledgeBasePanel')

      expect(productsPage.match(/<AdminProductsPanel/g)).toHaveLength(2)
      expect(productsPage.match(/<AdminKnowledgeBasePanel/g)).toHaveLength(2)
      expect(productsPage).toContain("{activeTab === 'produk' && <AdminProductsPanel />}")
      expect(productsPage).toContain("{activeTab === 'bahan' && <AdminKnowledgeBasePanel />}")
    })
  })

  describe('Pemangkasan 8 Halaman, Redirect & Kebersihan CSS', () => {
    it('menjaga src/pages/admin/ berisi tepat 5 halaman inti dan seluruh berkas yatim telah terhapus tanpa stale refs', () => {
      const adminPages = fs.readdirSync(path.join(ROOT_DIR, 'src/pages/admin')).sort()
      expect(adminPages).toEqual([
        'AdminDashboardPage.tsx',
        'AdminProductsPage.tsx',
        'AdminSettingsPage.tsx',
        'AdminTransactionsPage.tsx',
        'AdminUsersPage.tsx',
      ])

      const deletedFiles = [
        // 8 halaman rumit
        'src/pages/admin/AdminMissionsPage.tsx',
        'src/pages/admin/AdminHandbookPage.tsx',
        'src/pages/admin/AdminProductFormulasPage.tsx',
        'src/pages/admin/AdminLogsPage.tsx',
        'src/pages/admin/AdminMarketIntelligencePage.tsx',
        'src/pages/admin/AdminAuditLogsPage.tsx',
        'src/pages/admin/AdminSystemHealthPage.tsx',
        'src/pages/admin/AdminTrainingDatasetsPage.tsx',
        // 6 wrapper halaman lama
        'src/pages/admin/AdminPricingPage.tsx',
        'src/pages/admin/AdminFinancialsPage.tsx',
        'src/pages/admin/AdminKnowledgeBasePage.tsx',
        'src/pages/admin/AdminModelsPage.tsx',
        'src/pages/admin/AdminPromptsPage.tsx',
        'src/pages/admin/AdminContactInboxPage.tsx',
        // Overview lama & 4 UI health yatim
        'src/components/admin/dashboard/adminOverviewSections.ts',
        'src/components/admin/dashboard/AdminOverviewSection.tsx',
        'src/components/admin/health/HealthDiagnosticStream.tsx',
        'src/components/admin/health/HealthOverallBanner.tsx',
        'src/components/admin/health/HealthServiceGrid.tsx',
        'src/components/admin/health/HealthTelemetryGrid.tsx',
        // 8 hook yatim
        'src/hooks/useAdminMissions.ts',
        'src/hooks/useAdminHandbook.ts',
        'src/hooks/useAdminProductFormulas.ts',
        'src/hooks/useAdminLogs.ts',
        'src/hooks/useAdminMarketIntelligence.ts',
        'src/hooks/useAdminAuditLogs.ts',
        'src/hooks/useAdminSystemHealth.ts',
        'src/hooks/useAdminTrainingDatasets.ts',
        // 7 folder komponen yatim
        'src/components/admin/missions',
        'src/components/admin/handbook',
        'src/components/admin/formulas',
        'src/components/admin/ai-logs',
        'src/components/admin/market-intelligence',
        'src/components/admin/audit',
        'src/components/admin/training-datasets',
        // 8 CSS yatim
        'src/styles/admin-missions.css',
        'src/styles/admin-handbook.css',
        'src/styles/admin-product-formulas.css',
        'src/styles/admin-logs.css',
        'src/styles/admin-market-intelligence.css',
        'src/styles/admin-audit-logs.css',
        'src/styles/admin-system-health.css',
        'src/styles/admin-training-datasets.css',
      ]

      const stillExisting = deletedFiles.filter((rel) => fs.existsSync(path.join(ROOT_DIR, rel)))
      expect(stillExisting).toEqual([])

      // File inti yang WAJIB dipertahankan utuh
      const keptFiles = [
        'src/components/admin/health/systemHealthService.ts',
        'src/components/admin/health/types.ts',
        'src/hooks/useAdminDashboardSummary.ts',
      ]
      for (const rel of keptFiles) {
        expect(fs.existsSync(path.join(ROOT_DIR, rel))).toBe(true)
      }
      expect(readRepo('src/components/admin/health/systemHealthService.ts')).toContain(
        'export async function invokeSystemHealthProbe'
      )
      expect(readRepo('src/hooks/useAdminDashboardSummary.ts')).toContain(
        'export function useAdminDashboardSummary'
      )

      // 0 stale references di seluruh src/
      const staleSymbols = [
        'ADVANCED_ADMIN_NAV_ITEMS',
        'isAdvancedAdminRoute',
        'LEGACY_ADVANCED_PREFIXES',
        'AdminMissionsPage',
        'AdminHandbookPage',
        'AdminProductFormulasPage',
        'AdminLogsPage',
        'AdminMarketIntelligencePage',
        'AdminAuditLogsPage',
        'AdminSystemHealthPage',
        'AdminTrainingDatasetsPage',
        'AdminPricingPage',
        'AdminFinancialsPage',
        'AdminKnowledgeBasePage',
        'AdminModelsPage',
        'AdminPromptsPage',
        'AdminContactInboxPage',
        'adminOverviewSections',
        'AdminOverviewSection',
        'HealthDiagnosticStream',
        'HealthOverallBanner',
        'HealthServiceGrid',
        'HealthTelemetryGrid',
        'useAdminMissions',
        'useAdminHandbook',
        'useAdminProductFormulas',
        'useAdminLogs',
        'useAdminMarketIntelligence',
        'useAdminAuditLogs',
        'useAdminSystemHealth',
        'useAdminTrainingDatasets',
        'admin-missions.css',
        'admin-handbook.css',
        'admin-product-formulas.css',
        'admin-logs.css',
        'admin-market-intelligence.css',
        'admin-audit-logs.css',
        'admin-system-health.css',
        'admin-training-datasets.css',
      ]

      const allSrcFiles = walkFiles('src', ['.ts', '.tsx', '.css'])
      const staleHits: string[] = []
      for (const rel of allSrcFiles) {
        const text = readRepo(rel)
        for (const sym of staleSymbols) {
          if (text.includes(sym)) staleHits.push(`${rel} -> ${sym}`)
        }
      }
      expect(staleHits).toEqual([])
    })

    it('memverifikasi seluruh redirect <Navigate replace /> di AdminSubRouter.tsx dan nol tautan mati di Dashboard', () => {
      const router = stripJsComments(readRepo('src/routes/AdminSubRouter.tsx'))
      const expectedRedirects: Array<[string, string]> = [
        ['pricing', '/admin/transactions?tab=paket'],
        ['financials', '/admin/transactions?tab=biaya-ai'],
        ['knowledge/ingredients', '/admin/products?tab=bahan'],
        ['knowledge-base', '/admin/products?tab=bahan'],
        ['models', '/admin/settings?tab=model'],
        ['prompts', '/admin/settings?tab=prompt'],
        ['inbox', '/admin/settings?tab=pesan-cs'],
        ['missions', '/admin'],
        ['knowledge/handbook', '/admin'],
        ['handbook', '/admin'],
        ['knowledge/formulas', '/admin'],
        ['product-formulas', '/admin'],
        ['logs', '/admin'],
        ['market-intelligence', '/admin'],
        ['audit-logs', '/admin'],
        ['system-health', '/admin'],
        ['training/datasets', '/admin'],
        ['*', '/admin'],
      ]

      for (const [fromPath, toTarget] of expectedRedirects) {
        const escapedFrom = fromPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const escapedTo = toTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const re = new RegExp(
          `<Route\\s+path="${escapedFrom}"\\s+element=\\{<Navigate\\s+to="${escapedTo}"\\s+replace\\s*/>\\}\\s*/>`
        )
        expect(router, `Missing redirect ${fromPath} -> ${toTarget}`).toMatch(re)
      }

      const kpiGrid = readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx')
      const dashboard = readRepo('src/pages/admin/AdminDashboardPage.tsx')
      for (const deadRoute of ['/admin/system-health', '/admin/knowledge/handbook', '/admin/missions']) {
        expect(kpiGrid).not.toContain(deadRoute)
        expect(dashboard).not.toContain(deadRoute)
      }
    })

    it('menjaga kebersihan admin-responsive.css, admin-products.css, admin-financials.css, dan seluruh src/styles/admin-*.css', () => {
      const responsiveCssRaw = readRepo('src/components/admin/admin-responsive.css')
      const responsiveCss = stripCssComments(responsiveCssRaw)

      expect(responsiveCss.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([])
      expect(responsiveCss.match(/rgba?\s*\(/gi) ?? []).toEqual([])
      expect(responsiveCss.match(/transition\s*:\s*all\b/gi) ?? []).toEqual([])
      expect(responsiveCss).toContain('font-family: var(--cluv-font-admin);')
      expect(responsiveCss).toMatch(/\.cluv-stat-value[\s\S]*?font-variant-numeric:\s*tabular-nums/)
      expect(responsiveCss).toMatch(
        /\.admin-page-container\s*\{[^}]*margin-left:\s*0;[^}]*margin-right:\s*auto;/
      )
      expect(responsiveCss).toContain('@media (prefers-reduced-motion: reduce)')
      expect(responsiveCss).not.toContain('.admin-modal-overlay')
      expect(responsiveCss).not.toContain('.admin-modal-card')

      const tokensCss = stripCssComments(readRepo('src/styles/cluv/tokens.css'))
      expect(tokensCss).toMatch(/--cluv-font-admin\s*:[^;]*'Inter'/)

      // Fix bug filter toolbar /admin/products
      const productsCss = stripCssComments(readRepo('src/styles/admin-products.css'))
      const desktopToolbarBlock =
        productsCss.match(/^\.ap-toolbar-card\s*\{([^}]*)\}/m)?.[1] ?? ''
      expect(desktopToolbarBlock).toContain('flex-direction: row;')
      expect(productsCss).toMatch(
        /@media\s*\(max-width:\s*768px\)\s*\{[\s\S]*?\.ap-search-wrap\s*\{[^}]*flex:\s*none;[^}]*width:\s*100%;[^}]*min-width:\s*0;/
      )

      // P1-01: Grid KPI financials anti-tabrakan (default 2x2, >=1440px 4 col, <=640px 1 col) + flex-wrap & focus-visible
      const finCss = stripCssComments(readRepo('src/styles/admin-financials.css'))
      const defaultFinKpiGrid = finCss.match(/^\.fin-kpi-grid\s*\{([^}]*)\}/m)?.[1] ?? ''
      expect(defaultFinKpiGrid).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))')
      expect(finCss).toMatch(
        /@media\s*\(min-width:\s*1440px\)\s*\{[\s\S]*?\.fin-kpi-grid\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/
      )
      expect(finCss).toMatch(
        /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.fin-kpi-grid\s*\{[^}]*grid-template-columns:\s*1fr;/
      )
      const finKpiTop = finCss.match(/^\.fin-kpi-top\s*\{([^}]*)\}/m)?.[1] ?? ''
      expect(finKpiTop).toContain('flex-wrap: wrap;')
      expect(finCss).toMatch(/\.fin-date-input:focus-visible\s*\{[^}]*outline:\s*2px\s+solid/)

      // Nol #hex/rgba() & nol transition: all di seluruh src/styles/admin-*.css
      const adminCssFiles = fs
        .readdirSync(path.join(ROOT_DIR, 'src/styles'))
        .filter((f) => f.startsWith('admin-') && f.endsWith('.css'))
        .map((f) => `src/styles/${f}`)
      expect(adminCssFiles.length).toBeGreaterThanOrEqual(8)

      const violations: string[] = []
      for (const rel of adminCssFiles) {
        const clean = stripCssComments(readRepo(rel))
        if (/#[0-9a-fA-F]{3,8}\b/.test(clean)) violations.push(`${rel}: #hex`)
        if (/rgba?\s*\(/i.test(clean)) violations.push(`${rel}: rgb/rgba`)
        if (/transition\s*:\s*all\b/i.test(clean)) violations.push(`${rel}: transition: all`)
      }
      expect(violations).toEqual([])
    })
  })

  describe('Aksesibilitas, Anti-Jargon & Invarian 1/2/3/6/16/17/18/23', () => {
    it('menjaga seluruh berkas admin <= 300 baris, 0 anotasi any, 0 <div onClick> di AdminLayout, 0 slug mentah & 0 jargon', () => {
      const adminTsFiles = [
        ...walkFiles('src/pages/admin', ['.ts', '.tsx']),
        ...walkFiles('src/components/admin', ['.ts', '.tsx']),
        ...fs
          .readdirSync(path.join(ROOT_DIR, 'src/hooks'))
          .filter((f) => f.startsWith('useAdmin') && f.endsWith('.ts'))
          .map((f) => `src/hooks/${f}`),
        'src/routes/AdminSubRouter.tsx',
      ]

      const oversized = adminTsFiles
        .map((rel) => ({ rel, lines: countLines(readRepo(rel)) }))
        .filter((item) => item.lines > 300)
      expect(oversized).toEqual([])

      const anyHits = adminTsFiles.filter((rel) =>
        /(:\s*any\b|\bas\s+any\b|<any>)/.test(stripJsComments(readRepo(rel)))
      )
      expect(anyHits).toEqual([])

      // AdminLayout: 0 <div onClick>, ADR 004 Radix Sheet mobile drawer + useOverlayBackClose via shadcn/sheet.tsx
      const layout = stripJsComments(readRepo('src/components/admin/AdminLayout.tsx'))
      const shadcnSheet = stripJsComments(readRepo('src/components/ui/shadcn/sheet.tsx'))
      expect(layout).not.toMatch(/<div[^>]*onClick/)
      expect(layout).toContain('<Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>')
      expect(layout).toContain('side="left"')
      expect(layout).toContain('isOpen={isMobileOpen}')
      expect(layout).toContain('onBackClose={closeDrawer}')
      expect(layout).toContain('<SheetTitle className="sr-only">')
      expect(shadcnSheet).toContain('useOverlayBackClose')

      // AdminDashboardPage: 0 slug mentah "unconfigured", label manusiawi lengkap, 0 panel 12 modul
      const dashboard = stripJsComments(readRepo('src/pages/admin/AdminDashboardPage.tsx'))
      expect(dashboard).not.toMatch(/unconfigured/i)
      expect(dashboard).not.toContain('12 modul lanjutan')
      for (const label of ['Aktif', 'Terbatas', 'Gangguan', 'Mengecek', 'Belum Diatur']) {
        expect(dashboard).toContain(label)
      }

      // ModelConfigForm: 0 literal backtick pada seed / top_p
      const modelForm = readRepo('src/components/admin/models/ModelConfigForm.tsx')
      expect(modelForm).not.toMatch(/`seed`|`top_p`/)
      expect(modelForm).toContain('(seed, top_p, skema JSON)')

      // ProductEditorModal: 0 literal backtick pada https://
      const productModal = readRepo('src/components/admin/products/ProductEditorModal.tsx')
      expect(productModal).not.toContain('`https://`')

      // 0 kebocoran jargon Invarian/RFC atau istilah legacy "Koin" di UI admin (Invarian 23)
      const adminUiFiles = [
        ...walkFiles('src/pages/admin', ['.ts', '.tsx']),
        ...walkFiles('src/components/admin', ['.ts', '.tsx']),
      ]
      const jargonHits: string[] = []
      const legacyKoinHits: string[] = []
      for (const rel of adminUiFiles) {
        const clean = stripJsComments(readRepo(rel))
        if (/\bInvarian\s+\d+|\bRFC\s+01\d\b/i.test(clean)) jargonHits.push(rel)
        if (/\bKoin\b/.test(clean)) legacyKoinHits.push(rel)
      }
      expect(jargonHits).toEqual([])
      expect(legacyKoinHits).toEqual([])
    })

    it('menjaga Invarian 1, 2, 3, 6, 16, dan 18 pada logika admin & edge function', () => {
      // Invarian 1 & 2: universal_ai & face_validation terkunci
      expect(LOCKED_INVARIANT_SLUGS).toEqual(['face_validation', 'universal_ai'])
      expect(isLockedInvariantFeature('universal_ai')).toBe(true)
      expect(isLockedInvariantFeature('face_validation')).toBe(true)
      expect(isLockedInvariantFeature('face_analysis')).toBe(false)
      expect(isLockedInvariantFeature('ingredient_scan')).toBe(false)

      const modelsSvc = readRepo('src/components/admin/models/modelsService.ts')
      expect(modelsSvc).toContain("featureSlug === 'universal_ai'")

      // Invarian 3: thinking_budget terkunci 0 untuk face_validation & ingredient_scan, di-omit untuk face_analysis
      expect(isZeroThinkingLockedFeature('face_validation')).toBe(true)
      expect(isZeroThinkingLockedFeature('ingredient_scan')).toBe(true)
      expect(isZeroThinkingLockedFeature('face_analysis')).toBe(false)

      const lockedPayload = buildModelParametersPayload(
        'google',
        'face_validation',
        {
          featureId: 'f1',
          provider: 'google',
          modelName: 'gemini-3.1-flash-lite',
          secretName: 'gemini_api_key',
          secretValue: '',
          thinkingBudget: '2048',
          temperature: '0.1',
          maxTokens: '250',
        },
        {}
      )
      expect(lockedPayload.ok).toBe(true)
      if (lockedPayload.ok) {
        expect(lockedPayload.parameters.thinking_budget).toBe(0)
      }

      const ingredientPayload = buildModelParametersPayload(
        'google',
        'ingredient_scan',
        {
          featureId: 'f2',
          provider: 'google',
          modelName: 'gemini-3.5-flash-lite',
          secretName: 'gemini_api_key',
          secretValue: '',
          thinkingBudget: '',
          temperature: '0.3',
          maxTokens: '4096',
        },
        {}
      )
      expect(ingredientPayload.ok).toBe(true)
      if (ingredientPayload.ok) {
        expect(ingredientPayload.parameters.thinking_budget).toBe(0)
      }

      const facePayload = buildModelParametersPayload(
        'google',
        'face_analysis',
        {
          featureId: 'f3',
          provider: 'google',
          modelName: 'gemini-3.5-flash-lite',
          secretName: 'gemini_api_key',
          secretValue: '',
          thinkingBudget: '',
          temperature: '0',
          maxTokens: '8192',
        },
        { thinking_budget: 512 }
      )
      expect(facePayload.ok).toBe(true)
      if (facePayload.ok) {
        expect('thinking_budget' in facePayload.parameters).toBe(false)
      }

      // Invarian 6: aturan klinis deterministik bersumber dari tabel DB
      const kbSvc = readRepo('src/components/admin/knowledge-base/knowledgeBaseService.ts')
      expect(kbSvc).toContain("'ingredient_interactions'")
      expect(kbSvc).toContain("'clinical_condition_rules'")

      // Invarian 16: modul pengguna CS bebas akses biometrik / storage foto wajah
      const userModuleFiles = [
        ...walkFiles('src/components/admin/users', ['.ts', '.tsx']),
        'src/hooks/useAdminUsers.ts',
      ]
      const bioLeaks = userModuleFiles.filter((rel) =>
        /face-images|face_images|signed_url|storage\.from|face_scans|ingredient_scans/.test(
          readRepo(rel)
        )
      )
      expect(bioLeaks).toEqual([])

      // Invarian 18: Tripay menagih langsung dari kolom price_idr tanpa kalkulasi diskon %
      const tripayInvoice = stripJsComments(readRepo('supabase/functions/tripay-invoice/index.ts'))
      expect(tripayInvoice).toContain(".select('price_idr, name')")
      expect(tripayInvoice).toContain('const amountIdr = tierData.price_idr')
      expect(tripayInvoice).toContain('tierData.price_idr <= 0')
    })

    it('menjaga regresi Batch C.1: copy non-teknis (P2-02), label tab ringkas (P2-03), dan KPI grid alert (P2-04)', () => {
      // P2-02: 0 label tombol/header "Pass Manual" atau "SECRET VAULT", ganti "Aktifkan Paket Manual" / "Kunci API"
      const adminUiFiles = [
        ...walkFiles('src/pages/admin', ['.ts', '.tsx']),
        ...walkFiles('src/components/admin', ['.ts', '.tsx']),
      ]
      const staleCopyHits: string[] = []
      for (const rel of adminUiFiles) {
        const clean = stripJsComments(readRepo(rel))
        if (/Pass Manual|SECRET VAULT/.test(clean)) staleCopyHits.push(rel)
      }
      expect(staleCopyHits).toEqual([])
      expect(readRepo('src/components/admin/transactions/AdminTransactionsPanel.tsx')).toContain(
        'Aktifkan Paket Manual'
      )
      expect(readRepo('src/components/admin/transactions/CreateManualPassModal.tsx')).toContain(
        'Aktifkan Paket Manual'
      )
      expect(readRepo('src/components/admin/models/ModelConfigForm.tsx')).toContain('Nama Kunci API')
      expect(readRepo('src/components/admin/models/ModelConfigsTable.tsx')).toContain('KUNCI API')

      // P2-03: Label tab ringkas + aturan mobile compact .cluv-tabs-trigger
      const txPage = stripJsComments(readRepo('src/pages/admin/AdminTransactionsPage.tsx'))
      expect(txPage).toContain("label: 'Paket'")
      expect(txPage).toContain("label: 'Biaya AI'")
      const prodPage = stripJsComments(readRepo('src/pages/admin/AdminProductsPage.tsx'))
      expect(prodPage).toContain("label: 'Produk'")
      expect(prodPage).toContain("label: 'Bahan AI'")
      const setPage = stripJsComments(readRepo('src/pages/admin/AdminSettingsPage.tsx'))
      expect(setPage).toContain("label: 'Model & Key'")
      expect(setPage).toContain("label: 'Prompt'")
      expect(setPage).toContain("label: 'Pesan CS'")

      const primitivesCss = stripCssComments(readRepo('src/styles/cluv/components/primitives.css'))
      expect(primitivesCss).toMatch(
        /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.cluv-tabs-trigger\s*\{[^}]*min-width:\s*0;/
      )

      // P2-04: AdminKpiGrid bebas kurung bersarang & hanya alert saat downCount > 0
      const kpiGrid = stripJsComments(readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx'))
      expect(kpiGrid).not.toContain('(${financeSummary.periodLabel})')
      expect(kpiGrid).toContain('financeSummary.periodLabel.replace(/[()]/g, \'\')')
      expect(kpiGrid).toMatch(/healthSummary\.downCount\s*>\s*0\s*\?\s*'alert'/)
      expect(kpiGrid).toMatch(/card\.metaTone\s*===\s*'alert'\s*\?\s*'font-medium text-destructive'/)
    })
  })
})
