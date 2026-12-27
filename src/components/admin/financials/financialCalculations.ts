import type {
  AdminFinancialSummary,
  DeltaResult,
  FeatureBreakdownItem,
  ProviderRunwayCardModel,
  ProviderRunwayItem,
} from './types'

export function calcDelta(curr: number, prev: number | null): DeltaResult | null {
  if (prev === null) return null
  if (prev === 0) {
    if (curr === 0) return { pct: 0, text: '0%', direction: 'flat' }
    if (curr > 0) return { pct: 100, text: '+100%', direction: 'up' }
    return { pct: -100, text: '-100%', direction: 'down' }
  }
  const pct = ((curr - prev) / Math.abs(prev)) * 100
  return {
    pct,
    text: `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
  }
}

export interface MacroFinancialsResult {
  wacRate: number
  totalRevenueIdr: number
  paidInvoicesCount: number
  totalCostUsd: number
  totalCostIdr: number
  grossProfitIdr: number
  grossMarginPercent: number | null
  totalTokens: number
  totalCalls: number
  avgTokenPerCall: number
  avgCostPerCallIdr: string
  dailyBurnUsd: number
  dailyTokens: number
  depositPaidIdr: number
  depositCreditedUsd: number
  depositCreditedTokens: number
  depositsCount: number
  prevRevenueIdr: number | null
  prevCostUsd: number | null
  prevGrossProfitIdr: number | null
  deltaRevenue: DeltaResult | null
  deltaCost: DeltaResult | null
  deltaProfit: DeltaResult | null
  deltaCalls: DeltaResult | null
  deltaDeposits: DeltaResult | null
}

export function computeMacroFinancials(
  summary: AdminFinancialSummary,
  daysInPeriod: number
): MacroFinancialsResult {
  const { current, previous, wac_rate_idr } = summary
  const safeDays = Math.max(1, daysInPeriod)
  const totalCostIdr = current.cost_usd * wac_rate_idr
  const grossProfitIdr = current.revenue_idr - totalCostIdr
  const grossMarginPercent =
    current.revenue_idr > 0 ? Number(((grossProfitIdr / current.revenue_idr) * 100).toFixed(1)) : null

  const avgTokenPerCall =
    current.total_calls > 0 ? Math.round(current.total_tokens / current.total_calls) : 0
  const avgCostPerCallIdr =
    current.total_calls > 0 ? (totalCostIdr / current.total_calls).toFixed(1) : '0'

  const prevRevenueIdr = previous ? previous.revenue_idr : null
  const prevCostUsd = previous ? previous.cost_usd : null
  const prevCostIdr = prevCostUsd !== null ? prevCostUsd * wac_rate_idr : null
  const prevGrossProfitIdr =
    prevRevenueIdr !== null && prevCostIdr !== null ? prevRevenueIdr - prevCostIdr : null

  return {
    wacRate: wac_rate_idr,
    totalRevenueIdr: current.revenue_idr,
    paidInvoicesCount: current.paid_invoices_count,
    totalCostUsd: current.cost_usd,
    totalCostIdr,
    grossProfitIdr,
    grossMarginPercent,
    totalTokens: current.total_tokens,
    totalCalls: current.total_calls,
    avgTokenPerCall,
    avgCostPerCallIdr,
    dailyBurnUsd: current.cost_usd / safeDays,
    dailyTokens: Math.round(current.total_tokens / safeDays),
    depositPaidIdr: current.deposit_paid_idr,
    depositCreditedUsd: current.deposit_credited_usd,
    depositCreditedTokens: current.deposit_credited_tokens,
    depositsCount: current.deposits_count,
    prevRevenueIdr,
    prevCostUsd,
    prevGrossProfitIdr,
    deltaRevenue: calcDelta(current.revenue_idr, prevRevenueIdr),
    deltaCost: calcDelta(current.cost_usd, prevCostUsd),
    deltaProfit: calcDelta(grossProfitIdr, prevGrossProfitIdr),
    deltaCalls: calcDelta(current.total_calls, previous ? previous.total_calls : null),
    deltaDeposits: calcDelta(current.deposit_paid_idr, previous ? previous.deposit_paid_idr : null),
  }
}

function evaluateRunwayMetric(
  remaining: number,
  used: number,
  credited: number,
  dailyBurn: number,
  labels: { exhausted: string; noDeposit: string; zeroBurn: string }
): {
  runwayDays: number | null
  runwayStatus: ProviderRunwayCardModel['runwayStatus']
  runwayLabel: string
  percentUsed: number
} {
  const percentUsed =
    credited > 0 ? Math.min(100, Math.max(0, Math.round((used / credited) * 100))) : 0

  if (remaining <= 0 && used > 0) {
    return { runwayDays: 0, runwayStatus: 'exhausted', runwayLabel: labels.exhausted, percentUsed }
  }
  if (remaining <= 0 && credited === 0) {
    return { runwayDays: 0, runwayStatus: 'exhausted', runwayLabel: labels.noDeposit, percentUsed }
  }
  if (dailyBurn > 0) {
    const days = Math.floor(remaining / dailyBurn)
    const status = days <= 7 ? 'critical' : days <= 21 ? 'warning' : 'healthy'
    const prefix = days <= 7 ? 'Kritis' : days <= 21 ? 'Perhatian' : 'Aman'
    return { runwayDays: days, runwayStatus: status, runwayLabel: `${prefix} (~${days} hari)`, percentUsed }
  }
  if (credited > 0) {
    return { runwayDays: null, runwayStatus: 'healthy', runwayLabel: labels.zeroBurn, percentUsed }
  }
  return { runwayDays: null, runwayStatus: 'idle', runwayLabel: 'Belum Ada Pemakaian 7 Hari', percentUsed }
}

export interface ProviderRunwaySummary {
  cards: ProviderRunwayCardModel[]
  totalDepositPaidIdr: number
  totalCreditedUsd: number
  totalCreditedTokens: number
  totalUsedUsd: number
  totalUsedTokens: number
  totalRemainingUsd: number
  totalRemainingIdr: number
  totalRemainingTokens: number
  usdProviderCount: number
  tokenProviderCount: number
  hasCriticalAlert: boolean
}

export function computeProviderRunwayAnalytics(
  runway: ProviderRunwayItem[],
  wacRate: number
): ProviderRunwaySummary {
  let totalDepositPaidIdr = 0
  let totalCreditedUsd = 0
  let totalCreditedTokens = 0
  let totalUsedUsd = 0
  let totalUsedTokens = 0
  let totalRemainingUsd = 0
  let totalRemainingIdr = 0
  let totalRemainingTokens = 0
  let usdProviderCount = 0
  let tokenProviderCount = 0

  const cards: ProviderRunwayCardModel[] = runway.map((item) => {
    totalDepositPaidIdr += item.total_paid_idr
    totalCreditedUsd += item.total_credited_usd
    totalCreditedTokens += item.total_credited_tokens
    totalUsedUsd += item.total_cost_usd
    totalUsedTokens += item.total_tokens_used

    const effectiveRate =
      item.average_effective_rate_idr && item.average_effective_rate_idr > 0
        ? item.average_effective_rate_idr
        : wacRate
    const dailyBurnUsd = item.burn_7d_usd / 7
    const dailyBurnTokens = item.burn_7d_tokens / 7

    let remainingIdr: number | null = null
    let metric = {
      runwayDays: null as number | null,
      runwayStatus: 'idle' as ProviderRunwayCardModel['runwayStatus'],
      runwayLabel:
        item.billing_type === 'postpaid_usd'
          ? 'Postpaid (Billing Bulanan)'
          : 'Free Tier / Kuota Gratis',
      percentUsed: 0,
    }

    if (item.billing_type === 'prepaid_usd') {
      usdProviderCount += 1
      const remUsd = item.remaining_usd ?? item.total_credited_usd - item.total_cost_usd
      totalRemainingUsd += remUsd
      remainingIdr = remUsd * effectiveRate
      totalRemainingIdr += remainingIdr
      metric = evaluateRunwayMetric(remUsd, item.total_cost_usd, item.total_credited_usd, dailyBurnUsd, {
        exhausted: 'Saldo Minus / Habis',
        noDeposit: 'Belum Ada Deposit',
        zeroBurn: 'Aman (Burn $0 / Hari)',
      })
    } else if (item.billing_type === 'prepaid_tokens') {
      tokenProviderCount += 1
      const remTokens = item.remaining_tokens ?? item.total_credited_tokens - item.total_tokens_used
      totalRemainingTokens += remTokens
      metric = evaluateRunwayMetric(
        remTokens,
        item.total_tokens_used,
        item.total_credited_tokens,
        dailyBurnTokens,
        { exhausted: 'Token Habis', noDeposit: 'Belum Ada Paket Token', zeroBurn: 'Aman (Burn 0 Token)' }
      )
    }

    return { item, effectiveRate, dailyBurnUsd, dailyBurnTokens, remainingIdr, ...metric }
  })

  const hasCriticalAlert = cards.some((c) => {
    if (c.item.billing_type === 'prepaid_usd') {
      return c.runwayStatus === 'critical' || (c.runwayStatus === 'exhausted' && c.item.total_cost_usd > 0)
    }
    if (c.item.billing_type === 'prepaid_tokens') {
      return c.runwayStatus === 'critical' || (c.runwayStatus === 'exhausted' && c.item.total_tokens_used > 0)
    }
    return false
  })

  return {
    cards,
    totalDepositPaidIdr,
    totalCreditedUsd,
    totalCreditedTokens,
    totalUsedUsd,
    totalUsedTokens,
    totalRemainingUsd,
    totalRemainingIdr,
    totalRemainingTokens,
    usdProviderCount,
    tokenProviderCount,
    hasCriticalAlert,
  }
}

export function computeFeatureProfitability(
  feature: FeatureBreakdownItem,
  wacRate: number
): {
  avgTokens: number
  avgInput: number
  avgOutput: number
  avgCostIdr: string
  statusTone: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  statusLabel: string
} {
  const calls = feature.calls
  const avgTokens = calls > 0 ? Math.round(feature.total_tokens / calls) : 0
  const avgInput = calls > 0 ? Math.round(feature.input_tokens / calls) : 0
  const avgOutput = calls > 0 ? Math.round(feature.output_tokens / calls) : 0
  const avgCostNum = calls > 0 ? (feature.cost_usd * wacRate) / calls : 0
  const avgCostIdr = calls > 0 ? avgCostNum.toFixed(1) : '0'

  if (calls === 0) {
    return { avgTokens, avgInput, avgOutput, avgCostIdr, statusTone: 'neutral', statusLabel: 'Belum Ada Panggilan' }
  }
  if (feature.credit_cost === 0) {
    return { avgTokens, avgInput, avgOutput, avgCostIdr, statusTone: 'info', statusLabel: `Gatekeeper (~Rp ${avgCostIdr}/cek)` }
  }
  const perCredit = Math.round(avgCostNum / feature.credit_cost)
  return {
    avgTokens,
    avgInput,
    avgOutput,
    avgCostIdr,
    statusTone: perCredit > 200 ? 'warning' : 'success',
    statusLabel: `${perCredit > 200 ? 'Perlu Pantau' : 'Efisien'} (~Rp ${perCredit}/credit)`,
  }
}

export function isValidHttpUrl(raw: string): boolean {
  const clean = raw.trim()
  if (!clean) return true
  try {
    const parsed = new URL(clean)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function formatUsd(val: number, decimals = 2): string {
  const safe = Number.isFinite(val) ? val : 0
  const absFormatted = Math.abs(safe).toFixed(decimals)
  if (safe < 0 && Number(absFormatted) !== 0) return `-$${absFormatted}`
  return `$${absFormatted}`
}
