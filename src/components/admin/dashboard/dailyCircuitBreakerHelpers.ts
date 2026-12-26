// src/components/admin/dashboard/dailyCircuitBreakerHelpers.ts
// Pure Supabase-free daily AI circuit breaker math matching supabase/functions/_shared/circuitBreaker.ts.

export const DAILY_AI_SPEND_CAP_USD = 0.15
export const DAILY_AI_REQUEST_CAP = 500
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

export type DailyBreakerLevel = 'safe' | 'warning' | 'locked'

export interface DailyBreakerEvaluation {
  spentUsdToday: number
  requestCountToday: number
  dailySpendCapUsd: number
  dailyRequestCap: number
  spendPercent: number
  requestPercent: number
  level: DailyBreakerLevel
  label: 'Aman' | 'Waspada' | 'Terkunci'
  reason: 'ok' | 'spend_cap_exceeded' | 'request_cap_exceeded'
}

export function getWibDayStartIso(now: Date = new Date()): string {
  const wibNow = new Date(now.getTime() + WIB_OFFSET_MS)
  const wibDayStartUtcMs =
    Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()) - WIB_OFFSET_MS
  return new Date(wibDayStartUtcMs).toISOString()
}

export function evaluateDailyBreakerStatus(
  spentUsdToday: number,
  requestCountToday: number,
  dailySpendCapUsd: number = DAILY_AI_SPEND_CAP_USD,
  dailyRequestCap: number = DAILY_AI_REQUEST_CAP
): DailyBreakerEvaluation {
  const safeSpent = Number.isFinite(spentUsdToday) && spentUsdToday > 0 ? spentUsdToday : 0
  const safeCount =
    Number.isFinite(requestCountToday) && requestCountToday > 0 ? Math.floor(requestCountToday) : 0
  const spendPercent = dailySpendCapUsd > 0 ? Math.round((safeSpent / dailySpendCapUsd) * 100) : 0
  const requestPercent = dailyRequestCap > 0 ? Math.round((safeCount / dailyRequestCap) * 100) : 0

  if (safeSpent >= dailySpendCapUsd) {
    return {
      spentUsdToday: safeSpent,
      requestCountToday: safeCount,
      dailySpendCapUsd,
      dailyRequestCap,
      spendPercent,
      requestPercent,
      level: 'locked',
      label: 'Terkunci',
      reason: 'spend_cap_exceeded',
    }
  }

  if (safeCount >= dailyRequestCap) {
    return {
      spentUsdToday: safeSpent,
      requestCountToday: safeCount,
      dailySpendCapUsd,
      dailyRequestCap,
      spendPercent,
      requestPercent,
      level: 'locked',
      label: 'Terkunci',
      reason: 'request_cap_exceeded',
    }
  }

  if (safeSpent >= dailySpendCapUsd * 0.8 || safeCount >= dailyRequestCap * 0.8) {
    return {
      spentUsdToday: safeSpent,
      requestCountToday: safeCount,
      dailySpendCapUsd,
      dailyRequestCap,
      spendPercent,
      requestPercent,
      level: 'warning',
      label: 'Waspada',
      reason: 'ok',
    }
  }

  return {
    spentUsdToday: safeSpent,
    requestCountToday: safeCount,
    dailySpendCapUsd,
    dailyRequestCap,
    spendPercent,
    requestPercent,
    level: 'safe',
    label: 'Aman',
    reason: 'ok',
  }
}
