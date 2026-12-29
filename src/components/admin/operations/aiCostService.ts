// src/components/admin/operations/aiCostService.ts
// Lean Sintesis AI cost & revenue summary loader powered by `get_admin_financial_summary`.

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  parseLeanAiCostSummary,
  type AiCostPeriodRange,
  type LeanAiCostSummary,
} from './aiCostHelpers'

export {
  buildAiCostPeriodRange,
  FALLBACK_USD_TO_IDR,
  formatUsd,
  mapSintesisFeatureLabel,
  parseLeanAiCostSummary,
  type AiCostPeriodPreset,
  type AiCostPeriodRange,
  type LeanAiCostSummary,
  type LeanDailyCostRow,
  type LeanFeatureCostRow,
} from './aiCostHelpers'

export async function fetchLeanAiCostSummary(
  range: AiCostPeriodRange
): Promise<LeanAiCostSummary> {
  const { data, error } = await supabase.rpc('get_admin_financial_summary', {
    p_start: range.startIso,
    p_end: range.endIso,
    p_prev_start: null,
    p_prev_end: null,
  })

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat ringkasan biaya AI dan omzet.'))
  }

  return parseLeanAiCostSummary(data)
}
