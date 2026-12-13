import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCors } from '../_shared/cors.ts'

const REF_REGEX = /^[A-Za-z0-9_-]{3,80}$/
const TRIPAY_TIMEOUT_MS = 15_000

interface SafeTripayDetail {
  reference?: string
  payment_method?: string
  payment_name?: string
  pay_code?: string
  qr_url?: string
  qr_string?: string
  checkout_url?: string
  status?: string
  expired_time?: number
  total_fee?: number
  instructions?: unknown
}

function projectTripayDetail(data: Record<string, unknown> | null): SafeTripayDetail | null {
  if (!data) return null
  return {
    reference: typeof data.reference === 'string' ? data.reference : undefined,
    payment_method: typeof data.payment_method === 'string' ? data.payment_method : undefined,
    payment_name: typeof data.payment_name === 'string' ? data.payment_name : undefined,
    pay_code: typeof data.pay_code === 'string' ? data.pay_code : undefined,
    qr_url: typeof data.qr_url === 'string' ? data.qr_url : undefined,
    qr_string: typeof data.qr_string === 'string' ? data.qr_string : undefined,
    checkout_url: typeof data.checkout_url === 'string' ? data.checkout_url : undefined,
    status: typeof data.status === 'string' ? data.status : undefined,
    expired_time: typeof data.expired_time === 'number' ? data.expired_time : undefined,
    total_fee: typeof data.total_fee === 'number' ? data.total_fee : undefined,
    instructions: data.instructions,
  }
}

function jsonResponse(req: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    status,
  })
}

