// supabase/functions/check-script-compliance/index.ts
// Public Layer-0 compliance checker (Turnstile + 3x/day IP hash quota) + optional JWT safe rewrite.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors } from '../_shared/cors.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'
import {
  extractClientIp,
  parseAllowedTurnstileHostnames,
  verifyTurnstileToken,
} from '../_shared/turnstile.ts'
import { runInciComplianceEngine } from './inciEngine.ts'
import { handleSafeRewrite } from './safeRewrite.ts'
import {
  buildPublicClientHashSource,
  COMPLIANCE_DISCLAIMER_ID,
  COMPLIANCE_TURNSTILE_ACTION,
  getWibDateKey,
  PUBLIC_DAILY_LIMIT,
  summarizeFindings,
  validateComplianceRequest,
  type ComplianceFinding,
  type QuotaMeta,
} from './validation.ts'

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input)
  const buf = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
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
    const allowUnprotectedDev = Deno.env.get('ALLOW_UNPROTECTED_COMPLIANCE_DEV') === 'true'

    const validated = validateComplianceRequest(rawBody, {
      requireCaptchaForPublic: Boolean(turnstileSecret) || !allowUnprotectedDev,
    })
    if (!validated.ok) return jsonError(req, validated.error, 400)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey)

    // Optional Layer-1 AI rewrite enforces strict JWT + Age Gate + circuit breaker + 3x/month quota
    if (validated.data.mode === 'rewrite_safe') {
      return await handleSafeRewrite({
        req,
        supabaseService,
        supabaseUrl,
        supabaseAnonKey,
        text: validated.data.text,
      })
    }

    if (!turnstileSecret && !allowUnprotectedDev) {
      return jsonError(
        req,
        'Layanan verifikasi keamanan belum dikonfigurasi.',
        503,
        'CAPTCHA_NOT_CONFIGURED'
      )
    }

    const clientIp = extractClientIp(req)
    if (turnstileSecret) {
      if (!validated.data.captchaToken) {
        return jsonError(req, 'Verifikasi keamanan (CAPTCHA) diperlukan.', 403, 'CAPTCHA_REQUIRED')
      }
      const allowedHostnames = parseAllowedTurnstileHostnames(Deno.env.get('TURNSTILE_HOSTNAMES'))
      const verified = await verifyTurnstileToken({
        secret: turnstileSecret,
        token: validated.data.captchaToken,
        expectedAction: COMPLIANCE_TURNSTILE_ACTION,
        clientIp,
        allowedHostnames,
        logPrefix: 'check-script-compliance',
      })
      if (!verified) {
        return jsonError(
          req,
          'Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi verifikasi lalu coba kembali.',
          403,
          'CAPTCHA_INVALID'
        )
      }
    }

    // Atomic daily public quota (3x/day WIB per SHA-256 of IP + UA + WIB date)
    const toolType = validated.data.mode === 'check_script' ? 'script_check' : 'inci_check'
    const hashSource = buildPublicClientHashSource(
      clientIp,
      req.headers.get('user-agent'),
      getWibDateKey()
    )
    const clientHash = await sha256Hex(hashSource)

    const { data: quotaRows, error: quotaErr } = await supabaseService.rpc(
      'check_and_increment_public_quota',
      {
        p_client_hash: clientHash,
        p_tool_type: toolType,
        p_daily_limit: PUBLIC_DAILY_LIMIT,
      }
    )

    if (quotaErr || !Array.isArray(quotaRows) || quotaRows.length === 0) {
      console.error('[check-script-compliance] Public quota RPC failed:', quotaErr)
      return jsonError(req, 'Gagal memeriksa batas pemakaian harian.', 500)
    }

    const row = quotaRows[0] as {
      allowed: boolean
      current_count: number
      remaining: number
      limit_value: number
    }
    const quota: QuotaMeta = {
      allowed: row.allowed,
      current_count: row.current_count,
      remaining: row.remaining,
      limit_value: row.limit_value,
      period: 'daily',
    }

    if (!quota.allowed) {
      return jsonResponse(
        req,
        {
          success: false,
          code: 'PUBLIC_QUOTA_EXCEEDED',
          error: `Batas gratis hari ini (${PUBLIC_DAILY_LIMIT}x/hari) telah tercapai. Kembali besok atau daftar akun gratis untuk mengelola kebutuhan kepatuhanmu.`,
          quota,
          disclaimer: COMPLIANCE_DISCLAIMER_ID,
        },
        429
      )
    }

    if (validated.data.mode === 'check_script') {
      const { data: evalData, error: evalErr } = await supabaseService.rpc(
        'evaluate_compliance_text',
        { p_input: validated.data.text }
      )
      if (evalErr) {
        console.error('[check-script-compliance] evaluate_compliance_text error:', evalErr)
        return jsonError(req, 'Gagal mengevaluasi kepatuhan naskah saat ini.', 500)
      }

      const findings = Array.isArray(evalData) ? (evalData as ComplianceFinding[]) : []
      return jsonResponse(
        req,
        {
          success: true,
          mode: 'check_script',
          findings,
          summary: summarizeFindings(findings),
          quota,
          disclaimer: COMPLIANCE_DISCLAIMER_ID,
        },
        200
      )
    }

    const inciPayload = await runInciComplianceEngine({
      supabaseService,
      inciText: validated.data.inciText,
      productQuery: validated.data.productQuery,
    })

    return jsonResponse(
      req,
      {
        success: true,
        mode: 'check_inci',
        ...inciPayload,
        regulatory_summary: summarizeFindings(inciPayload.regulatory_findings),
        quota,
        disclaimer: COMPLIANCE_DISCLAIMER_ID,
      },
      200
    )
  } catch (err) {
    console.error('[check-script-compliance] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan internal saat memeriksa kepatuhan.', 500)
  }
})
