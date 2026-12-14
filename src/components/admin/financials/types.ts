export type FinancialPeriod = 'MTD' | 'LAST_MONTH' | 'LAST_30_DAYS' | 'ALL_TIME' | 'CUSTOM'

export type ProviderCategory = 'llm' | 'search' | 'email' | 'infra' | 'marketing' | 'other'
export type ProviderBillingType = 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'

export const FALLBACK_USD_TO_IDR = 16000
export const DEPOSITS_PAGE_SIZE = 50

export const PROVIDER_CATEGORY_OPTIONS: ReadonlyArray<{ value: ProviderCategory; label: string }> = [
  { value: 'marketing', label: 'Marketing & Desain Promosi' },
  { value: 'infra', label: 'Infrastruktur & Server' },
  { value: 'email', label: 'Layanan Email & Notifikasi' },
  { value: 'search', label: 'Search Engine / Riset' },
  { value: 'llm', label: 'LLM / AI Model' },
  { value: 'other', label: 'Lainnya' },
]

export const PROVIDER_BILLING_OPTIONS: ReadonlyArray<{ value: ProviderBillingType; label: string }> = [
  { value: 'prepaid_usd', label: 'Prepaid USD (Deposit Saldo Dolar)' },
  { value: 'prepaid_tokens', label: 'Prepaid Token (Beli Kuota Token)' },
  { value: 'postpaid_usd', label: 'Postpaid USD (Tagihan Akhir Bulan)' },
  { value: 'free_tier', label: 'Free Tier (Kuota Gratis Provider)' },
]

export const BILLING_TYPE_LABEL_MAP: Record<ProviderBillingType, string> = {
  prepaid_usd: 'Prepaid USD',
  prepaid_tokens: 'Token Pack',
  postpaid_usd: 'Postpaid USD',
  free_tier: 'Free Tier',
}

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'Kartu Kredit Bisnis', label: 'Kartu Kredit Bisnis (Visa / Mastercard)' },
  { value: 'Transfer Bank / VA', label: 'Transfer Bank (BCA / Mandiri)' },
  { value: 'Jenius / Debit Visa', label: 'Jenius / Bank Jago (Debit Visa)' },
  { value: 'PayPal', label: 'PayPal' },
  { value: 'Lainnya', label: 'Lainnya' },
] as const

export interface FinancialPeriodMetrics {
  revenue_idr: number
  paid_invoices_count: number
  cost_usd: number
  total_calls: number
  total_tokens: number
  input_tokens: number
  output_tokens: number
  deposit_paid_idr: number
  deposit_credited_usd: number
  deposit_credited_tokens: number
  deposits_count: number
}

export interface FeatureBreakdownItem {
  feature_id: string
  slug: string
  name: string
  credit_cost: number
  calls: number
  total_tokens: number
  min_tokens: number
  max_tokens: number
  input_tokens: number
  output_tokens: number
  cost_usd: number
}

export interface ProviderRunwayItem {
  provider_id: string
  provider_name: string
  category: ProviderCategory
  billing_type: ProviderBillingType
  currency: string
  total_paid_idr: number
  total_credited_usd: number
  total_credited_tokens: number
  total_cost_usd: number
  total_tokens_used: number
  remaining_usd: number | null
  remaining_tokens: number | null
  average_effective_rate_idr: number | null
  calls_total: number
  burn_7d_usd: number
  burn_7d_tokens: number
  burn_7d_calls: number
  burn_30d_usd: number
  burn_30d_tokens: number
  burn_30d_calls: number
}

export interface DailySeriesPoint {
  date: string
  revenue_idr: number
  cost_usd: number
  deposits_idr: number
  calls: number
}

export interface AdminFinancialSummary {
  wac_rate_idr: number
  wac_rate_source: 'deposits' | 'fallback_default'
  current: FinancialPeriodMetrics
  previous: FinancialPeriodMetrics | null
  feature_breakdown: FeatureBreakdownItem[]
  provider_runway: ProviderRunwayItem[]
  daily_series: DailySeriesPoint[]
}

export interface PeriodRange {
  startIso: string | null
  endIso: string | null
  prevStartIso: string | null
  prevEndIso: string | null
  daysInPeriod: number
  label: string
  comparisonLabel: string
  isValidCustomRange: boolean
}

export interface DeltaResult {
  pct: number
  text: string
  direction: 'up' | 'down' | 'flat'
}

export interface AiProviderRecord {
  id: string
  name: string
  category: ProviderCategory
  billing_type: ProviderBillingType
  currency: string
  is_active: boolean
  website_url: string | null
}

export interface JoinedProviderMeta {
  name: string
  billing_type: ProviderBillingType
  category: ProviderCategory
}

export interface ProviderDepositRecord {
  id: string
  provider_id: string
  amount_paid_idr: number
  credited_amount_usd: number
  credited_tokens: number
  effective_rate_idr: number | null
  invoice_number: string | null
  payment_method: string | null
  deposited_at: string
  notes: string | null
  created_at: string
  providerMeta: JoinedProviderMeta | null
}

export interface DepositFormState {
  provider_id: string
  amount_paid_idr: string
  credited_amount_usd: string
  credited_tokens: string
  invoice_number: string
  payment_method: string
  deposited_at: string
  notes: string
}

export interface VendorFormState {
  id: string
  name: string
  category: ProviderCategory
  billing_type: ProviderBillingType
  website_url: string
}

export interface ProviderRunwayCardModel {
  item: ProviderRunwayItem
  effectiveRate: number
  dailyBurnUsd: number
  dailyBurnTokens: number
  remainingIdr: number | null
  runwayDays: number | null
  runwayStatus: 'healthy' | 'warning' | 'critical' | 'exhausted' | 'idle'
  runwayLabel: string
  percentUsed: number
}

export interface FinancialFeedback {
  type: 'success' | 'error'
  message: string
}