function jsonError(req: Request, message: string, status: number): Response {
  return jsonResponse(req, { success: false, error: message }, status)
}

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  if (req.method !== 'POST') {
    return jsonError(req, 'Method not allowed', 405)
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return jsonError(req, 'Unauthorized', 401)

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser()
    if (authError || !user) return jsonError(req, 'Unauthorized', 401)

    let body: { reference?: unknown; merchant_ref?: unknown }
    try {
      body = await req.json()
    } catch {
      return jsonError(req, 'Payload JSON tidak valid', 400)
    }

    const rawRef = typeof body?.reference === 'string' ? body.reference.trim() : ''
    const rawMerchantRef = typeof body?.merchant_ref === 'string' ? body.merchant_ref.trim() : ''
    const reference = REF_REGEX.test(rawRef) ? rawRef : ''
    const merchantRef = REF_REGEX.test(rawMerchantRef) ? rawMerchantRef : ''

    if (!reference && !merchantRef) {
      return jsonError(req, 'Missing or invalid reference / merchant_ref format', 400)
    }

    const apiKey = Deno.env.get('TRIPAY_API_KEY')
    const isSandbox = Deno.env.get('TRIPAY_SANDBOX') !== 'false'
    const baseUrl = isSandbox
      ? 'https://tripay.co.id/api-sandbox'
      : 'https://tripay.co.id/api'
    if (!apiKey) return jsonError(req, 'Payment gateway not configured', 503)

    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: canInspectAllInvoices, error: roleErr } = await supabaseUser.rpc('has_role', {
      p_role: 'business_lead',
    })

    let query = supabaseService.from('tripay_invoices').select('*')
    if (roleErr || canInspectAllInvoices !== true) {
      query = query.eq('user_id', user.id)
    }
    if (reference && merchantRef) {
      query = query.or(`reference.eq.${reference},merchant_ref.eq.${merchantRef}`)
    } else {
      const refToFind = reference || merchantRef
      query = query.or(`reference.eq.${refToFind},merchant_ref.eq.${refToFind}`)
    }

    const { data: invoice, error: invErr } = await query.maybeSingle()
    if (invErr) {
      console.error('[tripay-check-status] DB lookup error:', invErr)
      return jsonError(req, 'Gagal mengambil data tagihan', 503)
    }
    if (!invoice) {
      return jsonError(req, 'Invoice not found in system', 404)
    }

    const tripayRef = invoice.reference || reference || merchantRef
    let tripayStatus = String(invoice.status || 'UNPAID').toUpperCase()
    let rawTransactionData: Record<string, unknown> | null = null

    if (tripayRef && REF_REGEX.test(String(tripayRef))) {
      try {
        const tripayRes = await fetch(
          `${baseUrl}/transaction/detail?reference=${encodeURIComponent(String(tripayRef))}`,
          {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${apiKey}` },
            signal: AbortSignal.timeout(TRIPAY_TIMEOUT_MS),
          }
        )

        const rawText = await tripayRes.text()
        if (tripayRes.ok && rawText) {
          const resJson = JSON.parse(rawText)
          if (resJson?.success && resJson?.data && typeof resJson.data === 'object') {
            rawTransactionData = resJson.data as Record<string, unknown>
            if (typeof rawTransactionData.status === 'string') {
              tripayStatus = rawTransactionData.status.trim().toUpperCase()
            }
          }
        }
      } catch (fetchErr) {
        console.warn('[tripay-check-status] Tripay API fetch notice:', fetchErr)
      }
    }

    // Sync terminal non-PAID status when DB is still UNPAID
    if ((tripayStatus === 'EXPIRED' || tripayStatus === 'FAILED') && invoice.status === 'UNPAID') {
      const { error: syncErr } = await supabaseService
        .from('tripay_invoices')
        .update({ status: tripayStatus, updated_at: new Date().toISOString() })
        .eq('id', invoice.id)
        .eq('status', 'UNPAID')

      if (syncErr) {
        console.warn('[tripay-check-status] Terminal status sync warning:', syncErr)
      } else {
        invoice.status = tripayStatus
      }
    }

    // [BE-E02] Never emit PAID/is_paid=true unless DB settlement succeeds
    let settlementError = false
    if (tripayStatus === 'PAID' && invoice.status !== 'PAID') {
      const parsedAmount = Number(
        rawTransactionData?.total_amount ??
          rawTransactionData?.amount ??
          invoice.total_amount_idr ??
          invoice.amount_idr
      )
      const amountReceived = Number.isFinite(parsedAmount) && parsedAmount > 0
        ? Math.round(parsedAmount)
        : invoice.amount_idr

      const { data: rpcResult, error: rpcErr } = await supabaseService.rpc('process_tripay_payment', {
        p_merchant_ref: invoice.merchant_ref,
        p_tripay_reference: (typeof rawTransactionData?.reference === 'string' ? rawTransactionData.reference : null) ||
          invoice.reference ||
          null,
        p_amount_received: amountReceived,
      })

      if (rpcErr || !rpcResult?.success) {
        console.error('[tripay-check-status] Fallback settlement failed:', rpcErr || rpcResult)
        settlementError = true
      } else {
        invoice.status = 'PAID'
        invoice.settlement_type = 'GATEWAY_SYNC'
        const { error: settleTypeErr } = await supabaseService
          .from('tripay_invoices')
          .update({ settlement_type: 'GATEWAY_SYNC' })
          .eq('id', invoice.id)
        if (settleTypeErr) {
          console.warn('[tripay-check-status] settlement_type update warning:', settleTypeErr)
        }
      }
    }

    const isPaidInDb = invoice.status === 'PAID'
    const currentStatus = isPaidInDb
      ? 'PAID'
      : (settlementError ? 'SETTLEMENT_PENDING' : invoice.status)

    return jsonResponse(req, {
      success: true,
      status: currentStatus,
      is_paid: isPaidInDb,
      ...(settlementError ? { settlement_error: true } : {}),
      invoice: {
        ...invoice,
        status: currentStatus,
      },
      tripay_detail: projectTripayDetail(rawTransactionData),
    }, 200)
  } catch (err) {
    console.error('[tripay-check-status] Unhandled error:', err)
    return jsonError(req, 'Gagal memeriksa status transaksi.', 500)
  }
})
