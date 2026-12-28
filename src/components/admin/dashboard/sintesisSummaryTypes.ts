// src/components/admin/dashboard/sintesisSummaryTypes.ts
// 1:1 contract parser for RPC `public.admin_get_sintesis_funnel_summary()` (Migration 111).

export interface PlgTodaySummary {
  script_checks: number
  inci_checks: number
  safe_rewrites_month: number
  anon_quota_hits_today: number
}

export interface SubscribersSummary {
  comply_active: number
  brand_suite_active: number
  founding_partner_active: number
  expiring_7d_count: number
}

export interface WidgetsSummary {
  published_count: number
  total_skus: number
}

export interface RecentUnpaidInvoiceItem {
  id: string
  merchant_ref: string
  plan: string
  amount_idr: number
  customer_name: string
  created_at: string
  expired_at: string | null
}

export interface ExpiringPromoItem {
  id: string
  slug: string
  name: string
  price_idr: number
  original_price_idr: number
  promo_badge: string | null
  promo_ends_at: string
  is_expired: boolean
}

export interface ActionQueueSummary {
  open_cs_messages: number | null
  unpaid_invoices_7d_count: number | null
  recent_unpaid_invoices: RecentUnpaidInvoiceItem[]
  expiring_promos_7d: ExpiringPromoItem[]
}

export interface SintesisFunnelSummary {
  generated_at: string
  wib_date: string
  wib_month: string
  plg_today: PlgTodaySummary
  subscribers: SubscribersSummary
  widgets: WidgetsSummary
  action_queue: ActionQueueSummary
  revenue_month_idr: number | null
  paid_invoices_month_count: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toInt(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return Math.trunc(parsed)
  }
  return fallback
}

function toNullableInt(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return Math.trunc(parsed)
  }
  return null
}

function toStr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function parseUnpaidInvoices(raw: unknown): RecentUnpaidInvoiceItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(isRecord)
    .map((item) => ({
      id: toStr(item.id),
      merchant_ref: toStr(item.merchant_ref),
      plan: toStr(item.plan),
      amount_idr: toInt(item.amount_idr),
      customer_name: toStr(item.customer_name, 'Pelanggan'),
      created_at: toStr(item.created_at),
      expired_at: typeof item.expired_at === 'string' ? item.expired_at : null,
    }))
    .filter((item) => item.id.length > 0)
}

function parseExpiringPromos(raw: unknown): ExpiringPromoItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(isRecord)
    .map((item) => ({
      id: toStr(item.id),
      slug: toStr(item.slug),
      name: toStr(item.name),
      price_idr: toInt(item.price_idr),
      original_price_idr: toInt(item.original_price_idr),
      promo_badge: typeof item.promo_badge === 'string' ? item.promo_badge : null,
      promo_ends_at: toStr(item.promo_ends_at),
      is_expired: item.is_expired === true,
    }))
    .filter((item) => item.id.length > 0)
}

export function parseSintesisFunnelSummary(raw: unknown): SintesisFunnelSummary | null {
  if (!isRecord(raw)) return null
  const plg = isRecord(raw.plg_today) ? raw.plg_today : null
  const subs = isRecord(raw.subscribers) ? raw.subscribers : null
  const widgets = isRecord(raw.widgets) ? raw.widgets : null
  const queue = isRecord(raw.action_queue) ? raw.action_queue : null
  if (!plg || !subs || !widgets || !queue) return null

  return {
    generated_at: toStr(raw.generated_at),
    wib_date: toStr(raw.wib_date),
    wib_month: toStr(raw.wib_month),
    plg_today: {
      script_checks: toInt(plg.script_checks),
      inci_checks: toInt(plg.inci_checks),
      safe_rewrites_month: toInt(plg.safe_rewrites_month),
      anon_quota_hits_today: toInt(plg.anon_quota_hits_today),
    },
    subscribers: {
      comply_active: toInt(subs.comply_active),
      brand_suite_active: toInt(subs.brand_suite_active),
      founding_partner_active: toInt(subs.founding_partner_active),
      expiring_7d_count: toInt(subs.expiring_7d_count),
    },
    widgets: {
      published_count: toInt(widgets.published_count),
      total_skus: toInt(widgets.total_skus),
    },
    action_queue: {
      open_cs_messages: toNullableInt(queue.open_cs_messages),
      unpaid_invoices_7d_count: toNullableInt(queue.unpaid_invoices_7d_count),
      recent_unpaid_invoices: parseUnpaidInvoices(queue.recent_unpaid_invoices),
      expiring_promos_7d: parseExpiringPromos(queue.expiring_promos_7d),
    },
    revenue_month_idr: toNullableInt(raw.revenue_month_idr),
    paid_invoices_month_count: toNullableInt(raw.paid_invoices_month_count),
  }
}

const MONTH_LABELS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const

export function formatWibMonthLabel(wibMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(wibMonth.trim())
  if (!match) return wibMonth || 'Bulan Ini'
  const monthIdx = Number(match[2]) - 1
  const label = MONTH_LABELS_ID[monthIdx]
  return label ? `${label} ${match[1]}` : wibMonth
}

export function formatPlanShortLabel(plan: string): string {
  const normalized = plan.trim().toLowerCase()
  if (normalized === 'comply_monthly' || normalized === 'comply') return 'Comply'
  if (normalized === 'brand_suite_monthly' || normalized === 'brand_suite') return 'Brand Suite'
  return plan || '-'
}
