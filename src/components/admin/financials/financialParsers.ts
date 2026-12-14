import {
  FALLBACK_USD_TO_IDR,
  type AdminFinancialSummary,
  type FinancialPeriodMetrics,
  type JoinedProviderMeta,
  type ProviderBillingType,
  type ProviderCategory,
} from './types'

function asObj(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : Number.NaN
  return Number.isFinite(n) ? n : fallback
}

function nullableNum(v: unknown): number | null {
  if (v === null || v === undefined) return null
  const n = num(v, Number.NaN)
  return Number.isFinite(n) ? n : null
}

export function parseCategory(v: unknown): ProviderCategory {
  if (v === 'llm' || v === 'search' || v === 'email' || v === 'infra' || v === 'marketing') return v
  return 'other'
}

export function parseBillingType(v: unknown): ProviderBillingType {
  if (v === 'prepaid_usd' || v === 'prepaid_tokens' || v === 'postpaid_usd' || v === 'free_tier') {
    return v
  }
  return 'prepaid_usd'
}

function parseMetrics(raw: unknown): FinancialPeriodMetrics {
  const o = asObj(raw)
  return {
    revenue_idr: num(o?.revenue_idr),
    paid_invoices_count: num(o?.paid_invoices_count),
    cost_usd: num(o?.cost_usd),
    total_calls: num(o?.total_calls),
    total_tokens: num(o?.total_tokens),
    input_tokens: num(o?.input_tokens),
    output_tokens: num(o?.output_tokens),
    deposit_paid_idr: num(o?.deposit_paid_idr),
    deposit_credited_usd: num(o?.deposit_credited_usd),
    deposit_credited_tokens: num(o?.deposit_credited_tokens),
    deposits_count: num(o?.deposits_count),
  }
}

export function extractJoinedProvider(raw: unknown): JoinedProviderMeta | null {
  const item = asObj(Array.isArray(raw) ? raw[0] : raw)
  if (!item || typeof item.name !== 'string') return null
  return {
    name: item.name,
    billing_type: parseBillingType(item.billing_type),
    category: parseCategory(item.category),
  }
}

export function parseAdminFinancialSummary(raw: unknown): AdminFinancialSummary {
  const o = asObj(raw)
  const wacRate = num(o?.wac_rate_idr, FALLBACK_USD_TO_IDR)
  const rawFeatures = Array.isArray(o?.feature_breakdown) ? o.feature_breakdown : []
  const rawRunway = Array.isArray(o?.provider_runway) ? o.provider_runway : []
  const rawSeries = Array.isArray(o?.daily_series) ? o.daily_series : []

  return {
    wac_rate_idr: wacRate > 0 ? wacRate : FALLBACK_USD_TO_IDR,
    wac_rate_source: o?.wac_rate_source === 'deposits' ? 'deposits' : 'fallback_default',
    current: parseMetrics(o?.current),
    previous: asObj(o?.previous) ? parseMetrics(o?.previous) : null,
    feature_breakdown: rawFeatures.map((row) => {
      const f = asObj(row)
      return {
        feature_id: typeof f?.feature_id === 'string' ? f.feature_id : '',
        slug: typeof f?.slug === 'string' ? f.slug : '',
        name: typeof f?.name === 'string' ? f.name : '',
        credit_cost: num(f?.credit_cost),
        calls: num(f?.calls),
        total_tokens: num(f?.total_tokens),
        min_tokens: num(f?.min_tokens),
        max_tokens: num(f?.max_tokens),
        input_tokens: num(f?.input_tokens),
        output_tokens: num(f?.output_tokens),
        cost_usd: num(f?.cost_usd),
      }
    }),
    provider_runway: rawRunway.map((row) => {
      const p = asObj(row)
      return {
        provider_id: typeof p?.provider_id === 'string' ? p.provider_id : '',
        provider_name: typeof p?.provider_name === 'string' ? p.provider_name : '',
        category: parseCategory(p?.category),
        billing_type: parseBillingType(p?.billing_type),
        currency: typeof p?.currency === 'string' ? p.currency : 'USD',
        total_paid_idr: num(p?.total_paid_idr),
        total_credited_usd: num(p?.total_credited_usd),
        total_credited_tokens: num(p?.total_credited_tokens),
        total_cost_usd: num(p?.total_cost_usd),
        total_tokens_used: num(p?.total_tokens_used),
        remaining_usd: nullableNum(p?.remaining_usd),
        remaining_tokens: nullableNum(p?.remaining_tokens),
        average_effective_rate_idr: nullableNum(p?.average_effective_rate_idr),
        calls_total: num(p?.calls_total),
        burn_7d_usd: num(p?.burn_7d_usd),
        burn_7d_tokens: num(p?.burn_7d_tokens),
        burn_7d_calls: num(p?.burn_7d_calls),
        burn_30d_usd: num(p?.burn_30d_usd),
        burn_30d_tokens: num(p?.burn_30d_tokens),
        burn_30d_calls: num(p?.burn_30d_calls),
      }
    }),
    daily_series: rawSeries.map((row) => {
      const d = asObj(row)
      return {
        date: typeof d?.date === 'string' ? d.date : '',
        revenue_idr: num(d?.revenue_idr),
        cost_usd: num(d?.cost_usd),
        deposits_idr: num(d?.deposits_idr),
        calls: num(d?.calls),
      }
    }),
  }
}
