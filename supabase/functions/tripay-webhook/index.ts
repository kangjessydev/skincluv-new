import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors } from '../_shared/cors.ts'

const REF_REGEX = /^[A-Za-z0-9_-]{3,80}$/

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  const normalized = hex.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalized)) {
    return null
  }
  const buffer = new ArrayBuffer(32)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < 32; i++) {
    bytes[i] = Number.parseInt(normalized.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    status,
  })
}

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, message: 'Method not allowed' }, 405)
  }

  try {
    const privateKey = Deno.env.get('TRIPAY_PRIVATE_KEY')
    if (!privateKey) {
      return jsonResponse({ success: false, message: 'Not configured' }, 503)
    }

    const callbackEvent = req.headers.get('X-Callback-Event')?.trim()
    if (callbackEvent !== 'payment_status') {
      console.warn('[tripay-webhook] Unsupported X-Callback-Event:', callbackEvent)
      return jsonResponse({ success: false, message: 'Invalid callback event' }, 400)
    }

    const callbackSignature = req.headers.get('X-Callback-Signature') ?? ''
    const sigBytes = hexToBytes(callbackSignature)
    if (!sigBytes) {
      console.warn('[tripay-webhook] Missing or malformed signature format')
      return jsonResponse({ success: false, message: 'Invalid signature' }, 400)
    }

    const rawBody = await req.text()
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(privateKey),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )

    const isValidSig = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(rawBody)
    )
    if (!isValidSig) {
      console.warn('[tripay-webhook] Invalid signature')
      return jsonResponse({ success: false, message: 'Invalid signature' }, 400)
    }

    let payload: Record<string, unknown>
    try {
      payload = JSON.parse(rawBody)
    } catch {
      return jsonResponse({ success: false, message: 'Invalid JSON payload' }, 400)
    }

    const merchantRef = typeof payload?.merchant_ref === 'string' ? payload.merchant_ref.trim() : ''
    const reference = typeof payload?.reference === 'string' ? payload.reference.trim() : null
    const status = typeof payload?.status === 'string' ? payload.status.trim().toUpperCase() : ''

    if (!REF_REGEX.test(merchantRef) || !status) {
      return jsonResponse({ success: false, message: 'Missing or invalid merchant_ref/status' }, 400)
    }

    const amountReceived = Number(payload.total_amount ?? payload.amount_received ?? payload.amount ?? 0)
    if (!Number.isFinite(amountReceived) || amountReceived < 0) {
      return jsonResponse({ success: false, message: 'Invalid payment amount' }, 400)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Audit trail log (best-effort; report warning if DB insert fails)
    const { error: logErr } = await supabase.from('tripay_callback_logs').insert({
      merchant_ref: merchantRef,
      tripay_reference: reference,
      status,
      amount_received: Math.round(amountReceived),
      raw_payload: payload,
      ip_address: req.headers.get('x-forwarded-for') ?? req.headers.get('cf-connecting-ip') ?? null,
    })
    if (logErr) {
      console.warn('[tripay-webhook] Failed to write tripay_callback_logs:', logErr)
    }

    // Sync terminal non-PAID statuses safely without ever downgrading a PAID invoice to UNPAID/EXPIRED
    if (status !== 'PAID') {
      const nowIso = new Date().toISOString()
      if (status === 'EXPIRED' || status === 'FAILED') {
        const { error: syncErr } = await supabase
          .from('tripay_invoices')
          .update({ status, updated_at: nowIso })
          .eq('merchant_ref', merchantRef)
          .eq('status', 'UNPAID')
        if (syncErr) {
          console.warn(`[tripay-webhook] Failed to sync ${status} for ${merchantRef}:`, syncErr)
        }
      } else if (status === 'REFUND') {
        const { data: refundRes, error: refundErr } = await supabase.rpc(
          'revoke_refunded_tripay_subscription',
          { p_merchant_ref: merchantRef }
        )
        if (refundErr || !refundRes?.success) {
          console.error(`[tripay-webhook] Failed to process REFUND for ${merchantRef}:`, refundErr || refundRes)
          return jsonResponse({ success: false, message: 'Failed to process refund' }, 500)
        }
        console.log(`[tripay-webhook] Refund result for ${merchantRef}: ${refundRes.code} (revoked=${refundRes.revoked_subscriptions ?? 0})`)
      }
      return jsonResponse({ success: true, message: 'Status acknowledged' }, 200)
    }

    // Atomic settlement & pass activation
    const { data: result, error: rpcErr } = await supabase.rpc('process_tripay_payment', {
      p_merchant_ref: merchantRef,
      p_tripay_reference: reference,
      p_amount_received: Math.round(amountReceived),
    })

    if (rpcErr || !result?.success) {
      console.error('[tripay-webhook] Payment processing failed:', rpcErr || result)
      return jsonResponse({
        success: false,
        code: result?.code || 'PROCESSING_ERROR',
        message: result?.message || 'Payment processing failed',
      }, 400)
    }

    console.log(`[tripay-webhook] Result for ${merchantRef}: ${result.code}`)
    return jsonResponse({ success: true, code: result.code }, 200)
  } catch (err) {
    console.error('[tripay-webhook] Unhandled error:', err)
    return jsonResponse({ success: false, message: 'Internal error' }, 500)
  }
})
