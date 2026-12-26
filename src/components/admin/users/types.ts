import { formatTierDisplayName } from '@/utils/tierPromoHelpers'

export type UserTierFilter = 'ALL' | 'FREE' | 'COMPLY_MONTHLY' | 'BRAND_SUITE_MONTHLY' | 'GLOW' | 'PRO' | (string & {})
export type UserRoleFilter =
  | 'ALL'
  | 'CUSTOMER'
  | 'SUPER'
  | 'TECH'
  | 'BUSINESS'
  | 'SUPPORT'
  | 'CLINICAL'
  | 'ADMIN'

export interface AdminUserItem {
  id: string
  full_name: string | null
  username: string | null
  created_at: string
  role: string | null
  balance: number
  tier_slug: string
  tier_name: string
  is_sub_active: boolean
  expires_at: string | null
}

export interface TierBreakdownItem {
  tier_slug: string
  tier_name: string
  count: number
}

export interface AdminUsersKpis {
  total_users: number
  active_subscribers: number
  comply_subscribers: number
  brand_suite_subscribers: number
  glow_subscribers: number
  pro_subscribers: number
  staff_count: number
  total_credits_circulating: number
  tier_breakdown: TierBreakdownItem[]
}

export interface CsListCustomersResponse {
  items: AdminUserItem[]
  total_count: number
  limit: number
  offset: number
  kpis: AdminUsersKpis
}

export interface CsInvoiceItem {
  tripay_reference?: string | null
  reference?: string | null
  merchant_ref?: string | null
  plan: string
  amount_idr: number
  status: string
  settlement_type?: string | null
  created_at: string
  paid_at?: string | null
}

export interface CsCoinTxItem {
  amount: number
  type: string
  notes?: string | null
  created_at: string
}

export interface CsQuotaItem {
  feature_slug: string
  feature_name: string
  used_count: number
  period_end: string
}

export interface CsCustomerSummary {
  user_id: string
  full_name: string | null
  username: string | null
  registered_at: string
  subscription: {
    status: string
    tier_name: string
    tier_slug: string
    started_at: string | null
    expires_at: string | null
  }
  coin_balance: number
  recent_invoices: CsInvoiceItem[]
  recent_coin_transactions: CsCoinTxItem[]
  quota_summary: CsQuotaItem[]
}

export interface RoleOptionConfig {
  value: string
  title: string
  description: string
  requiresSuperAdmin?: boolean
}

export const ROLE_OPTIONS: RoleOptionConfig[] = [
  {
    value: 'customer',
    title: 'Customer',
    description: 'Pengguna akhir aplikasi dengan hak akses standar.',
  },
  {
    value: 'tech_lead',
    title: 'Tech Lead',
    description: 'Mengelola model AI, prompt engineering, widget brand, dan aturan kepatuhan.',
  },
  {
    value: 'business_lead',
    title: 'Business Lead',
    description: 'Mengelola Unit Economics, deposit vendor, paket akses, riset pasar, dan CRM.',
  },
  {
    value: 'support_agent',
    title: 'Customer Support (CS)',
    description: 'Bantuan CS: ringkasan akun tanpa foto wajah & penyesuaian AI Credits.',
  },
  {
    value: 'clinical_reviewer',
    title: 'Formula Reviewer',
    description: 'Kurasi kamus bahan kosmetik, regulasi BPOM, handbook, interaksi bahan, & formula cache.',
  },
  {
    value: 'super_admin',
    title: 'Super Admin',
    description: 'Akses penuh seluruh domain teknis, finansial, audit tata kelola, & manajemen role.',
    requiresSuperAdmin: true,
  },
]

export const EMPTY_USERS_KPIS: AdminUsersKpis = {
  total_users: 0,
  active_subscribers: 0,
  comply_subscribers: 0,
  brand_suite_subscribers: 0,
  glow_subscribers: 0,
  pro_subscribers: 0,
  staff_count: 0,
  total_credits_circulating: 0,
  tier_breakdown: [],
}

export function getUserTierBadgeMeta(
  tierSlug: string,
  tierName?: string | null
): { label: string; variant: 'teal' | 'purple' | 'gold' | 'neutral'; iconKind: 'brand' | 'pro' | 'glow' | 'none' } {
  const s = tierSlug.trim().toLowerCase()
  if (s === 'brand_suite_monthly' || s === 'brand_suite') {
    return { label: tierName?.trim() || formatTierDisplayName(s), variant: 'purple', iconKind: 'brand' }
  }
  if (s === 'comply_monthly' || s === 'comply') {
    return { label: tierName?.trim() || formatTierDisplayName(s), variant: 'teal', iconKind: 'glow' }
  }
  if (s === 'premium' || s === 'pro') {
    return { label: 'PRO', variant: 'purple', iconKind: 'pro' }
  }
  if (s === 'glow') {
    return { label: 'GLOW', variant: 'gold', iconKind: 'glow' }
  }
  if (s && s !== 'free') {
    return { label: tierName?.trim() || formatTierDisplayName(s), variant: 'teal', iconKind: 'glow' }
  }
  return { label: 'FREE', variant: 'neutral', iconKind: 'none' }
}

