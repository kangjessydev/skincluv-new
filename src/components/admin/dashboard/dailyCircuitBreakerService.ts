// src/components/admin/dashboard/dailyCircuitBreakerService.ts
// Frontend reader mirroring supabase/functions/_shared/circuitBreaker.ts (WIB 00:00 reset, all statuses).

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  evaluateDailyBreakerStatus,
  getWibDayStartIso,
  type DailyBreakerEvaluation,
} from './dailyCircuitBreakerHelpers'

export {
  DAILY_AI_REQUEST_CAP,
  DAILY_AI_SPEND_CAP_USD,
  evaluateDailyBreakerStatus,
  getWibDayStartIso,
  type DailyBreakerEvaluation,
  type DailyBreakerLevel,
} from './dailyCircuitBreakerHelpers'

export async function fetchDailyCircuitBreakerStatus(): Promise<DailyBreakerEvaluation> {
  const dayStartIso = getWibDayStartIso()
  const { data, count, error } = await supabase
    .from('ai_request_logs')
    .select('cost_usd', { count: 'exact' })
    .gte('created_at', dayStartIso)
    .limit(1000)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal membaca log biaya AI harian.'))
  }

  const rows = data ?? []
  const spentUsdToday = rows.reduce((sum, row) => {
    const val =
      typeof row.cost_usd === 'number'
        ? row.cost_usd
        : Number.parseFloat(String(row.cost_usd ?? '0'))
    return Number.isFinite(val) && val > 0 ? sum + val : sum
  }, 0)

  const totalCount = typeof count === 'number' ? count : rows.length
  return evaluateDailyBreakerStatus(spentUsdToday, totalCount)
}
