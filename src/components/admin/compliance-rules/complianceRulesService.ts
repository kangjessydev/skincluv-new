// src/components/admin/compliance-rules/complianceRulesService.ts
// Read + toggle is_active + Layer-0 RPC simulator for public.compliance_rules.

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export interface ComplianceRuleRow {
  id: string
  category: string
  pattern: string
  match_type: string
  severity: string
  regulation_ref: string
  reason_id: string
  safe_alternative_id: string
  is_active: boolean
  updated_at: string
}

export interface ComplianceSimulationFinding {
  rule_id: string
  matched_snippet: string
  category: string
  severity: string
  regulation_ref: string
  reason_id: string
  safe_alternative_id: string
}

export const COMPLIANCE_CATEGORY_LABELS: Record<string, string> = {
  bpom_overclaim: 'Overclaim BPOM',
  bpom_ingredient_limit: 'Batas Bahan BPOM',
  tiktok_ahr: 'TikTok AHR/CHR',
  halal_claim: 'Klaim Halal',
}

export async function fetchComplianceRules(): Promise<ComplianceRuleRow[]> {
  const { data, error } = await supabase
    .from('compliance_rules')
    .select(
      'id, category, pattern, match_type, severity, regulation_ref, reason_id, safe_alternative_id, is_active, updated_at'
    )
    .order('category', { ascending: true })
    .order('severity', { ascending: true })
    .order('pattern', { ascending: true })
    .limit(500)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat aturan kepatuhan.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    pattern: row.pattern,
    match_type: row.match_type,
    severity: row.severity,
    regulation_ref: row.regulation_ref,
    reason_id: row.reason_id,
    safe_alternative_id: row.safe_alternative_id,
    is_active: row.is_active,
    updated_at: row.updated_at,
  }))
}

export async function toggleComplianceRuleActive(
  ruleId: string,
  nextActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('compliance_rules')
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq('id', ruleId)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status aktif aturan kepatuhan.'))
  }
}

export async function evaluateComplianceTextForAdmin(
  inputText: string
): Promise<ComplianceSimulationFinding[]> {
  const trimmed = inputText.trim()
  if (!trimmed) return []
  if (trimmed.length > 5000) {
    throw new Error('Panjang naskah uji maksimal 5.000 karakter.')
  }

  const { data, error } = await supabase.rpc('evaluate_compliance_text', {
    p_input: trimmed,
  })

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Izin akses RPC evaluate_compliance_text belum aktif di server database. Jalankan push Migrasi 112 terlebih dahulu.'
      )
    }
    throw new Error(sanitizeAdminError(error, 'Gagal menjalankan simulasi evaluasi aturan.'))
  }

  return Array.isArray(data) ? data : []
}
