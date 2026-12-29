// check-script-compliance/safeRewrite.ts
// Optional Layer-1 Safe Script Rewriter (T1.2 & T2.4): strict JWT, Age Gate 18+, daily circuit
// breaker, per-minute burst guard, tier-aware monthly quota (Free 3 / Comply 100 / Brand Suite 300),
// gemini-3.5-flash-lite, zero Search Grounding.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { AI_ROUTER, estimateCostUsd } from '../_shared/aiPricing.ts'
import { checkDailyCircuitBreaker } from '../_shared/circuitBreaker.ts'
import { callGemini } from '../_shared/geminiProvider.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'
import {
  buildMonthlyUserQuotaKey,
  COMPLIANCE_DISCLAIMER_ID,
  getWibMonthKey,
  resolveSafeRewriteMonthlyLimit,
  SAFE_REWRITE_BURST_PER_MIN,
  summarizeFindings,
  type ComplianceFinding,
  type QuotaMeta,
} from './validation.ts'

const SAFE_REWRITE_SYSTEM_PROMPT = `Kamu adalah editor kepatuhan naskah pemasaran kosmetik Indonesia.
Tugasmu: tulis ulang naskah penjual/kreator agar tetap persuasif dan alami namun menghindari klaim terlarang PerBPOM No. 3/2022, PerBPOM No. 18/2024, PerBPOM No. 25/2025, TikTok Shop AHR/CHR, serta klaim halal tanpa nomor sertifikat BPJPH.

Aturan wajib:
1. Jangan gunakan kata medis/obat (menyembuhkan, mengobati, diagnosis, terapi, resep, klinis, memutihkan, menghilangkan jerawat/flek/kerutan, detoksifikasi).
2. Gunakan frasa kosmetik defensible (mis. "membantu merawat", "membantu menyamarkan tampilan", "membantu menjaga kelembapan").
3. Jangan menjanjikan hasil instan/permanen, "100% aman", "dijamin lolos BPOM/TikTok", nomor WA/rekening, tautan eksternal, atau algospeak.
4. Jangan mengarang nomor notifikasi BPOM (NA...) atau sertifikat halal (ID...). Hapus klaim berlebihan atau tulis "[isi nomor NA aktif jika ada]".
5. Kembalikan HANYA teks naskah hasil tulis ulang dalam Bahasa Indonesia siap pakai tanpa markdown heading atau penjelasan tambahan.`

async function resolveGeminiKey(supabaseService: ReturnType<typeof createClient>): Promise<string> {
  try {
    const { data, error } = await supabaseService.rpc('get_decrypted_secret', {
      secret_name: 'gemini_api_key',
    })
    if (!error && data) return String(data)
  } catch {
    // Fallback to environment variable
  }
  return (Deno.env.get('AI_KEY_GEMINI_API_KEY') ?? Deno.env.get('GEMINI_API_KEY') ?? '').trim()
}

async function resolveUserRewriteEntitlement(
  supabaseService: ReturnType<typeof createClient>,
  userId: string
): Promise<{ monthlyLimit: number; planName: string }> {
  const { data: activeSub } = await supabaseService
    .from('active_subscriptions')
    .select('tier_slug, tier_name, tier_features')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const featuresObj =
    activeSub?.tier_features && typeof activeSub.tier_features === 'object' && !Array.isArray(activeSub.tier_features)
      ? (activeSub.tier_features as Record<string, unknown>)
      : null
  const slug = typeof activeSub?.tier_slug === 'string' ? activeSub.tier_slug : 'free'
  const monthlyLimit = resolveSafeRewriteMonthlyLimit(slug, featuresObj)
  const planName =
    typeof activeSub?.tier_name === 'string' && activeSub.tier_name.trim()
      ? activeSub.tier_name.trim()
      : 'Gratis'
  return { monthlyLimit, planName }
}

