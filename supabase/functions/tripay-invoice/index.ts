import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCors, resolveSafeWebOrigin } from '../_shared/cors.ts'

const TRIPAY_TIMEOUT_MS = 15_000

async function generateTripaySignature(
  merchantCode: string,
  merchantRef: string,
  amountIdr: number,
  privateKey: string
): Promise<string> {
  const signatureStr = `${merchantCode}${merchantRef}${amountIdr}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(privateKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signatureStr))
  return Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function jsonResponse(req: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    status,
  })
}

function jsonError(req: Request, message: string, status: number, code?: string): Response {
  return jsonResponse(req, { success: false, error: message, ...(code ? { code } : {}) }, status)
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

    let body: { plan?: unknown; method?: unknown }
    try {
      body = await req.json()
    } catch {
      return jsonError(req, 'Payload JSON tidak valid.', 400)
    }

    const normalizedPlan = typeof body?.plan === 'string'
      ? body.plan.trim().toUpperCase()
      : 'PREMIUM'
    if (normalizedPlan !== 'PREMIUM' && normalizedPlan !== 'GLOW') {
      return jsonError(req, 'Invalid subscription plan. Must be GLOW or PREMIUM.', 400)
    }

    const apiKey = Deno.env.get('TRIPAY_API_KEY')
    const privateKey = Deno.env.get('TRIPAY_PRIVATE_KEY')
    const merchantCode = Deno.env.get('TRIPAY_MERCHANT_CODE')
    const isSandbox = Deno.env.get('TRIPAY_SANDBOX') !== 'false'
    const baseUrl = isSandbox
      ? 'https://tripay.co.id/api-sandbox'
      : 'https://tripay.co.id/api'

    if (!apiKey || !privateKey || !merchantCode) {
      return jsonError(req, 'Payment gateway not configured', 503)
    }

    const isGlow = normalizedPlan === 'GLOW'
    const planSlugTarget = isGlow ? 'glow' : 'premium'

    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Invariant 18: Derive billing amount strictly from active subscription_tiers.price_idr
    const { data: tierData, error: tierErr } = await supabaseService
      .from('subscription_tiers')
      .select('price_idr, name')
      .eq('slug', planSlugTarget)
      .eq('is_active', true)
      .maybeSingle()

    if (tierErr) {
      console.error('[tripay-invoice] Failed to load subscription tier:', tierErr)
      return jsonError(req, 'Gagal memuat tarif paket. Silakan coba lagi.', 503)
    }
    if (!tierData || typeof tierData.price_idr !== 'number' || tierData.price_idr <= 0) {
      return jsonError(req, 'Paket yang dipilih tidak tersedia atau sedang tidak aktif.', 404)
    }

    const amountIdr = tierData.price_idr
    const planSku = isGlow ? 'SKINCLUV-GLOW' : 'SKINCLUV-PRO'
    const planName = isGlow ? 'Skincluv GLOW — 1 Bulan' : 'Skincluv PRO — 1 Bulan'
    const merchantRef = `INV-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const rawChannel = typeof body?.method === 'string' ? body.method.trim().toUpperCase() : 'BRIVA'
    const channel = /^[A-Z0-9_]{2,30}$/.test(rawChannel) ? rawChannel : 'BRIVA'

    const signature = await generateTripaySignature(merchantCode, merchantRef, amountIdr, privateKey)
    const safeOrigin = resolveSafeWebOrigin(req, isSandbox)
    const customerPhone = user.phone?.trim() || Deno.env.get('TRIPAY_DEFAULT_CUSTOMER_PHONE') || '081234567890'

    const payload = {
      method: channel,
      merchant_ref: merchantRef,
      amount: amountIdr,
      customer_name: user.email?.split('@')[0] ?? 'Skincluver',
      customer_email: user.email,
      customer_phone: customerPhone,
      order_items: [
        {
          sku: planSku,
          name: planName,
          price: amountIdr,
          quantity: 1,
          product_url: safeOrigin,
          image_url: `${safeOrigin}/logo.png`,
        },
      ],
      return_url: `${safeOrigin}/payment-success?reference=${merchantRef}`,
      expired_time: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
      signature,
    }

    let tripayRes: Response
    try {
      tripayRes = await fetch(`${baseUrl}/transaction/create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(TRIPAY_TIMEOUT_MS),
      })
    } catch (fetchErr: any) {
      if (fetchErr?.name === 'AbortError' || fetchErr?.name === 'TimeoutError') {
        console.error('[tripay-invoice] Tripay /transaction/create timed out')
        return jsonError(req, 'Koneksi ke payment gateway habis waktu. Silakan coba lagi.', 504, 'GATEWAY_TIMEOUT')
      }
      console.error('[tripay-invoice] Tripay fetch failed:', fetchErr)
      return jsonError(req, 'Gagal terhubung ke payment gateway. Silakan coba lagi.', 502, 'GATEWAY_UNREACHABLE')
    }

    const rawText = await tripayRes.text()
    let tripayData: any = null
    try {
      tripayData = rawText ? JSON.parse(rawText) : null
    } catch {
      console.error('[tripay-invoice] Non-JSON response from Tripay:', tripayRes.status, rawText.slice(0, 300))
      return jsonError(req, 'Payment gateway memberikan respons tidak valid. Silakan coba lagi.', 502, 'GATEWAY_BAD_RESPONSE')
    }

    if (!tripayRes.ok || !tripayData?.success || !tripayData?.data) {
      console.error('[tripay-invoice] Tripay error:', tripayRes.status, tripayData)
      return jsonError(req, 'Gagal membuat tagihan pembayaran pada gateway. Periksa metode pembayaran atau coba lagi.', 400, 'GATEWAY_REJECTED')
    }

    const transaction = tripayData.data
    const expiredAt = typeof transaction.expired_time === 'number'
      ? new Date(transaction.expired_time * 1000).toISOString()
      : (transaction.expired_at ?? null)

    const rawTotal = Number(transaction.amount_total || transaction.total_amount || transaction.amount || amountIdr)
    const totalAmount = Number.isFinite(rawTotal) && rawTotal > 0 ? Math.round(rawTotal) : amountIdr

    // [BE-E01] Persist invoice and fail loudly if DB write fails so user never pays an untracked invoice
    const { error: upsertErr } = await supabaseService.from('tripay_invoices').upsert({
      merchant_ref: merchantRef,
      reference: transaction.reference,
      user_id: user.id,
      amount_idr: amountIdr,
      total_amount_idr: totalAmount,
      plan: normalizedPlan,
      status: 'UNPAID',
      checkout_url: transaction.checkout_url ?? null,
      pay_url: transaction.pay_url ?? null,
      qr_url: transaction.qr_url ?? null,
      expired_at: expiredAt,
    })

    if (upsertErr) {
      console.error('[tripay-invoice] CRITICAL: Tripay transaction created but DB upsert failed', {
        merchantRef,
        tripayReference: transaction.reference,
        userId: user.id,
        upsertErr,
      })
      return jsonError(req, 'Gagal mencatat tagihan pembayaran ke sistem. Silakan coba lagi.', 500, 'INVOICE_PERSISTENCE_FAILED')
    }

    return jsonResponse(req, {
      success: true,
      checkout_url: transaction.checkout_url,
      reference: transaction.reference,
      merchant_ref: merchantRef,
      pay_code: transaction.pay_code,
      amount: amountIdr,
      total_amount: totalAmount,
    }, 200)
  } catch (err) {
    console.error('[tripay-invoice] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan sistem saat membuat tagihan pembayaran.', 500)
  }
})
