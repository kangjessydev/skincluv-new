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
import { isFrozenFeature } from '@/components/admin/models/types'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Admin Cleanup Batch (ADR 005 Sintesis)', () => {
  it('merender label tier dinamis di /admin/users tanpa melabeli paket baru sebagai FREE', () => {
    expect(getUserTierBadgeMeta('comply_monthly', 'Skincluv Comply').label).toBe('Skincluv Comply')
    expect(getUserTierBadgeMeta('comply_monthly').label).toBe('Skincluv Comply')
    expect(getUserTierBadgeMeta('brand_suite_monthly', 'Skincluv Brand Suite').label).toBe(
      'Skincluv Brand Suite'
    )
    expect(getUserTierBadgeMeta('free', 'Free').label).toBe('FREE')
    expect(getUserTierBadgeMeta('glow').label).toBe('GLOW')
    expect(getUserTierBadgeMeta('premium').label).toBe('PRO')

    const kpiGrid = readRepo('src/components/admin/users/AdminUsersKpiGrid.tsx')
    expect(kpiGrid).not.toMatch(/Misi Glow/i)
    const usersTypes = readRepo('src/components/admin/users/types.ts')
    expect(usersTypes).not.toMatch(/\bmisi\b/i)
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

  it('menjamin safeRewrite mengisi provider_id, input_tokens, output_tokens & health probe bersih', () => {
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
  })

  it('menjamin aturan kepatuhan read+toggle only, fitur beku terdeteksi, & Migrasi 107 valid', () => {
    const rulesService = readRepo('src/components/admin/compliance-rules/complianceRulesService.ts')
    expect(rulesService).not.toMatch(/\.insert\(|\.delete\(/)

    const rulesPanel = readRepo('src/components/admin/compliance-rules/AdminComplianceRulesPanel.tsx')
    expect(rulesPanel).not.toMatch(/<textarea|type="submit"/i)

    expect(isFrozenFeature('face_analysis')).toBe(true)
    expect(isFrozenFeature('face_validation')).toBe(true)
    expect(isFrozenFeature('ingredient_scan')).toBe(false)
    expect(getSettlementLabelMeta('ADMIN_COMPED').shortLabel).toBe('Partner')

    const mig107 = readRepo('supabase/migrations/20240001000107_admin_sintesis_fixes.sql')
    expect(mig107).toContain('DROP FUNCTION IF EXISTS public.admin_manual_create_and_settle_pass(uuid, text, text)')
    expect(mig107).toContain('p_duration_days integer DEFAULT 30')
    expect(mig107).toContain('p_is_comped     boolean DEFAULT false')
    expect(mig107).toContain("COALESCE(settlement_type, '') <> 'ADMIN_COMPED'")
  })
})
