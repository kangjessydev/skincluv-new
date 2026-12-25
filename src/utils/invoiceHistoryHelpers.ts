// src/utils/invoiceHistoryHelpers.ts
// Resolver paket, total tagihan (amount + fee), status invoice & filter pencarian akurat.

import {
  resolveInvoiceStatus,
  type InvoiceRecord,
  type NormalizedInvoiceStatus,
} from '@/utils/tripayHelpers'

export type InvoiceFilter = 'all' | 'unpaid' | 'paid' | 'expired' | 'refund'

export function getInvoiceEffectiveStatus(
  inv: InvoiceRecord,
  isSettlementPending?: boolean
): NormalizedInvoiceStatus {
  return resolveInvoiceStatus(inv.status, inv.expired_at, isSettlementPending)
}

export function getInvoicePlanTitle(plan?: string | null): string {
  if (!plan || !plan.trim()) return 'Paket Akses Skincluv'
  const lower = plan.toLowerCase().trim()
  if (lower.includes('brand_suite') || lower.includes('brand-suite') || lower.includes('brandsuite')) {
    return 'Skincluv Brand Suite — 30 Hari'
  }
  if (lower.includes('comply')) return 'Skincluv Comply — 30 Hari'
  if (lower.includes('glow')) return 'Skincluv GLOW — 30 Hari'
  if (lower === 'premium' || lower === 'pro' || lower.includes('pro')) {
    return 'Skincluv PRO — 30 Hari'
  }
  return plan.trim()
}

export function getInvoiceAmounts(inv: InvoiceRecord): {
  primaryAmount: number
  baseAmount: number
  feeAmount: number
} {
  const baseAmount =
    typeof inv.amount_idr === 'number' && Number.isFinite(inv.amount_idr) ? inv.amount_idr : 0
  const totalAmount =
    typeof inv.total_amount_idr === 'number' &&
    Number.isFinite(inv.total_amount_idr) &&
    inv.total_amount_idr > 0
      ? inv.total_amount_idr
      : baseAmount

  return {
    primaryAmount: totalAmount,
    baseAmount,
    feeAmount: Math.max(0, totalAmount - baseAmount),
  }
}

export interface InvoiceStatusMeta {
  shortLabel: string
  heroLabel: string
  badgeVariant: 'teal' | 'gold' | 'rose' | 'slate'
  iconTone: 'is-teal' | 'is-gold' | 'is-rose' | 'is-slate'
}

export function getInvoiceStatusMeta(status: NormalizedInvoiceStatus): InvoiceStatusMeta {
  switch (status) {
    case 'PAID':
      return {
        shortLabel: 'Lunas',
        heroLabel: 'PEMBAYARAN LUNAS',
        badgeVariant: 'teal',
        iconTone: 'is-teal',
      }
    case 'SETTLEMENT_PENDING':
      return {
        shortLabel: 'Aktivasi Diproses',
        heroLabel: 'PEMBAYARAN DITERIMA — AKTIVASI DIPROSES',
        badgeVariant: 'gold',
        iconTone: 'is-gold',
      }
    case 'UNPAID':
      return {
        shortLabel: 'Belum Bayar',
        heroLabel: 'MENUNGGU PEMBAYARAN',
        badgeVariant: 'gold',
        iconTone: 'is-gold',
      }
    case 'REFUND':
      return {
        shortLabel: 'Dana Dikembalikan',
        heroLabel: 'DANA DIKEMBALIKAN (REFUND)',
        badgeVariant: 'slate',
        iconTone: 'is-slate',
      }
    case 'FAILED':
      return {
        shortLabel: 'Gagal',
        heroLabel: 'TRANSAKSI GAGAL',
        badgeVariant: 'rose',
        iconTone: 'is-rose',
      }
    case 'EXPIRED':
    default:
      return {
        shortLabel: 'Kedaluwarsa',
        heroLabel: 'TAGIHAN KEDALUWARSA',
        badgeVariant: 'rose',
        iconTone: 'is-rose',
      }
  }
}

export function matchesInvoiceFilterAndSearch(
  inv: InvoiceRecord,
  filter: InvoiceFilter,
  searchQuery: string,
  isSettlementPending?: boolean
): boolean {
  const status = getInvoiceEffectiveStatus(inv, isSettlementPending)

  if (filter === 'unpaid' && status !== 'UNPAID' && status !== 'SETTLEMENT_PENDING') return false
  if (filter === 'paid' && status !== 'PAID') return false
  if (filter === 'expired' && status !== 'EXPIRED' && status !== 'FAILED') return false
  if (filter === 'refund' && status !== 'REFUND') return false

  const q = searchQuery.toLowerCase().trim()
  if (!q) return true

  const planTitle = getInvoicePlanTitle(inv.plan).toLowerCase()
  const metaLabel = getInvoiceStatusMeta(status).shortLabel.toLowerCase()
  return (
    inv.merchant_ref.toLowerCase().includes(q) ||
    (inv.reference || '').toLowerCase().includes(q) ||
    (inv.plan || '').toLowerCase().includes(q) ||
    planTitle.includes(q) ||
    status.toLowerCase().includes(q) ||
    metaLabel.includes(q)
  )
}
