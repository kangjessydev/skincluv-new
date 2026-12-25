// _shared/circuitBreaker.ts
// Daily global AI spend & request circuit breaker (ADR 005 — Stage 0 T0.2).

export const DEFAULT_DAILY_SPEND_CAP_USD = 0.15
export const DEFAULT_DAILY_REQUEST_CAP = 500
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

export interface CircuitBreakerConfig {
  dailySpendCapUsd: number
  dailyRequestCap: number
}

export interface CircuitBreakerStatus {
  allowed: boolean
  reason: 'ok' | 'spend_cap_exceeded' | 'request_cap_exceeded'
  spentUsdToday: number
  requestCountToday: number
  dailySpendCapUsd: number
  dailyRequestCap: number
}

export function getWibDayStartIso(now: Date = new Date()): string {
  const wibNow = new Date(now.getTime() + WIB_OFFSET_MS)
  const wibDayStartUtcMs =
    Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()) - WIB_OFFSET_MS
  return new Date(wibDayStartUtcMs).toISOString()
}

export function parseCircuitBreakerConfig(
  spendCapEnv?: string,
  requestCapEnv?: string
): CircuitBreakerConfig {
  const parsedSpend = spendCapEnv ? Number.parseFloat(spendCapEnv) : Number.NaN
  const parsedReq = requestCapEnv ? Number.parseInt(requestCapEnv, 10) : Number.NaN

  return {
    dailySpendCapUsd:
      Number.isFinite(parsedSpend) && parsedSpend > 0 ? parsedSpend : DEFAULT_DAILY_SPEND_CAP_USD,
    dailyRequestCap:
      Number.isInteger(parsedReq) && parsedReq > 0 ? parsedReq : DEFAULT_DAILY_REQUEST_CAP,
  }
}

export function evaluateDailyCircuitBreaker(
  spentUsdToday: number,
  requestCountToday: number,
  config: CircuitBreakerConfig
): CircuitBreakerStatus {
  const safeSpent = Number.isFinite(spentUsdToday) && spentUsdToday > 0 ? spentUsdToday : 0
  const safeCount =
    Number.isFinite(requestCountToday) && requestCountToday > 0 ? Math.floor(requestCountToday) : 0

  if (safeSpent >= config.dailySpendCapUsd) {
    return {
      allowed: false,
      reason: 'spend_cap_exceeded',
      spentUsdToday: safeSpent,
      requestCountToday: safeCount,
      dailySpendCapUsd: config.dailySpendCapUsd,
      dailyRequestCap: config.dailyRequestCap,
    }
  }

  if (safeCount >= config.dailyRequestCap) {
    return {
      allowed: false,
      reason: 'request_cap_exceeded',
      spentUsdToday: safeSpent,
      requestCountToday: safeCount,
      dailySpendCapUsd: config.dailySpendCapUsd,
      dailyRequestCap: config.dailyRequestCap,
    }
  }

  return {
    allowed: true,
    reason: 'ok',
    spentUsdToday: safeSpent,
    requestCountToday: safeCount,
    dailySpendCapUsd: config.dailySpendCapUsd,
    dailyRequestCap: config.dailyRequestCap,
  }
}

export interface MinimalSupabaseClient {
  from: (table: string) => {
    select: (columns: string) => {
      gte: (column: string, value: string) => Promise<{
        data: Array<{ cost_usd?: number | string | null }> | null
        error: { message?: string } | null
      }>
    }
  }
}

export async function checkDailyCircuitBreaker(
  supabaseService: MinimalSupabaseClient,
  config?: CircuitBreakerConfig,
  now: Date = new Date()
): Promise<CircuitBreakerStatus> {
  const envSpend = typeof Deno !== 'undefined' ? Deno.env.get('DAILY_AI_SPEND_CAP_USD') : undefined
  const envReq = typeof Deno !== 'undefined' ? Deno.env.get('DAILY_AI_REQUEST_CAP') : undefined
  const resolvedConfig = config ?? parseCircuitBreakerConfig(envSpend, envReq)

  const dayStartIso = getWibDayStartIso(now)
  const { data, error } = await supabaseService
    .from('ai_request_logs')
    .select('cost_usd')
    .gte('created_at', dayStartIso)

  if (error) {
    console.warn('[circuitBreaker] Failed to query daily AI logs; failing open conservatively:', error.message)
    return evaluateDailyCircuitBreaker(0, 0, resolvedConfig)
  }

  const rows = data ?? []
  const spentUsdToday = rows.reduce((sum, row) => {
    const val = typeof row.cost_usd === 'number' ? row.cost_usd : Number.parseFloat(String(row.cost_usd ?? '0'))
    return Number.isFinite(val) && val > 0 ? sum + val : sum
  }, 0)

  return evaluateDailyCircuitBreaker(spentUsdToday, rows.length, resolvedConfig)
}
