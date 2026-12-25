import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors, resolveSafeWebOrigin } from '../_shared/cors.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'

const TRIPAY_TIMEOUT_MS = 15_000
const MIN_VA_RETAIL_AMOUNT_IDR = 50_000

const QRIS_EWALLET_CHANNELS = new Set(['QRIS', 'QRISC', 'QRIS2', 'SHOPEEPAY', 'OVO', 'DANA'])
const VA_RETAIL_CHANNELS = new Set([
  'BRIVA',
  'BCAVA',
  'MANDIRIVA',
  'BNIVA',
  'PERMATAVA',
  'BSIVA',
  'CIMBVA',
  'ALFAMART',
  'ALFAMIDI',
  'INDOMARET',
])

interface ResolvedPlanTarget {
  planApi: string
  tierSlug: string
  sku: string
  displayName: string
}

function resolvePlanTarget(rawPlan: unknown): ResolvedPlanTarget | null {
  const normalized = typeof rawPlan === 'string'
    ? rawPlan.trim().toLowerCase()
    : 'comply_monthly'

  if (normalized === 'comply_monthly' || normalized === 'comply') {
    return {
      planApi: 'COMPLY_MONTHLY',
      tierSlug: 'comply_monthly',
      sku: 'SKINCLUV-COMPLY',
      displayName: 'Skincluv Comply — 30 Hari',
    }
  }
  if (
    normalized === 'brand_suite_monthly' ||
    normalized === 'brand_suite' ||
    normalized === 'brandsuite' ||
    normalized === 'brand-suite'
  ) {
    return {
      planApi: 'BRAND_SUITE_MONTHLY',
      tierSlug: 'brand_suite_monthly',
      sku: 'SKINCLUV-BRAND-SUITE',
      displayName: 'Skincluv Brand Suite — 30 Hari',
    }
  }
  if (normalized === 'glow') {
    return {
      planApi: 'GLOW',
      tierSlug: 'glow',
      sku: 'SKINCLUV-GLOW',
      displayName: 'Skincluv GLOW — 1 Bulan',
    }
  }
  if (normalized === 'premium' || normalized === 'pro') {
    return {
      planApi: 'PREMIUM',
      tierSlug: 'premium',
      sku: 'SKINCLUV-PRO',
      displayName: 'Skincluv PRO — 1 Bulan',
    }
  }
  return null
}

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

    const planTarget = resolvePlanTarget(body?.plan)
    if (!planTarget) {
      return jsonError(req, 'Paket tidak dikenal atau tidak tersedia.', 400)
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

    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Invariant 18: Derive billing amount strictly from active subscription_tiers.price_idr
    const { data: tierData, error: tierErr } = await supabaseService
      .from('subscription_tiers')
      .select('price_idr, name')
      .eq('slug', planTarget.tierSlug)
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
    const rawChannel = typeof body?.method === 'string' ? body.method.trim().toUpperCase() : 'QRIS'
    const isKnownChannel = QRIS_EWALLET_CHANNELS.has(rawChannel) || VA_RETAIL_CHANNELS.has(rawChannel)
    if (!isKnownChannel) {
      return jsonError(req, 'Metode pembayaran tidak didukung.', 400, 'INVALID_PAYMENT_CHANNEL')
    }
    if (amountIdr < MIN_VA_RETAIL_AMOUNT_IDR && !QRIS_EWALLET_CHANNELS.has(rawChannel)) {
      return jsonError(
        req,
        'Transaksi di bawah Rp 50.000 hanya mendukung QRIS dan e-wallet (Virtual Account & Minimarket dinonaktifkan otomatis).',
        400,
        'CHANNEL_NOT_ALLOWED_BELOW_50K'
      )
    }

    const channel = rawChannel
    const merchantRef = `INV-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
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
          sku: planTarget.sku,
          name: tierData.name || planTarget.displayName,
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
    } catch (fetchErr: unknown) {
      const errName = fetchErr instanceof Error ? fetchErr.name : ''
      if (errName === 'AbortError' || errName === 'TimeoutError') {
        console.error('[tripay-invoice] Tripay /transaction/create timed out')
        return jsonError(req, 'Koneksi ke payment gateway habis waktu. Silakan coba lagi.', 504, 'GATEWAY_TIMEOUT')
      }
      console.error('[tripay-invoice] Tripay fetch failed:', fetchErr)
      return jsonError(req, 'Gagal terhubung ke payment gateway. Silakan coba lagi.', 502, 'GATEWAY_UNREACHABLE')
    }

    const rawText = await tripayRes.text()
    let tripayData: { success?: boolean; data?: Record<string, unknown> } | null = null
    try {
      tripayData = rawText ? (JSON.parse(rawText) as { success?: boolean; data?: Record<string, unknown> }) : null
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
      : (typeof transaction.expired_at === 'string' ? transaction.expired_at : null)

    const rawTotal = Number(transaction.amount_total || transaction.total_amount || transaction.amount || amountIdr)
    const totalAmount = Number.isFinite(rawTotal) && rawTotal > 0 ? Math.round(rawTotal) : amountIdr

    const { error: upsertErr } = await supabaseService.from('tripay_invoices').upsert({
      merchant_ref: merchantRef,
      reference: typeof transaction.reference === 'string' ? transaction.reference : null,
      user_id: user.id,
      amount_idr: amountIdr,
      total_amount_idr: totalAmount,
      plan: planTarget.tierSlug,
      status: 'UNPAID',
      checkout_url: typeof transaction.checkout_url === 'string' ? transaction.checkout_url : null,
      pay_url: typeof transaction.pay_url === 'string' ? transaction.pay_url : null,
      qr_url: typeof transaction.qr_url === 'string' ? transaction.qr_url : null,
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
