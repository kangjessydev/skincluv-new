import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import {
  formatPlanShortLabel,
  formatWibMonthLabel,
  parseSintesisFunnelSummary,
} from '@/components/admin/dashboard/sintesisSummaryTypes'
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

describe('Admin Sintesis 5-Menu Rebuild (Batch 1 — ADR 005)', () => {
  describe('Sintesis Funnel Parser & Migration 111 Contract', () => {
    it('mem-parse payload admin_get_sintesis_funnel_summary untuk super_admin dan isolasi support_agent', () => {
      const superParsed = parseSintesisFunnelSummary({
        generated_at: '2026-12-28T15:00:00Z',
        wib_date: '2026-12-28',
        wib_month: '2026-12',
        plg_today: {
          script_checks: 14,
          inci_checks: 8,
          safe_rewrites_month: 27,
          anon_quota_hits_today: 4,
        },
        subscribers: {
          comply_active: 6,
          brand_suite_active: 3,
          founding_partner_active: 1,
          expiring_7d_count: 2,
        },
        widgets: {
          published_count: 2,
          total_skus: 19,
        },
        action_queue: {
          open_cs_messages: 3,
          unpaid_invoices_7d_count: 1,
          recent_unpaid_invoices: [
            {
              id: 'inv-1',
              merchant_ref: 'SC-001',
              plan: 'comply_monthly',
              amount_idr: 49000,
              customer_name: 'Rina',
              created_at: '2026-12-28T10:00:00Z',
              expired_at: null,
            },
          ],
          expiring_promos_7d: [
            {
              id: 'tier-1',
              slug: 'comply_monthly',
              name: 'Skincluv Comply',
              price_idr: 49000,
              original_price_idr: 99000,
              promo_badge: 'Early Bird Beta',
              promo_ends_at: '2027-01-02T16:59:59Z',
              is_expired: false,
            },
          ],
        },
        revenue_month_idr: 693000,
        paid_invoices_month_count: 4,
      })

      expect(superParsed).not.toBeNull()
      expect(superParsed?.plg_today).toEqual({
        script_checks: 14,
        inci_checks: 8,
        safe_rewrites_month: 27,
        anon_quota_hits_today: 4,
      })
      expect(superParsed?.revenue_month_idr).toBe(693000)
      expect(superParsed?.action_queue.recent_unpaid_invoices).toHaveLength(1)

      const supportParsed = parseSintesisFunnelSummary({
        generated_at: '2026-12-28T15:00:00Z',
        wib_date: '2026-12-28',
        wib_month: '2026-12',
        plg_today: {
          script_checks: 5,
          inci_checks: 2,
          safe_rewrites_month: 9,
          anon_quota_hits_today: 1,
        },
        subscribers: {
          comply_active: 1,
          brand_suite_active: 1,
          founding_partner_active: 0,
          expiring_7d_count: 0,
        },
        widgets: { published_count: 1, total_skus: 5 },
        action_queue: {
          open_cs_messages: 2,
          unpaid_invoices_7d_count: null,
          recent_unpaid_invoices: [],
          expiring_promos_7d: [],
        },
        revenue_month_idr: null,
        paid_invoices_month_count: null,
      })

      expect(supportParsed?.revenue_month_idr).toBeNull()
      expect(supportParsed?.action_queue.unpaid_invoices_7d_count).toBeNull()
      expect(supportParsed?.action_queue.recent_unpaid_invoices).toEqual([])
      expect(supportParsed?.action_queue.open_cs_messages).toBe(2)

      expect(parseSintesisFunnelSummary(null)).toBeNull()
      expect(parseSintesisFunnelSummary({})).toBeNull()
      expect(formatWibMonthLabel('2026-12')).toBe('Des 2026')
      expect(formatWibMonthLabel('2027-01')).toBe('Jan 2027')
      expect(formatPlanShortLabel('comply_monthly')).toBe('Comply')
      expect(formatPlanShortLabel('brand_suite_monthly')).toBe('Brand Suite')
    })

    it('mengunci keamanan & kontrak Migration 111 dan memastikan Beranda bebas query tabel B2C products', () => {
      const mig111 = readRepo(
        'supabase/migrations/20240001000111_admin_sintesis_funnel_summary.sql'
      )
      expect(mig111).toContain('CREATE OR REPLACE FUNCTION public.admin_get_sintesis_funnel_summary()')
      expect(mig111).toContain('STABLE')
      expect(mig111).toContain('SECURITY DEFINER')
      expect(mig111).toContain('SET search_path = public, pg_temp')
      expect(mig111).toContain('REVOKE ALL ON FUNCTION public.admin_get_sintesis_funnel_summary() FROM PUBLIC, anon')
      expect(mig111).toContain('GRANT EXECUTE ON FUNCTION public.admin_get_sintesis_funnel_summary() TO authenticated')
      expect(mig111).toContain('public.has_business_role()')
      expect(mig111).toContain("COALESCE(settlement_type, '') <> 'ADMIN_COMPED'")
      expect(mig111).toContain('is_system_demo = false')

      const dashHook = stripJsComments(readRepo('src/hooks/useAdminDashboardSummary.ts'))
      expect(dashHook).toContain("rpc('admin_get_sintesis_funnel_summary')")
      expect(dashHook).not.toContain(".from('products')")
      expect(dashHook).not.toContain('activeProductsCount')

      const healthSvc = stripJsComments(
        readRepo('src/components/admin/health/systemHealthService.ts')
      )
      const healthTypes = stripJsComments(readRepo('src/components/admin/health/types.ts'))
      for (const legacyTerm of [
        'tavily_search',
        'supabase_storage',
        'face_images_public',
        'app_releases_ready',
      ]) {
        expect(healthSvc).not.toContain(legacyTerm)
        expect(healthTypes).not.toContain(legacyTerm)
      }
      expect(healthTypes).toContain("'supabase_db'")
      expect(healthTypes).toContain("'google_gemini'")
      expect(healthTypes).toContain("'tripay_gateway'")
    })
  })

  describe('calcDelta & Dual-Track Macro Financials (Invarian 17)', () => {
    it('menangani prev null, prev nol (termasuk curr negatif -187), prev negatif, dan prev positif secara akurat', () => {
      expect(calcDelta(0, null)).toBeNull()
      expect(calcDelta(100, null)).toBeNull()
      expect(calcDelta(-187, null)).toBeNull()

      expect(calcDelta(0, 0)).toEqual({ pct: 0, text: '0%', direction: 'flat' })
      expect(calcDelta(100, 0)).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(calcDelta(-187, 0)).toEqual({ pct: -100, text: '-100%', direction: 'down' })
      expect(calcDelta(0.01, 0)).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(calcDelta(-0.01, 0)).toEqual({ pct: -100, text: '-100%', direction: 'down' })

      expect(calcDelta(-50, -100)).toEqual({ pct: 50, text: '+50.0%', direction: 'up' })
      expect(calcDelta(-200, -100)).toEqual({ pct: -100, text: '-100.0%', direction: 'down' })
      expect(calcDelta(-100, -100)).toEqual({ pct: 0, text: '0.0%', direction: 'flat' })
      expect(calcDelta(0, -100)).toEqual({ pct: 100, text: '+100.0%', direction: 'up' })
      expect(calcDelta(50, -100)).toEqual({ pct: 150, text: '+150.0%', direction: 'up' })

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
      expect(macro.totalCostIdr).toBe(160_000)
      expect(macro.grossProfitIdr).toBe(840_000)
      expect(macro.grossMarginPercent).toBe(84)
      expect(macro.prevGrossProfitIdr).toBe(0)
      expect(macro.deltaProfit).toEqual({ pct: 100, text: '+100%', direction: 'up' })
      expect(macro.deltaDeposits).toEqual({ pct: 100, text: '+100%', direction: 'up' })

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
    const billingPage = stripJsComments(readRepo('src/pages/admin/AdminBillingPage.tsx'))
    const operationsPage = stripJsComments(readRepo('src/pages/admin/AdminOperationsPage.tsx'))

    it('mengunci allowlist 5 rute Sintesis di AdminSubRouter.tsx dan ROLE_GROUP_MAP AdminRoute.tsx', () => {
      const widgetsAllowed = extractStringArray(
        subRouter,
        /const\s+WIDGETS_ALLOWED_ROLES\s*=\s*\[([\s\S]*?)\]\s*as const/
      )
      expect(widgetsAllowed).toEqual(['super_admin', 'admin', 'tech_lead', 'business_lead'])
      expect(widgetsAllowed).not.toContain('support_agent')
      expect(widgetsAllowed).not.toContain('clinical_reviewer')

      const operationsAllowed = extractStringArray(
        subRouter,
        /const\s+OPERATIONS_ALLOWED_ROLES\s*=\s*\[([\s\S]*?)\]\s*as const/
      )
      expect(operationsAllowed).toEqual([
        'super_admin',
        'admin',
        'tech_lead',
        'business_lead',
        'support_agent',
      ])
      expect(operationsAllowed).not.toContain('clinical_reviewer')

      expect(subRouter).toMatch(
        /<AdminRoute\s+roleGroup="users"\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="billing"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute\s+allowedRoles=\{WIDGETS_ALLOWED_ROLES\}\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="widgets"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute\s+roleGroup="ai_hub"\s+unauthorizedRedirectTo="\/admin"\s*\/?>[\s\S]*?path="compliance"/
      )
      expect(subRouter).toMatch(
        /<AdminRoute[\s\S]*?allowedRoles=\{OPERATIONS_ALLOWED_ROLES\}[\s\S]*?unauthorizedRedirectTo="\/admin"[\s\S]*?\/>[\s\S]*?path="operations"/
      )

      const roleGroupBlock =
        adminRoute.match(/const\s+ROLE_GROUP_MAP\s*=\s*\{([\s\S]*?)\}\s*as const/)?.[1] ?? ''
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

      expect(adminRoute).toContain('const isLegacyAdminFallback = userRoles.length === 0 && isAdmin')
    })

    it('memastikan isolasi mount panel per-tab di AdminBillingPage (support_agent hanya Pelanggan)', () => {
      const deriveBillingTabs = (roles: string[], isAdmin: boolean) => {
        const p = getAdminPermissions(roles, isAdmin)
        const tabs: Array<'tagihan' | 'pelanggan' | 'paket'> = []
        if (p.canSeeBusiness) tabs.push('tagihan')
        if (p.canSeeUsers) tabs.push('pelanggan')
        if (p.canSeeBusiness) tabs.push('paket')
        return tabs
      }

      // support_agent bahkan dengan isAdmin=true hanya mendapat tab pelanggan
      expect(deriveBillingTabs(['support_agent'], true)).toEqual(['pelanggan'])
      expect(resolveAllowedAdminTab('tagihan', deriveBillingTabs(['support_agent'], true), 'pelanggan')).toBe(
        'pelanggan'
      )
      expect(resolveAllowedAdminTab('paket', deriveBillingTabs(['support_agent'], true), 'pelanggan')).toBe(
        'pelanggan'
      )
      expect(deriveBillingTabs(['business_lead'], false)).toEqual(['tagihan', 'pelanggan', 'paket'])
      expect(deriveBillingTabs(['super_admin'], true)).toEqual(['tagihan', 'pelanggan', 'paket'])
      expect(deriveBillingTabs(['tech_lead'], false)).toEqual([])
      expect(deriveBillingTabs(['clinical_reviewer'], false)).toEqual([])

      const singleBranch = billingPage.match(/tabItems\.length\s*===\s*1\s*\?([\s\S]*?):\s*\(/)?.[1] ?? ''
      expect(singleBranch).toContain("activeTab === 'pelanggan' && permissions.canSeeUsers")
      expect(singleBranch).toContain('<AdminUsersPanel')
      expect(singleBranch).not.toContain('AdminTransactionsPanel')
      expect(singleBranch).not.toContain('AdminPricingPanel')

      expect(billingPage).toContain("{activeTab === 'tagihan' && <AdminTransactionsPanel />}")
      expect(billingPage).toContain("{activeTab === 'pelanggan' && <AdminUsersPanel />}")
      expect(billingPage).toContain("{activeTab === 'paket' && <AdminPricingPanel />}")
    })

    it('memastikan isolasi mount panel per-tab di AdminOperationsPage (support_agent, business_lead, tech_lead)', () => {
      const deriveOpsTabs = (roles: string[], isAdmin: boolean) => {
        const p = getAdminPermissions(roles, isAdmin)
        const tabs: Array<'pesan-cs' | 'biaya-ai' | 'pengaturan'> = []
        if (p.canSeeUsers) tabs.push('pesan-cs')
        if (p.canSeeBusiness) tabs.push('biaya-ai')
        if (p.canSeeConfig) tabs.push('pengaturan')
        return tabs
      }

      expect(deriveOpsTabs(['support_agent'], true)).toEqual(['pesan-cs'])
      expect(resolveAllowedAdminTab('biaya-ai', deriveOpsTabs(['support_agent'], true), 'pesan-cs')).toBe(
        'pesan-cs'
      )
      expect(resolveAllowedAdminTab('pengaturan', deriveOpsTabs(['support_agent'], true), 'pesan-cs')).toBe(
        'pesan-cs'
      )

      expect(deriveOpsTabs(['business_lead'], false)).toEqual(['pesan-cs', 'biaya-ai'])
      expect(resolveAllowedAdminTab('pengaturan', deriveOpsTabs(['business_lead'], false), 'pesan-cs')).toBe(
        'pesan-cs'
      )

      expect(deriveOpsTabs(['tech_lead'], false)).toEqual(['pengaturan'])
      expect(resolveAllowedAdminTab('pesan-cs', deriveOpsTabs(['tech_lead'], false), 'pengaturan')).toBe(
        'pengaturan'
      )
      expect(resolveAllowedAdminTab('biaya-ai', deriveOpsTabs(['tech_lead'], false), 'pengaturan')).toBe(
        'pengaturan'
      )

      expect(deriveOpsTabs(['clinical_reviewer'], false)).toEqual([])
      expect(deriveOpsTabs(['super_admin'], true)).toEqual(['pesan-cs', 'biaya-ai', 'pengaturan'])

      const singleBranch =
        operationsPage.match(/tabItems\.length\s*===\s*1\s*\?([\s\S]*?):\s*\(/)?.[1] ?? ''
      expect(singleBranch).toContain("activeTab === 'pesan-cs' && permissions.canSeeUsers")
      expect(singleBranch).toContain("activeTab === 'pengaturan' && permissions.canSeeConfig")
      expect(singleBranch).not.toContain('AdminFinancialsPanel')

      expect(operationsPage).toContain("{activeTab === 'pesan-cs' && <AdminContactInboxPanel />}")
      expect(operationsPage).toContain("{activeTab === 'biaya-ai' && <AdminFinancialsPanel />}")
      expect(operationsPage).toContain("{activeTab === 'pengaturan' && <AdminConfigBridgePanel />}")
    })
  })

  describe('Penghapusan File Yatim Admin, Redirect Bersih & Kebersihan CSS', () => {
    it('menjaga src/pages/admin/ berisi tepat 5 halaman Sintesis dan 0 file yatim admin/products/*', () => {
      const adminPages = fs.readdirSync(path.join(ROOT_DIR, 'src/pages/admin')).sort()
      expect(adminPages).toEqual([
        'AdminBillingPage.tsx',
        'AdminCompliancePage.tsx',
        'AdminDashboardPage.tsx',
        'AdminOperationsPage.tsx',
        'AdminWidgetsPage.tsx',
      ])

      const deletedFiles = [
        // File yatim B2C Katalog Produk Admin (Batch 1)
        'src/components/admin/products',
        'src/components/admin/products/AdminProductsPanel.tsx',
        'src/components/admin/products/ProductEditorModal.tsx',
        'src/components/admin/products/ProductsTable.tsx',
        'src/components/admin/products/productsService.ts',
        'src/components/admin/products/types.ts',
        'src/hooks/useAdminProducts.ts',
        // 4 halaman shell Admin lama yang tergantikan
        'src/pages/admin/AdminUsersPage.tsx',
        'src/pages/admin/AdminTransactionsPage.tsx',
        'src/pages/admin/AdminProductsPage.tsx',
        'src/pages/admin/AdminSettingsPage.tsx',
        // Modul lama yang dipangkas sejak Phase C
        'src/pages/admin/AdminMissionsPage.tsx',
        'src/pages/admin/AdminHandbookPage.tsx',
        'src/pages/admin/AdminProductFormulasPage.tsx',
        'src/pages/admin/AdminLogsPage.tsx',
        'src/pages/admin/AdminMarketIntelligencePage.tsx',
        'src/pages/admin/AdminAuditLogsPage.tsx',
        'src/pages/admin/AdminSystemHealthPage.tsx',
        'src/pages/admin/AdminTrainingDatasetsPage.tsx',
        'src/components/admin/missions',
        'src/components/admin/handbook',
        'src/components/admin/formulas',
        'src/components/admin/ai-logs',
        'src/components/admin/market-intelligence',
        'src/components/admin/audit',
        'src/components/admin/training-datasets',
      ]

      const stillExisting = deletedFiles.filter((rel) => fs.existsSync(path.join(ROOT_DIR, rel)))
      expect(stillExisting).toEqual([])

      // File inti yang WAJIB dipertahankan utuh
      for (const rel of [
        'src/components/admin/health/systemHealthService.ts',
        'src/components/admin/health/types.ts',
        'src/hooks/useAdminDashboardSummary.ts',
      ]) {
        expect(fs.existsSync(path.join(ROOT_DIR, rel))).toBe(true)
      }
      expect(readRepo('src/components/admin/health/systemHealthService.ts')).toContain(
        'export async function invokeSystemHealthProbe'
      )

      const staleSymbols = [
        'AdminProductsPanel',
        'ProductEditorModal',
        'useAdminProducts',
        'AdminUsersPage',
        'AdminTransactionsPage',
        'AdminProductsPage',
        'AdminSettingsPage',
        'ADVANCED_ADMIN_NAV_ITEMS',
        'AdminMissionsPage',
        'AdminHandbookPage',
        'AdminProductFormulasPage',
        'AdminLogsPage',
        'AdminMarketIntelligencePage',
        'AdminAuditLogsPage',
        'AdminSystemHealthPage',
        'AdminTrainingDatasetsPage',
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

    it('memverifikasi 4 redirect rapi di AdminSubRouter.tsx dan penghapusan seluruh redirect B2C mati termasuk /v2/admin', () => {
      const router = stripJsComments(readRepo('src/routes/AdminSubRouter.tsx'))
      const appTsx = stripJsComments(readRepo('src/App.tsx'))

      expect(appTsx).not.toContain('/v2/admin')

      const expectedRedirects: Array<[string, string]> = [
        ['users', '/admin/billing?tab=pelanggan'],
        ['transactions', '/admin/billing'],
        ['products', '/admin/widgets'],
        ['settings', '/admin/operations'],
        ['*', '/admin'],
      ]

      for (const [fromPath, toTarget] of expectedRedirects) {
        const escapedFrom = fromPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const escapedTo = toTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const re = new RegExp(
          `<Route[\\s\\S]*?path="${escapedFrom}"[\\s\\S]*?element=\\{<Navigate\\s+to="${escapedTo}"\\s+replace\\s*/>\\}[\\s\\S]*?/>`
        )
        expect(router, `Missing redirect ${fromPath} -> ${toTarget}`).toMatch(re)
      }

      for (const removedRoute of [
        'missions',
        'handbook',
        'product-formulas',
        'logs',
        'market-intelligence',
        'audit-logs',
        'system-health',
        'training/datasets',
      ]) {
        expect(router).not.toContain(`"${removedRoute}"`)
      }

      const kpiGrid = readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx')
      const dashboard = readRepo('src/pages/admin/AdminDashboardPage.tsx')
      for (const deadLink of [
        '/admin/products?tab=produk',
        '/admin/system-health',
        '/admin/knowledge/handbook',
        '/admin/missions',
      ]) {
        expect(kpiGrid).not.toContain(deadLink)
        expect(dashboard).not.toContain(deadLink)
      }
    })

    it('menjaga legacy CSS admin terhapus penuh dan ekuivalen Tailwind token/layout/responsif tetap terjaga', () => {
      expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles'))).toBe(false)

      const indexCss = stripCssComments(readRepo('src/index.css'))
      expect(indexCss).toMatch(/--font-admin\s*:[^;]*'Inter'/)
      expect(indexCss).toContain('@media (prefers-reduced-motion: reduce)')

      const adminLayout = stripJsComments(readRepo('src/components/admin/AdminLayout.tsx'))
      expect(adminLayout).toContain('font-[family-name:var(--font-admin)]')
      expect(adminLayout).toContain("item.to === '/admin/operations' && openCsCount > 0")

      const adminKpiGrid = stripJsComments(
        readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx')
      )
      expect(adminKpiGrid).toContain('tabular-nums')

      const finKpi = stripJsComments(
        readRepo('src/components/admin/financials/FinancialKpiGrid.tsx')
      )
      expect(finKpi).toContain('grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4')
      expect(finKpi).toContain('flex-wrap')

      const finPeriod = stripJsComments(
        readRepo('src/components/admin/financials/FinancialPeriodBar.tsx')
      )
      expect(finPeriod).toContain('focus-visible:ring-2')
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

      const layout = stripJsComments(readRepo('src/components/admin/AdminLayout.tsx'))
      const unifiedSheet = stripJsComments(readRepo('src/components/ui/Sheet.tsx'))
      expect(layout).not.toMatch(/<div[^>]*onClick/)
      expect(layout).toContain('<Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>')
      expect(layout).toContain('side="left"')
      expect(layout).toContain('isOpen={isMobileOpen}')
      expect(layout).toContain('onBackClose={closeDrawer}')
      expect(layout).toContain('<SheetTitle className="sr-only">')
      expect(unifiedSheet).toContain('useOverlayBackClose')

      const dashboard = stripJsComments(readRepo('src/pages/admin/AdminDashboardPage.tsx'))
      const coreServices = stripJsComments(
        readRepo('src/components/admin/dashboard/CoreServicesStatusCard.tsx')
      )
      expect(dashboard).not.toMatch(/unconfigured|penyimpanan, pencarian/i)
      expect(coreServices).not.toMatch(/unconfigured|penyimpanan, pencarian/i)
      for (const label of ['Aktif', 'Terbatas', 'Gangguan', 'Mengecek', 'Belum Diatur']) {
        expect(coreServices).toContain(label)
      }

      const modelForm = readRepo('src/components/admin/models/ModelConfigForm.tsx')
      expect(modelForm).not.toMatch(/`seed`|`top_p`/)
      expect(modelForm).toContain('(seed, top_p, skema JSON)')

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
      expect(LOCKED_INVARIANT_SLUGS).toEqual(['face_validation', 'universal_ai'])
      expect(isLockedInvariantFeature('universal_ai')).toBe(true)
      expect(isLockedInvariantFeature('face_validation')).toBe(true)
      expect(isLockedInvariantFeature('face_analysis')).toBe(false)
      expect(isLockedInvariantFeature('ingredient_scan')).toBe(false)

      const modelsSvc = readRepo('src/components/admin/models/modelsService.ts')
      expect(modelsSvc).toContain("featureSlug === 'universal_ai'")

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

      const kbSvc = readRepo('src/components/admin/knowledge-base/knowledgeBaseService.ts')
      expect(kbSvc).toContain("'ingredient_interactions'")
      expect(kbSvc).toContain("'clinical_condition_rules'")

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

      const tripayInvoice = stripJsComments(readRepo('supabase/functions/tripay-invoice/index.ts'))
      expect(tripayInvoice).toContain(".select('price_idr, name')")
      expect(tripayInvoice).toContain('const amountIdr = tierData.price_idr')
      expect(tripayInvoice).toContain('tierData.price_idr <= 0')
    })

    it('menjaga copy non-teknis, label tab ringkas 4 halaman wrapper baru, dan KPI grid alert', () => {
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
      expect(readRepo('src/components/admin/models/ModelConfigsTable.tsx')).toContain(
        "header: 'Kunci API'"
      )
      expect(readRepo('src/components/ui/DataTable.tsx')).toMatch(
        /<th[\s\S]*?font-bold uppercase tracking-wider/
      )

      const billingPage = stripJsComments(readRepo('src/pages/admin/AdminBillingPage.tsx'))
      expect(billingPage).toContain("label: 'Tagihan'")
      expect(billingPage).toContain("label: 'Pelanggan'")
      expect(billingPage).toContain("label: 'Paket'")

      const compliancePage = stripJsComments(readRepo('src/pages/admin/AdminCompliancePage.tsx'))
      expect(compliancePage).toContain("label: 'Aturan Kepatuhan'")
      expect(compliancePage).toContain("label: 'Bahan AI'")

      const opsPage = stripJsComments(readRepo('src/pages/admin/AdminOperationsPage.tsx'))
      expect(opsPage).toContain("label: 'Pesan CS'")
      expect(opsPage).toContain("label: 'Biaya AI'")
      expect(opsPage).toContain("label: 'Pengaturan'")

      const tabsTsx = stripJsComments(readRepo('src/components/ui/Tabs.tsx'))
      expect(tabsTsx).toContain('min-w-0')
      expect(tabsTsx).toContain('px-2.5 py-2')
      expect(tabsTsx).toContain('sm:px-3.5')

      const kpiGrid = stripJsComments(readRepo('src/components/admin/dashboard/AdminKpiGrid.tsx'))
      expect(kpiGrid).toContain("card.metaTone === 'alert'")
      expect(kpiGrid).toContain("'font-medium text-destructive'")
    })
  })
})