export function getCsRoleBadgeMeta(role: string | null): { label: string; className: string } {
  switch (role) {
    case 'super_admin':
      return { label: 'SUPER ADMIN', className: 'is-purple' }
    case 'tech_lead':
      return { label: 'TECH LEAD', className: 'is-teal' }
    case 'business_lead':
      return { label: 'BUSINESS LEAD', className: 'is-gold' }
    case 'support_agent':
      return { label: 'CS AGENT', className: 'is-info' }
    case 'clinical_reviewer':
      return { label: 'FORMULA REVIEWER', className: 'is-teal' }
    case 'admin':
      return { label: 'ADMIN', className: 'is-purple' }
    default:
      return { label: 'CUSTOMER', className: 'is-neutral' }
  }
}

export function getCsSubStatusMeta(status?: string): { label: string; badgeClass: string } {
  switch (status) {
    case 'active':
      return { label: 'Aktif', badgeClass: 'is-teal' }
    case 'expired':
      return { label: 'Kedaluwarsa', badgeClass: 'is-gold' }
    case 'cancelled':
      return { label: 'Dibatalkan', badgeClass: 'is-rose' }
    default:
      return { label: 'Gratis / Non-Berbayar', badgeClass: 'is-neutral' }
  }
}

export function parseCsListResponse(raw: unknown): CsListCustomersResponse | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  if (!Array.isArray(obj.items)) return null

  const rawKpis =
    obj.kpis && typeof obj.kpis === 'object' && !Array.isArray(obj.kpis)
      ? (obj.kpis as Record<string, unknown>)
      : {}

  const items: AdminUserItem[] = obj.items
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      full_name: typeof item.full_name === 'string' ? item.full_name : null,
      username: typeof item.username === 'string' ? item.username : null,
      created_at: String(item.created_at ?? ''),
      role: typeof item.role === 'string' ? item.role : null,
      balance: Number(item.balance ?? 0),
      tier_slug: String(item.tier_slug ?? 'free'),
      tier_name: String(item.tier_name ?? 'Free'),
      is_sub_active: Boolean(item.is_sub_active),
      expires_at: typeof item.expires_at === 'string' ? item.expires_at : null,
    }))

  return {
    items,
    total_count: Number(obj.total_count ?? items.length),
    limit: Number(obj.limit ?? 50),
    offset: Number(obj.offset ?? 0),
    kpis: {
      total_users: Number(rawKpis.total_users ?? 0),
      active_subscribers: Number(rawKpis.active_subscribers ?? 0),
      comply_subscribers: Number(rawKpis.comply_subscribers ?? 0),
      brand_suite_subscribers: Number(rawKpis.brand_suite_subscribers ?? 0),
      glow_subscribers: Number(rawKpis.glow_subscribers ?? 0),
      pro_subscribers: Number(rawKpis.pro_subscribers ?? 0),
      staff_count: Number(rawKpis.staff_count ?? 0),
      total_credits_circulating: Number(rawKpis.total_credits_circulating ?? 0),
      tier_breakdown: Array.isArray(rawKpis.tier_breakdown)
        ? rawKpis.tier_breakdown
            .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
            .map((entry) => ({
              tier_slug: String(entry.tier_slug ?? ''),
              tier_name: String(entry.tier_name ?? entry.tier_slug ?? ''),
              count: Number(entry.count ?? 0),
            }))
            .filter((entry) => entry.tier_slug.length > 0 && entry.count > 0)
        : [],
    },
  }
}

export function parseCsSummary(raw: unknown): CsCustomerSummary | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  if (typeof obj.user_id !== 'string') return null

  const subRaw =
    obj.subscription && typeof obj.subscription === 'object' && !Array.isArray(obj.subscription)
      ? (obj.subscription as Record<string, unknown>)
      : {}

  return {
    user_id: obj.user_id,
    full_name: typeof obj.full_name === 'string' ? obj.full_name : null,
    username: typeof obj.username === 'string' ? obj.username : null,
    registered_at: String(obj.registered_at ?? ''),
    subscription: {
      status: String(subRaw.status ?? 'none'),
      tier_name: String(subRaw.tier_name ?? 'Free'),
      tier_slug: String(subRaw.tier_slug ?? 'free'),
      started_at: typeof subRaw.started_at === 'string' ? subRaw.started_at : null,
      expires_at: typeof subRaw.expires_at === 'string' ? subRaw.expires_at : null,
    },
    coin_balance: Number(obj.coin_balance ?? 0),
    recent_invoices: Array.isArray(obj.recent_invoices) ? (obj.recent_invoices as CsInvoiceItem[]) : [],
    recent_coin_transactions: Array.isArray(obj.recent_coin_transactions)
      ? (obj.recent_coin_transactions as CsCoinTxItem[])
      : [],
    quota_summary: Array.isArray(obj.quota_summary) ? (obj.quota_summary as CsQuotaItem[]) : [],
  }
}
