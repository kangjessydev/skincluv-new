import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  extractJoinedProfile,
  parseRpcSettlementResponse,
  type ActionNotice,
  type AdminInvoiceRecord,
  type AdminTransactionsStats,
  type InvoiceStatusFilter,
} from './types'

export function computeAdminTransactionsStats(
  invoices: AdminInvoiceRecord[],
  totalInvoicesCount: number | null
): AdminTransactionsStats {
  const loadedCount = invoices.length
  const total = totalInvoicesCount ?? loadedCount
  const paid = invoices.filter((i) => i.status === 'PAID')
  const unpaid = invoices.filter((i) => i.status === 'UNPAID')
  const expired = invoices.filter((i) => i.status === 'EXPIRED')
  const failed = invoices.filter((i) => i.status === 'FAILED')
  const refund = invoices.filter((i) => i.status === 'REFUND')

  const totalRevenue = paid.reduce(
    (acc, curr) => acc + (curr.total_amount_idr ?? curr.amount_idr ?? 0),
    0
  )
  const conversionRate = loadedCount > 0 ? ((paid.length / loadedCount) * 100).toFixed(1) : '0'

  return {
    total,
    loadedCount,
    paidCount: paid.length,
    unpaidCount: unpaid.length,
    expiredCount: expired.length,
    failedCount: failed.length,
    refundCount: refund.length,
    totalRevenue,
    conversionRate,
  }
}

