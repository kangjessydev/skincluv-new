// src/lib/paymentVerification.ts
// Gateway verification, scoped invoice lookup & subscription refresh on PAID.

import { supabase } from '@/lib/supabase'
import type { Subscription } from '@/types/database'
import {
  PUBLIC_INVOICE_SELECT,
  extractSafeEdgeError,
  resolveInvoiceStatus,
  type InvoiceRecord,
  type TripayCheckStatusResponse,
} from '@/utils/tripayHelpers'

export type PaymentVerifyState =
  | 'verifying'
  | 'paid'
  | 'settlement_pending'
  | 'unpaid'
  | 'terminal'
  | 'not_found'
  | 'error'

export interface PaymentVerificationResult {
  viewState: PaymentVerifyState
  invoice: InvoiceRecord | null
  errorMessage: string | null
  refreshedSubscription?: Subscription | null
}

export async function verifyPaymentAndSyncAccount(
  validRef: string
): Promise<PaymentVerificationResult> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) {
    return {
      viewState: 'error',
      invoice: null,
      errorMessage: 'Sesi masukmu sudah berakhir. Silakan masuk kembali ya.',
    }
  }

  let resolvedInv: InvoiceRecord | null = null
  let settlementErr = false
  let gatewayErrMessage: string | null = null

  const { data: checkRes, error: checkErr } =
    await supabase.functions.invoke<TripayCheckStatusResponse>('tripay-check-status', {
      body: { reference: validRef },
    })

  if (checkRes?.success && checkRes.invoice) {
    resolvedInv = checkRes.invoice
    settlementErr = Boolean(checkRes.settlement_error || checkRes.status === 'SETTLEMENT_PENDING')
  } else {
    if (checkErr) {
      gatewayErrMessage = await extractSafeEdgeError(
        checkErr,
        'Belum bisa mengecek status pembayaran. Coba sekali lagi ya.'
      )
    }
    const { data: dbInv, error: dbErr } = await supabase
      .from('tripay_invoices')
      .select(PUBLIC_INVOICE_SELECT)
      .eq('user_id', session.user.id)
      .or(`reference.eq.${validRef},merchant_ref.eq.${validRef}`)
      .maybeSingle()

    if (dbErr) {
      return {
        viewState: 'error',
        invoice: null,
        errorMessage: 'Belum bisa membaca rincian tagihan saat ini. Coba lagi sebentar ya.',
      }
    }
    if (dbInv) resolvedInv = dbInv as InvoiceRecord
  }

  if (!resolvedInv) {
    return {
      viewState: gatewayErrMessage ? 'error' : 'not_found',
      invoice: null,
      errorMessage: gatewayErrMessage,
    }
  }

  const normalized = resolveInvoiceStatus(resolvedInv.status, resolvedInv.expired_at, settlementErr)

  if (normalized === 'PAID') {
    const nowIso = new Date().toISOString()
    const subRes = await supabase
      .from('subscriptions')
      .select('*, subscription_tiers(name, slug)')
      .eq('user_id', session.user.id)
      .eq('status', 'active')
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    return {
      viewState: 'paid',
      invoice: resolvedInv,
      errorMessage: null,
      refreshedSubscription: subRes.data ? (subRes.data as unknown as Subscription) : null,
    }
  }

  if (normalized === 'SETTLEMENT_PENDING') {
    return {
      viewState: 'settlement_pending',
      invoice: resolvedInv,
      errorMessage: gatewayErrMessage,
    }
  }

  if (normalized === 'UNPAID') {
    return { viewState: 'unpaid', invoice: resolvedInv, errorMessage: null }
  }

  return { viewState: 'terminal', invoice: resolvedInv, errorMessage: null }
}
