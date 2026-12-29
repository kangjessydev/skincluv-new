import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getUserTierBadgeMeta } from '@/components/admin/users/types'
import {
  DAILY_AI_REQUEST_CAP,
  DAILY_AI_SPEND_CAP_USD,
  evaluateDailyBreakerStatus,
} from '@/components/admin/dashboard/dailyCircuitBreakerHelpers'
import { getSettlementLabelMeta } from '@/components/admin/transactions/types'
import { resolveOwnerBrandSuiteStatus } from '@/components/admin/brand-widgets/brandWidgetHelpers'
import {
  FALLBACK_USD_TO_IDR,
  mapSintesisFeatureLabel,
  parseLeanAiCostSummary,
} from '@/components/admin/operations/aiCostHelpers'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Admin Sintesis Operations & Cleanup Guards (ADR 005)', () => {
  it('merender label tier dinamis di direktori pelanggan tanpa sisa Misi Glow / AI Credits', () => {
    expect(getUserTierBadgeMeta('comply_monthly', 'Skincluv Comply').label).toBe('Skincluv Comply')
    expect(getUserTierBadgeMeta('comply_monthly').label).toBe('Skincluv Comply')
    expect(getUserTierBadgeMeta('brand_suite_monthly', 'Skincluv Brand Suite').label).toBe(
      'Skincluv Brand Suite'
    )
    expect(getUserTierBadgeMeta('free', 'Free').label).toBe('FREE')

    const kpiGrid = readRepo('src/components/admin/users/AdminUsersKpiGrid.tsx')
    expect(kpiGrid).not.toMatch(/Misi Glow|AI Credits/i)
    const usersTypes = readRepo('src/components/admin/users/types.ts')
    expect(usersTypes).not.toMatch(/\bmisi\b|foto wajah|handbook|formula cache|riset pasar/i)
  })

  it('menghitung status Circuit Breaker AI Harian ($0.15 / 500 req WIB) secara presisi', () => {
    expect(DAILY_AI_SPEND_CAP_USD).toBe(0.15)
    expect(DAILY_AI_REQUEST_CAP).toBe(500)
    expect(evaluateDailyBreakerStatus(0.05, 10)).toMatchObject({ level: 'safe', label: 'Aman' })
    expect(evaluateDailyBreakerStatus(0.12, 10)).toMatchObject({ level: 'warning', label: 'Waspada' })
    expect(evaluateDailyBreakerStatus(0.01, 400)).toMatchObject({ level: 'warning', label: 'Waspada' })
    expect(evaluateDailyBreakerStatus(0.15, 20)).toMatchObject({
      level: 'locked',
      label: 'Terkunci',
      reason: 'spend_cap_exceeded',
    })
    expect(evaluateDailyBreakerStatus(0.01, 500)).toMatchObject({
      level: 'locked',
      label: 'Terkunci',
      reason: 'request_cap_exceeded',
    })
  })

  it('menjamin safeRewrite mengisi telemetry, health probe bersih, dan pelabelan biaya AI jujur', () => {
    const safeRewrite = readRepo('supabase/functions/check-script-compliance/safeRewrite.ts')
    expect(safeRewrite).toContain("provider_id: 'google'")
    expect(safeRewrite).toContain('input_tokens: inputTokens')
    expect(safeRewrite).toContain('output_tokens: outputTokens')

    const healthIndex = readRepo('supabase/functions/admin-system-health/index.ts')
    const defaultBlock = healthIndex.match(/rawServiceId === 'all'\s*\?\s*\[([^\]]+)\]/)?.[1] ?? ''
    expect(defaultBlock).toContain("'supabase_db'")
    expect(defaultBlock).toContain("'google_gemini'")
    expect(defaultBlock).toContain("'tripay_gateway'")
    expect(defaultBlock).not.toContain('tavily_search')
    expect(defaultBlock).not.toContain('supabase_storage')
    for (const rel of [
      'supabase/functions/admin-system-health/index.ts',
      'supabase/functions/admin-system-health/externalProbes.ts',
      'supabase/functions/admin-system-health/infraProbes.ts',
      'supabase/functions/admin-system-health/types.ts',
    ]) {
      const text = readRepo(rel)
      expect(text).not.toMatch(/tavily_search|supabase_storage|face-images|app-releases/)
    }

    expect(FALLBACK_USD_TO_IDR).toBe(18_500)
    expect(mapSintesisFeatureLabel('chatbot', 'Skinsistant Chatbot').label).toBe(
      'Tulis Ulang Aman (AI)'
    )
    const parsedCost = parseLeanAiCostSummary({
      wac_rate_idr: 16_000,
      current: { revenue_idr: 448_000, paid_invoices_count: 2, cost_usd: 0.25, total_calls: 12, total_tokens: 9000 },
      feature_breakdown: [
        { slug: 'chatbot', name: 'Chatbot', calls: 12, total_tokens: 9000, cost_usd: 0.25 },
        { slug: 'face_validation', name: 'Face Validation', calls: 5, total_tokens: 1500, cost_usd: 0.01 },
        { slug: 'face_analysis', name: 'Face Analysis', calls: 3, total_tokens: 800, cost_usd: 0.01 },
        { slug: 'ingredient_scan', name: 'Ingredient Scan', calls: 2, total_tokens: 600, cost_usd: 0.01 },
        { slug: 'universal_ai', name: 'Universal AI', calls: 0, total_tokens: 0, cost_usd: 0 },
      ],
      daily_series: [],
    })
    expect(parsedCost.isFallbackRate).toBe(false)
    expect(parsedCost.costIdr).toBe(4_000)
    expect(parsedCost.netAfterAiIdr).toBe(444_000)
    expect(parsedCost.totalCalls).toBe(12)
    expect(parsedCost.featureRows).toHaveLength(1)
    expect(parsedCost.featureRows[0]?.label).toBe('Tulis Ulang Aman (AI)')

    // Fallback USD/IDR rate (Rp 18.500) when wac_rate_idr is absent/0
    const parsedFallback = parseLeanAiCostSummary({
      wac_rate_idr: 0,
      current: { revenue_idr: 100_000, paid_invoices_count: 1, cost_usd: 1, total_calls: 4, total_tokens: 1000 },
      feature_breakdown: [],
      daily_series: [],
    })
    expect(parsedFallback.isFallbackRate).toBe(true)
    expect(parsedFallback.wacRateIdr).toBe(18_500)
    expect(parsedFallback.costIdr).toBe(18_500)

    // Admin Vault test_connection must not query random model_configs or insert ai_request_logs
    const setApiKeyFn = readRepo('supabase/functions/admin-set-api-key/index.ts')
    expect(setApiKeyFn).not.toContain("from('model_configs')")
    expect(setApiKeyFn).not.toContain("from('ai_request_logs')")
  })

  it('menjamin status paket pemilik widget brand, simulator kepatuhan tanpa mutasi rules, & Migrasi 107/112 valid', () => {
    const nowMs = Date.parse('2026-12-28T10:00:00Z')
    expect(
      resolveOwnerBrandSuiteStatus({
        isSystemDemo: false,
        isPublished: true,
        roles: [],
        subscriptions: [{ status: 'active', expires_at: '2027-01-15T00:00:00Z', tier_slug: 'brand_suite_monthly' }],
        nowMs,
      })
    ).toMatchObject({ brand_suite_status: 'active', is_rls_blocked: false })

    expect(
      resolveOwnerBrandSuiteStatus({
        isSystemDemo: false,
        isPublished: true,
        roles: [],
        subscriptions: [{ status: 'active', expires_at: '2026-12-01T00:00:00Z', tier_slug: 'brand_suite_monthly' }],
        nowMs,
      })
    ).toMatchObject({ brand_suite_status: 'expired', is_rls_blocked: true })

    expect(
      resolveOwnerBrandSuiteStatus({
        isSystemDemo: false,
        isPublished: true,
        roles: [],
        subscriptions: [],
        nowMs,
      })
    ).toMatchObject({ brand_suite_status: 'inactive', is_rls_blocked: true })

    expect(
      resolveOwnerBrandSuiteStatus({
        isSystemDemo: true,
        isPublished: true,
        roles: [],
        subscriptions: [],
        nowMs,
      })
    ).toMatchObject({ brand_suite_status: 'demo', is_rls_blocked: false })

    const rulesService = readRepo('src/components/admin/compliance-rules/complianceRulesService.ts')
    expect(rulesService).not.toMatch(/\.insert\(|\.delete\(/)
    expect(rulesService).toContain("rpc('evaluate_compliance_text'")

    const simCard = readRepo('src/components/admin/compliance-rules/ComplianceSimulatorCard.tsx')
    expect(simCard).toContain('Uji Aturan')
    expect(simCard).toContain('evaluateComplianceTextForAdmin')

    expect(getSettlementLabelMeta('ADMIN_COMPED').shortLabel).toBe('Partner')

    const mig107 = readRepo('supabase/migrations/20240001000107_admin_sintesis_fixes.sql')
    expect(mig107).toContain('DROP FUNCTION IF EXISTS public.admin_manual_create_and_settle_pass(uuid, text, text)')
    expect(mig107).toContain('p_duration_days integer DEFAULT 30')
    expect(mig107).toContain('p_is_comped     boolean DEFAULT false')
    expect(mig107).toContain("COALESCE(settlement_type, '') <> 'ADMIN_COMPED'")

    const mig112 = readRepo('supabase/migrations/20240001000112_admin_compliance_simulator_rpc.sql')
    expect(mig112).toContain('public.has_ai_hub_role()')
    expect(mig112).toContain('REVOKE ALL ON FUNCTION public.evaluate_compliance_text(text) FROM PUBLIC, anon')
  })
})