export function filterAdminInvoices(
  invoices: AdminInvoiceRecord[],
  statusFilter: InvoiceStatusFilter,
  planFilter: string,
  searchQuery: string
): AdminInvoiceRecord[] {
  return invoices.filter((inv) => {
    if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false

    if (planFilter !== 'ALL') {
      const invPlan = inv.plan.toUpperCase()
      const filterUpper = planFilter.toUpperCase()
      if (filterUpper === 'PRO' || filterUpper === 'PREMIUM') {
        if (invPlan !== 'PRO' && invPlan !== 'PREMIUM') return false
      } else if (invPlan !== filterUpper) {
        return false
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const refMatch =
        inv.merchant_ref.toLowerCase().includes(q) ||
        (inv.reference?.toLowerCase().includes(q) ?? false)
      const nameMatch = inv.customerProfile?.full_name?.toLowerCase().includes(q) ?? false
      const userMatch = inv.customerProfile?.username?.toLowerCase().includes(q) ?? false
      const planMatch = inv.plan.toLowerCase().includes(q)
      if (!refMatch && !nameMatch && !userMatch && !planMatch) return false
    }

    return true
  })
}

export async function fetchAdminInvoicesPage(limit: number): Promise<{
  invoices: AdminInvoiceRecord[]
  totalCount: number
  hasMore: boolean
}> {
  const { data, count, error } = await supabase
    .from('tripay_invoices')
    .select(
      `
      id,
      merchant_ref,
      reference,
      user_id,
      amount_idr,
      total_amount_idr,
      plan,
      status,
      settlement_type,
      admin_notes,
      settled_by,
      paid_at,
      checkout_url,
      pay_url,
      qr_url,
      expired_at,
      created_at,
      updated_at,
      profiles!user_id (
        full_name,
        username
      )
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  const invoices: AdminInvoiceRecord[] = (data ?? []).map((row) => ({
    id: row.id,
    merchant_ref: row.merchant_ref,
    reference: row.reference,
    user_id: row.user_id,
    amount_idr: row.amount_idr,
    total_amount_idr: row.total_amount_idr,
    plan: row.plan,
    status: row.status,
    settlement_type: row.settlement_type,
    admin_notes: row.admin_notes,
    settled_by: row.settled_by,
    paid_at: row.paid_at,
    checkout_url: row.checkout_url,
    pay_url: row.pay_url,
    qr_url: row.qr_url,
    expired_at: row.expired_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    customerProfile: extractJoinedProfile(row.profiles),
  }))

  const totalCount = count ?? invoices.length
  return {
    invoices,
    totalCount,
    hasMore: totalCount > invoices.length,
  }
}

export async function executeSyncTripayInvoice(
  inv: AdminInvoiceRecord,
  reloadInvoices: () => Promise<void>
): Promise<{
  notice: ActionNotice
  updatedStatus?: string
  updatedSettlementType?: string
}> {
  try {
    const { data, error } = await supabase.functions.invoke('tripay-check-status', {
      body: {
        merchant_ref: inv.merchant_ref,
        reference: inv.reference,
      },
    })
    if (error) throw error

    const res = data as {
      status?: string
      is_paid?: boolean
      settlement_error?: boolean
    } | null

    if (res?.is_paid || res?.status === 'PAID') {
      await reloadInvoices()
      return {
        updatedStatus: 'PAID',
        updatedSettlementType: 'GATEWAY_SYNC',
        notice: {
          type: 'success',
          text: 'Status terverifikasi PAID di Tripay. Paket akses pengguna telah diaktifkan dan database disinkronkan.',
        },
      }
    }

    if (res?.status === 'EXPIRED' || res?.status === 'FAILED') {
      await reloadInvoices()
      return {
        updatedStatus: res.status,
        notice: {
          type: 'info',
          text: `Tripay melaporkan invoice ini berstatus ${res.status}. Database telah disinkronkan.`,
        },
      }
    }

    return {
      notice: {
        type: 'info',
        text: `Tripay melaporkan status transaksi ini: "${res?.status || 'UNPAID'}". Belum ada dana pembayaran masuk.`,
      },
    }
  } catch (err) {
    console.error('[useAdminTransactions] Sync Tripay error:', err)
    return {
      notice: {
        type: 'error',
        text: sanitizeAdminError(err, 'Gagal menghubungi server Tripay untuk sinkronisasi.'),
      },
    }
  }
}

export async function executeManualSettleInvoice(
  merchantRef: string,
  notes: string,
  reloadInvoices: () => Promise<void>
): Promise<{ ok: boolean; notice: ActionNotice; settledNotes?: string }> {
  const cleanNotes = notes.trim()
  if (cleanNotes.length < 3) {
    return {
      ok: false,
      notice: {
        type: 'error',
        text: 'Catatan verifikasi transfer minimal 3 karakter wajib diisi.',
      },
    }
  }

  try {
    const { data, error } = await supabase.rpc('admin_manual_settle_invoice', {
      p_merchant_ref: merchantRef,
      p_notes: cleanNotes,
    })
    if (error) throw error

    const parsed = parseRpcSettlementResponse(data)
    if (!parsed.success) {
      throw new Error(parsed.message || 'Gagal melakukan manual settlement.')
    }

    await reloadInvoices()
    return {
      ok: true,
      settledNotes: cleanNotes,
      notice: {
        type: 'success',
        text: `Invoice ${merchantRef} berhasil diselesaikan manual. Paket akses pengguna langsung aktif.`,
      },
    }
  } catch (err) {
    console.error('[useAdminTransactions] Manual settle error:', err)
    return {
      ok: false,
      notice: {
        type: 'error',
        text: sanitizeAdminError(err, 'Gagal menjalankan manual settlement.'),
      },
    }
  }
}

export async function executeCreateManualPass(
  userId: string,
  planSlug: string,
  notes: string,
  reloadInvoices: () => Promise<void>,
  durationDays = 30,
  isComped = false
): Promise<{ ok: boolean; errorMessage?: string }> {
  const cleanNotes = notes.trim()
  if (!userId) return { ok: false, errorMessage: 'Pilih akun pengguna terlebih dahulu.' }
  if (!planSlug) return { ok: false, errorMessage: 'Pilih paket akses yang valid.' }
  if (cleanNotes.length < 3) {
    return { ok: false, errorMessage: 'Catatan alasan atau nomor referensi transfer minimal 3 karakter wajib diisi.' }
  }

  try {
    const { data, error } = await supabase.rpc('admin_manual_create_and_settle_pass', {
      p_user_id: userId,
      p_plan: planSlug,
      p_notes: cleanNotes,
      p_duration_days: durationDays,
      p_is_comped: isComped,
    } as never)
    if (error) throw error
    const parsed = parseRpcSettlementResponse(data)
    if (!parsed.success) throw new Error(parsed.message || 'Gagal mengaktifkan paket manual.')
    await reloadInvoices()
    return { ok: true }
  } catch (err) {
    console.error('[useAdminTransactions] Create manual pass error:', err)
    return { ok: false, errorMessage: sanitizeAdminError(err, 'Gagal mengaktifkan paket manual.') }
  }
}
