export type InvoiceStatusFilter = 'ALL' | 'PAID' | 'UNPAID' | 'EXPIRED' | 'FAILED' | 'REFUND'

export interface JoinedCustomerProfile {
  full_name: string | null
  username: string | null
}

export interface AdminInvoiceRecord {
  id: string
  merchant_ref: string
  reference: string | null
  user_id: string | null
  amount_idr: number
  total_amount_idr: number | null
  plan: string
  status: string
  settlement_type: string | null
  admin_notes: string | null
  settled_by: string | null
  paid_at: string | null
  checkout_url: string | null
  pay_url: string | null
  qr_url: string | null
  expired_at: string | null
  created_at: string
  updated_at: string
  customerProfile: JoinedCustomerProfile | null
}

export interface ActionNotice {
  type: 'success' | 'error' | 'info'
  text: string
}

export interface AdminTransactionsStats {
  total: number
  loadedCount: number
  paidCount: number
  unpaidCount: number
  expiredCount: number
  failedCount: number
  refundCount: number
  totalRevenue: number
  conversionRate: string
}

export interface InvoiceStatusBadgeMeta {
  label: string
  className: string
  kind: 'paid' | 'unpaid' | 'expired' | 'refund' | 'failed'
}

export function extractJoinedProfile(raw: unknown): JoinedCustomerProfile | null {
  const item = Array.isArray(raw) ? raw[0] : raw
  if (!item || typeof item !== 'object') return null
  const record = item as Record<string, unknown>
  return {
    full_name: typeof record.full_name === 'string' ? record.full_name : null,
    username: typeof record.username === 'string' ? record.username : null,
  }
}

export function getInvoiceStatusBadgeMeta(status: string): InvoiceStatusBadgeMeta {
  switch (status.toUpperCase()) {
    case 'PAID':
      return { label: 'LUNAS', className: 'is-paid', kind: 'paid' }
    case 'UNPAID':
      return { label: 'MENUNGGU', className: 'is-unpaid', kind: 'unpaid' }
    case 'EXPIRED':
      return { label: 'KEDALUWARSA', className: 'is-expired', kind: 'expired' }
    case 'REFUND':
      return { label: 'REFUND', className: 'is-refund', kind: 'refund' }
    default:
      return { label: 'GAGAL', className: 'is-failed', kind: 'failed' }
  }
}

export function getSettlementLabelMeta(settlementType: string): {
  shortLabel: string
  longLabel: string
  className: string
} {
  if (settlementType === 'ADMIN_COMPED') {
    return { shortLabel: 'Partner', longLabel: 'Gratis Partner', className: 'is-comped' }
  }
  if (settlementType === 'ADMIN_MANUAL') {
    return { shortLabel: 'Manual', longLabel: 'Manual Admin', className: 'is-manual' }
  }
  if (settlementType === 'GATEWAY_SYNC') {
    return { shortLabel: 'Sync', longLabel: 'Sync Tripay', className: 'is-sync' }
  }
  return { shortLabel: 'Webhook', longLabel: 'Webhook', className: 'is-webhook' }
}

export function parseRpcSettlementResponse(raw: unknown): {
  success: boolean
  code?: string
  message?: string
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { success: false }
  }
  const obj = raw as Record<string, unknown>
  return {
    success: obj.success === true,
    code: typeof obj.code === 'string' ? obj.code : undefined,
    message: typeof obj.message === 'string' ? obj.message : undefined,
  }
}