export async function handleSafeRewrite(params: {
  req: Request
  supabaseService: ReturnType<typeof createClient>
  supabaseUrl: string
  supabaseAnonKey: string
  text: string
}): Promise<Response> {
  const { req, supabaseService, supabaseUrl, supabaseAnonKey, text } = params

  const authHeader = req.headers.get('Authorization')?.trim() ?? ''
  if (!authHeader.startsWith('Bearer ') || authHeader === `Bearer ${supabaseAnonKey}`) {
    return jsonError(
      req,
      'Masuk dulu pakai kode email ya untuk memakai fitur Tulis Ulang Aman (AI).',
      401,
      'AUTH_REQUIRED'
    )
  }

  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: authErr } = await supabaseUser.auth.getUser()
  const user = userData?.user
  if (authErr || !user) {
    return jsonError(req, 'Sesi masukmu sudah berakhir. Silakan masuk lagi ya.', 401, 'AUTH_INVALID')
  }

  const { data: profile } = await supabaseService
    .from('profiles')
    .select('age_verified_at')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile?.age_verified_at) {
    return jsonError(
      req,
      'Konfirmasi usia minimal 18 tahun dulu ya sebelum memakai fitur Tulis Ulang Aman.',
      403,
      'AGE_GATE_REQUIRED'
    )
  }

  const { data: burstAllowed } = await supabaseService.rpc('consume_rate_limit', {
    p_user_id: user.id, p_feature_slug: 'safe_rewrite',
    p_window_seconds: 60, p_max_requests: SAFE_REWRITE_BURST_PER_MIN,
  })
  if (burstAllowed === false) {
    return jsonError(req, 'Sebentar ya, permintaan terlalu cepat. Tunggu beberapa detik lalu coba lagi.', 429, 'RATE_LIMITED')
  }

  const breaker = await checkDailyCircuitBreaker(supabaseService)
  if (!breaker.allowed) {
    return jsonError(req, 'Fitur tulis ulang sedang sangat ramai hari ini. Pakai saran kalimat aman gratis di bawah dulu ya, atau coba lagi besok.', 503, 'AI_DAILY_CAP_REACHED')
  }

  const { monthlyLimit, planName } = await resolveUserRewriteEntitlement(supabaseService, user.id)
  const quotaKey = buildMonthlyUserQuotaKey(user.id, getWibMonthKey())
  const { data: quotaRows, error: quotaErr } = await supabaseService.rpc('check_and_increment_public_quota', {
    p_client_hash: quotaKey, p_tool_type: 'safe_rewrite', p_daily_limit: monthlyLimit,
  })
  if (quotaErr || !Array.isArray(quotaRows) || quotaRows.length === 0) {
    console.error('[check-script-compliance] safe_rewrite quota RPC failed:', quotaErr)
    return jsonError(req, 'Gagal memeriksa kuota bulananmu. Coba lagi sebentar ya.', 500)
  }

  const row = quotaRows[0] as { allowed: boolean; current_count: number; remaining: number; limit_value: number }
  const quota: QuotaMeta = {
    allowed: row.allowed, current_count: row.current_count, remaining: row.remaining, limit_value: row.limit_value, period: 'monthly',
  }

  if (!quota.allowed) {
    return jsonResponse(
      req,
      {
        success: false,
        code: 'SAFE_REWRITE_QUOTA_EXCEEDED',
        error: `Kuota Tulis Ulang Aman paket ${planName} bulan ini (${monthlyLimit}x) sudah habis. Pakai saran kalimat gratis di bawah atau cek pilihan paket untuk kuota lebih besar.`,
        quota,
        disclaimer: COMPLIANCE_DISCLAIMER_ID,
      },
      429
    )
  }

  const rollbackQuota = async () => {
    await supabaseService.rpc('rollback_public_quota', {
      p_client_hash: quotaKey,
      p_tool_type: 'safe_rewrite',
    })
  }

  const { data: findingsData } = await supabaseService.rpc('evaluate_compliance_text', {
    p_input: text,
  })
  const initialFindings = Array.isArray(findingsData) ? (findingsData as ComplianceFinding[]) : []

  const apiKey = await resolveGeminiKey(supabaseService)
  if (!apiKey) {
    await rollbackQuota()
    return jsonError(
      req,
      'Fitur tulis ulang otomatis sedang dalam pemeliharaan sebentar. Pakai saran kalimat aman gratis di bawah dulu ya.',
      503,
      'AI_NOT_CONFIGURED'
    )
  }

  const findingsSummary =
    initialFindings.length > 0
      ? initialFindings
          .slice(0, 15)
          .map(
            (f, i) =>
              `${i + 1}. [${f.severity.toUpperCase()}] "${f.matched_snippet}" (${f.regulation_ref}) -> Saran: ${f.safe_alternative_id}`
          )
          .join('\n')
      : 'Tidak ada pelanggaran literal terdeteksi; haluskan kalimat agar tetap objektif dan sesuai kaidah promosi kosmetik.'

  const startMs = Date.now()
  let aiContent = ''
  let modelUsed = AI_ROUTER.DEFAULT_MODEL
  let inputTokens = 0
  let outputTokens = 0
  let tokensUsed = 0

  try {
    const aiRes = await callGemini({
      provider: 'google',
      modelName: AI_ROUTER.DEFAULT_MODEL,
      apiKey,
      systemPrompt: SAFE_REWRITE_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `NASKAH ASLI:\n"""\n${text}\n"""\n\nTEMUAN ATURAN:\n${findingsSummary}\n\nTulis ulang naskah asli di atas agar lebih aman dan tetap natural.`,
        },
      ],
      parameters: { max_tokens: 1200, thinking_budget: 0 },
    })
    aiContent = aiRes.content.trim()
    modelUsed = aiRes.modelUsed
    inputTokens = aiRes.inputTokens
    outputTokens = aiRes.outputTokens
    tokensUsed = aiRes.tokensUsed
  } catch (err) {
    console.warn('[check-script-compliance] safe_rewrite Gemini error:', err)
    await rollbackQuota()
    return jsonError(
      req,
      'Fitur tulis ulang sedang sibuk sebentar. Tenang, kuota bulanmu sudah kami kembalikan otomatis.',
      503,
      'AI_PROVIDER_ERROR'
    )
  }

  const { data: postData } = await supabaseService.rpc('evaluate_compliance_text', {
    p_input: aiContent.slice(0, 5000),
  })
  const remainingFindings = Array.isArray(postData) ? (postData as ComplianceFinding[]) : []

  try {
    const { data: feat } = await supabaseService
      .from('ai_features')
      .select('id')
      .eq('slug', 'chatbot')
      .maybeSingle()
    if (feat?.id) {
      const [promptRes, modelRes] = await Promise.all([
        supabaseService
          .from('prompt_versions')
          .select('id')
          .eq('feature_id', feat.id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabaseService
          .from('model_configs')
          .select('id')
          .eq('feature_id', feat.id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])
      if (promptRes.data?.id && modelRes.data?.id) {
        await supabaseService.from('ai_request_logs').insert({
          user_id: user.id,
          feature_id: feat.id,
          prompt_version_id: promptRes.data.id,
          model_config_id: modelRes.data.id,
          provider_id: 'google',
          input_summary: `compliance safe_rewrite (${planName})`.slice(0, 120),
          output_summary: `rewrite chars=${aiContent.length} remaining=${remainingFindings.length}`.slice(0, 200),
          raw_output: { mode: 'safe_rewrite', model: modelUsed, monthly_limit: monthlyLimit },
          tokens_used: tokensUsed,
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          latency_ms: Date.now() - startMs,
          cost_usd: estimateCostUsd(modelUsed, inputTokens, outputTokens, tokensUsed),
          status: 'success',
        })
      }
    }
  } catch (logErr) {
    console.warn('[check-script-compliance] Telemetry log warning:', logErr)
  }

  return jsonResponse(
    req,
    {
      success: true,
      mode: 'rewrite_safe',
      rewritten_text: aiContent,
      model_used: modelUsed,
      remaining_findings: remainingFindings,
      remaining_summary: summarizeFindings(remainingFindings),
      quota,
      disclaimer: COMPLIANCE_DISCLAIMER_ID,
    },
    200
  )
}
