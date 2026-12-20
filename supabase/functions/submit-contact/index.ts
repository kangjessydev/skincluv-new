// supabase/functions/submit-contact/index.ts
// Public contact submission handler enforcing Cloudflare Turnstile siteverify & DB rate limits.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors } from '../_shared/cors.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'
import { validateContactPayload, verifyTurnstileSiteverifyPayload } from './validation.ts'

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const MAX_MESSAGES_PER_WINDOW = 3
const SITEVERIFY_TIMEOUT_MS = 10_000
const DEFAULT_ALLOWED_TURNSTILE_HOSTNAMES = [
  'skincluv.com',
  'www.skincluv.com',
  'app.skincluv.com',
]

async function verifyTurnstileToken(params: {
  secret: string
  token: string
  clientIp: string | null
  allowedHostnames: Set<string>
}): Promise<boolean> {
  const form = new URLSearchParams({
    secret: params.secret,
    response: params.token,
  })
  if (params.clientIp) {
    form.set('remoteip', params.clientIp)
  }

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
    })
    if (!res.ok) return false
    const result = await res.json()
    return verifyTurnstileSiteverifyPayload(result, 'contact', params.allowedHostnames)
  } catch (err) {
    console.warn('[submit-contact] Turnstile siteverify failed:', err)
    return false
  }
}

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse
  if (req.method !== 'POST') return jsonError(req, 'Method not allowed', 405)

  try {
    let rawBody: unknown
    try {
      rawBody = await req.json()
    } catch {
      return jsonError(req, 'Payload JSON tidak valid.', 400)
    }

    const turnstileSecret = (
      Deno.env.get('TURNSTILE_SECRET') ||
      Deno.env.get('SUPABASE_AUTH_CAPTCHA_SECRET') ||
      ''
    ).trim()
    const allowUnprotectedDev = Deno.env.get('ALLOW_UNPROTECTED_CONTACT_DEV') === 'true'

    if (!turnstileSecret && !allowUnprotectedDev) {
      return jsonError(
        req,
        'Layanan verifikasi keamanan belum dikonfigurasi.',
        503,
        'CAPTCHA_NOT_CONFIGURED'
      )
    }

    const validated = validateContactPayload(rawBody, {
      requireCaptcha: Boolean(turnstileSecret) || !allowUnprotectedDev,
    })
    if (!validated.ok) return jsonError(req, validated.error, 400)
    const { name, email, category, message, captchaToken } = validated.data

    if (turnstileSecret) {
      if (!captchaToken) {
        return jsonError(req, 'Verifikasi keamanan (CAPTCHA) diperlukan.', 403, 'CAPTCHA_REQUIRED')
      }
      const envHostnames = (Deno.env.get('TURNSTILE_HOSTNAMES') ?? '')
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean)
      const allowedHostnames = new Set(
        envHostnames.length > 0 ? envHostnames : DEFAULT_ALLOWED_TURNSTILE_HOSTNAMES
      )
      const clientIp =
        req.headers.get('cf-connecting-ip')?.trim() ||
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        null

      const verified = await verifyTurnstileToken({
        secret: turnstileSecret,
        token: captchaToken,
        clientIp,
        allowedHostnames,
      })
      if (!verified) {
        return jsonError(
          req,
          'Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi verifikasi lalu kirim kembali.',
          403,
          'CAPTCHA_INVALID'
        )
      }
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey)

    // DB-backed per-email anti-spam rate limit (max 3 messages / 15 minutes)
    const windowStartIso = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString()
    const { count, error: countErr } = await supabaseService
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .ilike('email', email)
      .gte('created_at', windowStartIso)

    if (countErr) {
      console.error('[submit-contact] Rate-limit query failed:', countErr)
      return jsonError(req, 'Gagal memeriksa batas pengiriman pesan.', 500)
    }
    if ((count ?? 0) >= MAX_MESSAGES_PER_WINDOW) {
      return jsonError(
        req,
        'Terlalu banyak pesan dikirim dalam 15 menit terakhir. Silakan tunggu sebentar.',
        429,
        'RATE_LIMITED'
      )
    }

    // Optional server-verified user linkage (never trust client-supplied user_id)
    let userId: string | null = null
    const authHeader = req.headers.get('Authorization')?.trim() ?? ''
    if (authHeader.startsWith('Bearer ') && authHeader !== `Bearer ${supabaseAnonKey}`) {
      try {
        const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: authHeader } },
        })
        const { data } = await supabaseUser.auth.getUser()
        userId = data.user?.id ?? null
      } catch {
        userId = null
      }
    }

    const { data: inserted, error: insertErr } = await supabaseService
      .from('contact_messages')
      .insert({
        user_id: userId,
        name,
        email,
        category,
        message,
        status: 'open',
      })
      .select('id')
      .single()

    if (insertErr) {
      console.error('[submit-contact] Insert error:', insertErr)
      return jsonError(req, 'Gagal menyimpan pesan saat ini. Silakan coba lagi.', 500)
    }

    return jsonResponse(req, { success: true, id: inserted?.id ?? null }, 200)
  } catch (err) {
    console.error('[submit-contact] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan internal saat mengirim pesan.', 500)
  }
})
