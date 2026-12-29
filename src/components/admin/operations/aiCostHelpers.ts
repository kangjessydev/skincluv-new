// src/components/admin/operations/aiCostHelpers.ts
// Pure, Supabase-free helpers & constants for Sintesis AI Cost & System Vault.

export const GEMINI_VAULT_SECRET_NAME = 'gemini_api_key'
export const SINTESIS_RUNTIME_MODEL = 'gemini-3.5-flash-lite'
export const SINTESIS_DAILY_CAPS_LABEL = '$0.15 USD / 500 permintaan per hari (WIB)'

export type AiCostPeriodPreset = '7D' | 'MTD' | '30D'

export interface AiCostPeriodRange {
  preset: AiCostPeriodPreset
  label: string
  startIso: string
  endIso: string
}

export interface LeanFeatureCostRow {
  slug: string
  label: string
  note: string | null
  calls: number
  totalTokens: number
  costUsd: number
  costIdr: number
}

export interface LeanDailyCostRow {
  date: string
  revenueIdr: number
  costUsd: number
  costIdr: number
  calls: number
}

export interface LeanAiCostSummary {
  wacRateIdr: number
  isFallbackRate: boolean
  revenueIdr: number
  paidInvoicesCount: number
  costUsd: number
  costIdr: number
  netAfterAiIdr: number
  totalCalls: number
  totalTokens: number
  featureRows: LeanFeatureCostRow[]
  dailySeries: LeanDailyCostRow[]
}

export const FALLBACK_USD_TO_IDR = 18_500
const DECOMMISSIONED_B2C_SLUGS = new Set(['face_validation', 'face_analysis', 'ingredient_scan'])
const HIDDEN_ZERO_CALL_SLUGS = new Set(['universal_ai'])

function formatWibYmd(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const base = new Date(`${ymd}T00:00:00Z`)
  base.setUTCDate(base.getUTCDate() + deltaDays)
  return base.toISOString().slice(0, 10)
}

export function buildAiCostPeriodRange(
  preset: AiCostPeriodPreset,
  now: Date = new Date()
): AiCostPeriodRange {
  const todayYmd = formatWibYmd(now)
  const endIso = `${todayYmd}T23:59:59.999+07:00`

  if (preset === '7D') {
    const startYmd = addDaysToYmd(todayYmd, -6)
    return { preset, label: '7 Hari Terakhir', startIso: `${startYmd}T00:00:00+07:00`, endIso }
  }

  if (preset === '30D') {
    const startYmd = addDaysToYmd(todayYmd, -29)
    return { preset, label: '30 Hari Terakhir', startIso: `${startYmd}T00:00:00+07:00`, endIso }
  }

  const monthStartYmd = `${todayYmd.slice(0, 7)}-01`
  return {
    preset: 'MTD',
    label: 'Bulan Ini (WIB)',
    startIso: `${monthStartYmd}T00:00:00+07:00`,
    endIso,
  }
}

export function formatUsd(val: number, decimals = 2): string {
  const safe = Number.isFinite(val) && val !== 0 ? val : 0
  if (safe < 0) return `-$${Math.abs(safe).toFixed(decimals)}`
  return `$${safe.toFixed(decimals)}`
}

export function mapSintesisFeatureLabel(
  slug: string,
  rawName: string
): { label: string; note: string | null } {
  const normalized = slug.trim().toLowerCase()
  if (normalized === 'chatbot' || normalized === 'safe_rewrite') {
    return {
      label: 'Tulis Ulang Aman (AI)',
      note: 'Model gemini-3.5-flash-lite pada fitur Pre-Check Naskah',
    }
  }
  if (normalized === 'ingredient_scan') {
    return {
      label: 'Analisis Komposisi INCI',
      note: 'Pemakaian histori fitur analisis kemasan',
    }
  }
  return {
    label: rawName.trim() || slug,
    note: null,
  }
}

function asObj(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null
}

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : Number.NaN
  return Number.isFinite(n) ? n : fallback
}

export function parseLeanAiCostSummary(raw: unknown): LeanAiCostSummary {
  const obj = asObj(raw)
  const curr = asObj(obj?.current)
  const rawRate = toNum(obj?.wac_rate_idr, 0)
  const isFallbackRate = !(rawRate > 0)
  const wacRateIdr = isFallbackRate ? FALLBACK_USD_TO_IDR : rawRate

  const revenueIdr = Math.round(toNum(curr?.revenue_idr))
  const paidInvoicesCount = Math.trunc(toNum(curr?.paid_invoices_count))
  const costUsd = toNum(curr?.cost_usd)
  const costIdr = Math.round(costUsd * wacRateIdr)
  const totalCalls = Math.trunc(toNum(curr?.total_calls))
  const totalTokens = Math.trunc(toNum(curr?.total_tokens))

  const rawFeatures = Array.isArray(obj?.feature_breakdown) ? obj.feature_breakdown : []
  const featureRows: LeanFeatureCostRow[] = rawFeatures
    .map((entry) => {
      const f = asObj(entry)
      const slug = typeof f?.slug === 'string' ? f.slug.trim().toLowerCase() : ''
      const rawName = typeof f?.name === 'string' ? f.name : ''
      const calls = Math.trunc(toNum(f?.calls))
      const fCostUsd = toNum(f?.cost_usd)
      const mapped = mapSintesisFeatureLabel(slug, rawName)
      return {
        slug,
        label: mapped.label,
        note: mapped.note,
        calls,
        totalTokens: Math.trunc(toNum(f?.total_tokens)),
        costUsd: fCostUsd,
        costIdr: Math.round(fCostUsd * wacRateIdr),
      }
    })
    .filter(
      (row) =>
        row.slug.length > 0 &&
        !DECOMMISSIONED_B2C_SLUGS.has(row.slug) &&
        (row.calls > 0 || !HIDDEN_ZERO_CALL_SLUGS.has(row.slug))
    )
    .sort((a, b) => b.calls - a.calls || b.costUsd - a.costUsd)

  const rawSeries = Array.isArray(obj?.daily_series) ? obj.daily_series : []
  const dailySeries: LeanDailyCostRow[] = rawSeries
    .map((entry) => {
      const d = asObj(entry)
      const dayCostUsd = toNum(d?.cost_usd)
      return {
        date: typeof d?.date === 'string' ? d.date : '',
        revenueIdr: Math.round(toNum(d?.revenue_idr)),
        costUsd: dayCostUsd,
        costIdr: Math.round(dayCostUsd * wacRateIdr),
        calls: Math.trunc(toNum(d?.calls)),
      }
    })
    .filter((row) => row.date.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))

  return {
    wacRateIdr,
    isFallbackRate,
    revenueIdr,
    paidInvoicesCount,
    costUsd,
    costIdr,
    netAfterAiIdr: revenueIdr - costIdr,
    totalCalls,
    totalTokens,
    featureRows,
    dailySeries,
  }
}
