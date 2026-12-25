// check-script-compliance/safeRewrite.ts
// Optional Layer-1 Safe Script Rewriter (T1.2): strict JWT, Age Gate 18+, daily circuit breaker,
// 3x/month free account quota (user:<id>:YYYY-MM), gemini-2.5-flash-lite, zero Search Grounding.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { AI_ROUTER, estimateCostUsd } from '../_shared/aiPricing.ts'
import { checkDailyCircuitBreaker } from '../_shared/circuitBreaker.ts'
import { callGemini } from '../_shared/geminiProvider.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'
import {
  buildMonthlyUserQuotaKey,
  COMPLIANCE_DISCLAIMER_ID,
  getWibMonthKey,
  SAFE_REWRITE_MONTHLY_LIMIT,
  summarizeFindings,
  type ComplianceFinding,
  type QuotaMeta,
} from './validation.ts'

const SAFE_REWRITE_SYSTEM_PROMPT = `Kamu adalah editor kepatuhan naskah pemasaran kosmetik Indonesia.
Tugasmu: tulis ulang naskah penjual/kreator agar tetap persuasif dan alami namun menghindari klaim terlarang PerBPOM No. 3/2022, PerBPOM No. 18/2024, PerBPOM No. 25/2025, TikTok Shop AHR/CHR, serta klaim halal tanpa nomor sertifikat BPJPH.

Aturan wajib:
1. Jangan gunakan kata medis/obat (menyembuhkan, mengobati, diagnosis, terapi, resep, klinis, memutihkan, menghilangkan jerawat/flek/kerutan, detoksifikasi).
2. Gunakan frasa kosmetik yang defensible (mis. "membantu merawat", "membantu menyamarkan tampilan", "membantu menjaga kelembapan").
3. Jangan menjanjikan hasil instan/permanen, "100% aman", "dijamin lolos BPOM/TikTok", nomor WA/rekening, tautan eksternal, atau algospeak.
4. Jangan mengarang nomor notifikasi BPOM (NA...) atau sertifikat halal (ID...). Jika naskah menyebut izin tanpa nomor, hapus klaim berlebihan atau tulis placeholder faktual "[isi nomor NA aktif jika ada]".
5. Kembalikan HANYA teks naskah hasil tulis ulang dalam Bahasa Indonesia yang siap dibaca/ditempel, tanpa markdown heading atau penjelasan tambahan.`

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

export async function handleSafeRewrite(params: {
  req: Request
  supabaseService: ReturnType<typeof createClient>
  supabaseUrl: string
  supabaseAnonKey: string
  text: string
}): Promise<Response> {
  const { req, supabaseService, supabaseUrl, supabaseAnonKey, text } = params

  // 1. Strict JWT verification (verify_jwt = false at gateway for public modes)
  const authHeader = req.headers.get('Authorization')?.trim() ?? ''
  if (!authHeader.startsWith('Bearer ') || authHeader === `Bearer ${supabaseAnonKey}`) {
    return jsonError(
      req,
      'Silakan masuk dengan akun (OTP Email 6 digit) untuk memakai fitur Tulis Ulang Aman (AI).',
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
    return jsonError(req, 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.', 401, 'AUTH_INVALID')
  }

  // 2. Age Gate 18+ audit check (Invariant 24)
  const { data: profile } = await supabaseService
    .from('profiles')
    .select('age_verified_at')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile?.age_verified_at) {
    return jsonError(
      req,
      'Konfirmasi usia minimal 18 tahun diperlukan sebelum menggunakan fitur AI.',
      403,
      'AGE_GATE_REQUIRED'
    )
  }

  // 3. Global daily spend circuit breaker (T0.2)
  const breaker = await checkDailyCircuitBreaker(supabaseService)
  if (!breaker.allowed) {
    return jsonError(
      req,
      'Batas kuota harian AI global sedang tercapai. Gunakan saran kalimat aman gratis dari hasil pemeriksaan di bawah.',
      503,
      'AI_DAILY_CAP_REACHED'
    )
  }

  // 4. Atomic monthly free account quota (3x/month per user in WIB)
  const quotaKey = buildMonthlyUserQuotaKey(user.id, getWibMonthKey())
  const { data: quotaRows, error: quotaErr } = await supabaseService.rpc(
    'check_and_increment_public_quota',
    {
      p_client_hash: quotaKey,
      p_tool_type: 'safe_rewrite',
      p_daily_limit: SAFE_REWRITE_MONTHLY_LIMIT,
    }
  )
  if (quotaErr || !Array.isArray(quotaRows) || quotaRows.length === 0) {
    console.error('[check-script-compliance] safe_rewrite quota RPC failed:', quotaErr)
    return jsonError(req, 'Gagal memeriksa kuota bulanan Tulis Ulang Aman.', 500)
  }

  const quotaRow = quotaRows[0] as {
    allowed: boolean
    current_count: number
    remaining: number
    limit_value: number
  }
  const quota: QuotaMeta = {
    allowed: quotaRow.allowed,
    current_count: quotaRow.current_count,
    remaining: quotaRow.remaining,
    limit_value: quotaRow.limit_value,
    period: 'monthly',
  }

  if (!quota.allowed) {
    return jsonResponse(
      req,
      {
        success: false,
        code: 'SAFE_REWRITE_QUOTA_EXCEEDED',
        error: `Kuota gratis Tulis Ulang Aman bulan ini (${SAFE_REWRITE_MONTHLY_LIMIT}x/bulan) sudah habis. Gunakan saran alternatif gratis di hasil pemeriksaan atau nantikan paket Skincluv Comply.`,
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

  // 5. Evaluate findings server-side (never trust client-supplied findings)
  const { data: findingsData } = await supabaseService.rpc('evaluate_compliance_text', {
    p_input: text,
  })
  const initialFindings = Array.isArray(findingsData) ? (findingsData as ComplianceFinding[]) : []

  const apiKey = await resolveGeminiKey(supabaseService)
  if (!apiKey) {
    await rollbackQuota()
    return jsonError(req, 'Layanan AI sementara belum dikonfigurasi.', 503, 'AI_NOT_CONFIGURED')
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
      parameters: { temperature: 0.3, max_tokens: 1200, thinking_budget: 0 },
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
      'Layanan Tulis Ulang Aman sedang sibuk. Kuota bulanan Anda telah dikembalikan.',
      503,
      'AI_PROVIDER_ERROR'
    )
  }

  // 6. Re-verify AI output with deterministic Layer-0 rules (never guarantee zero penalty)
  const { data: postData } = await supabaseService.rpc('evaluate_compliance_text', {
    p_input: aiContent.slice(0, 5000),
  })
  const remainingFindings = Array.isArray(postData) ? (postData as ComplianceFinding[]) : []

  // 7. Best-effort cost telemetry log so global circuit breaker counts safe_rewrite spend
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
          input_summary: 'compliance safe_rewrite',
          output_summary: `rewrite chars=${aiContent.length} remaining=${remainingFindings.length}`.slice(0, 200),
          raw_output: { mode: 'safe_rewrite', model: modelUsed },
          tokens_used: tokensUsed,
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
