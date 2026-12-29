import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors } from '../_shared/cors.ts'
import { jsonError, jsonResponse } from '../_shared/http.ts'
import { AiProviderError, callAiProvider, estimateCostUsd } from '../_shared/aiProviders.ts'

const ALLOWED_SECRET_NAMES = new Set([
  'gemini_api_key',
  'google_api_key',
  'anthropic_api_key',
  'claude_api_key',
  'openai_api_key',
  'groq_api_key',
  'tavily_api_key',
  'brave_api_key',
])

const ALLOWED_TEST_PROVIDERS = new Set(['google', 'anthropic', 'groq'])

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  if (req.method !== 'POST') {
    return jsonError(req, 'Method not allowed', 405)
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return jsonError(req, 'Unauthorized: missing auth header', 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser()
    if (userErr || !userData?.user) {
      return jsonError(req, 'Unauthorized: invalid session', 401)
    }

    // [SEC-E05] Enforce strict technical RBAC (super_admin / admin / tech_lead) rather than broad is_admin()
    const [{ data: canManageVault, error: roleErr }, { data: callerRoles }] = await Promise.all([
      supabaseAuth.rpc('has_role', { p_role: 'tech_lead' }),
      supabaseAuth.rpc('get_my_roles'),
    ])
    if (roleErr || !canManageVault) {
      return jsonError(req, 'Forbidden: hanya super_admin atau tech_lead yang berhak mengelola Vault AI', 403)
    }

    let body: Record<string, unknown>
    try {
      body = await req.json()
    } catch {
      return jsonError(req, 'Payload JSON tidak valid', 400)
    }

    const supabaseService = createClient(supabaseUrl, supabaseServiceKey)

    // Action: LIST SECRETS METADATA (names & timestamps only, NEVER decrypted values)
    if (body?.action === 'list_secrets') {
      const { data: rows, error: listErr } = await supabaseService.rpc('list_vault_secrets_metadata')
      if (listErr) {
        console.error('[admin-set-api-key] list_vault_secrets_metadata error:', listErr)
        return jsonError(req, 'Gagal membaca daftar metadata kunci Vault.', 500)
      }
      const secrets = (Array.isArray(rows) ? rows : [])
        .filter((row): row is { name: string; description?: string; created_at?: string; updated_at?: string } =>
          Boolean(row && typeof row === 'object' && typeof row.name === 'string' && ALLOWED_SECRET_NAMES.has(row.name))
        )
        .map((row) => ({
          name: row.name,
          description: typeof row.description === 'string' ? row.description : '',
          created_at: typeof row.created_at === 'string' ? row.created_at : null,
          updated_at: typeof row.updated_at === 'string' ? row.updated_at : null,
        }))
      return jsonResponse(req, { success: true, secrets }, 200)
    }

    // Action: TEST CONNECTION (End-to-End AI model ping)
    if (body?.action === 'test_connection') {
      const provider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : ''
      const modelName = typeof body.model_name === 'string' ? body.model_name.trim() : ''
      const secretName = typeof body.secret_name === 'string' ? body.secret_name.trim() : ''
      const secretValue = typeof body.secret_value === 'string' ? body.secret_value.trim() : ''

      if (!provider || !modelName || !secretName) {
        return jsonError(req, 'provider, model_name, dan secret_name wajib diisi untuk pengetesan.', 400)
      }
      if (!ALLOWED_TEST_PROVIDERS.has(provider)) {
        return jsonError(req, `Provider "${provider}" belum didukung untuk pengetesan koneksi.`, 400)
      }
      if (!ALLOWED_SECRET_NAMES.has(secretName)) {
        return jsonError(req, 'Nama secret tidak termasuk dalam daftar kredensial AI yang diizinkan.', 400)
      }
      if (modelName.length < 2 || modelName.length > 100) {
        return jsonError(req, 'Nama model tidak valid.', 400)
      }

      let resolvedApiKey = secretValue
      if (!resolvedApiKey) {
        const { data: vaultKey, error: vaultErr } = await supabaseService.rpc('get_decrypted_secret', {
          secret_name: secretName,
        })
        if (vaultErr || !vaultKey) {
          return jsonError(req, `API Key "${secretName}" tidak ditemukan di Vault. Simpan API key terlebih dahulu.`, 404)
        }
        resolvedApiKey = vaultKey as string
      }

      const startTime = performance.now()
      try {
        const aiResponse = await callAiProvider({
          provider: provider as 'google' | 'anthropic' | 'groq',
          modelName,
          apiKey: resolvedApiKey,
          systemPrompt: 'Kamu adalah model AI sistem. Jawab hanya dengan 1 kalimat singkat bahwa kamu aktif dan siap.',
          messages: [{ role: 'user', content: 'Tes koneksi sistem Skincluv. Konfirmasi status kamu.' }],
          parameters: { thinking_budget: 0, max_tokens: 60 },
        })
        const latencyMs = Math.round(performance.now() - startTime)

        // Log test connection token consumption for AI cost tracking
        try {
          const { data: cfg } = await supabaseService
            .from('model_configs')
            .select('id, feature_id')
            .eq('provider', provider)
            .eq('is_active', true)
            .limit(1)
            .maybeSingle()

          if (cfg?.id && cfg?.feature_id) {
            const { data: pv } = await supabaseService
              .from('prompt_versions')
              .select('id')
              .eq('feature_id', cfg.feature_id)
              .eq('is_active', true)
              .limit(1)
              .maybeSingle()

            if (pv?.id) {
              const actualModel = aiResponse.modelUsed || modelName
              const costUsd = estimateCostUsd(
                actualModel,
                aiResponse.inputTokens,
                aiResponse.outputTokens,
                aiResponse.tokensUsed
              )
              const { error: logErr } = await supabaseService.from('ai_request_logs').insert({
                user_id: userData.user.id,
                feature_id: cfg.feature_id,
                prompt_version_id: pv.id,
                model_config_id: cfg.id,
                provider_id: provider,
                input_summary: '[ADMIN:test_connection] Ping model status',
                output_summary: aiResponse.content.trim().slice(0, 300),
                raw_output: aiResponse.rawResponse ?? {},
                tokens_used: aiResponse.tokensUsed,
                input_tokens: aiResponse.inputTokens,
                output_tokens: aiResponse.outputTokens,
                latency_ms: latencyMs,
                cost_usd: costUsd,
                status: 'success',
              })
              if (logErr) {
                console.warn('[admin-set-api-key] Failed writing telemetry log:', logErr)
              }
            }
          }
        } catch (logErr) {
          console.warn('[admin-set-api-key] Warning logging test_connection:', logErr)
        }

        return jsonResponse(req, {
          success: true,
          latency_ms: latencyMs,
          output: aiResponse.content.trim(),
          tokens_used: aiResponse.tokensUsed,
          provider,
          model_name: modelName,
        }, 200)
      } catch (callErr) {
        const latencyMs = Math.round(performance.now() - startTime)
        console.error('[admin-set-api-key] Test connection failed:', callErr)
        const statusHint = callErr instanceof AiProviderError
          ? ` (HTTP ${callErr.details.httpStatus}${callErr.details.providerCode ? ` / ${callErr.details.providerCode}` : ''})`
          : ''
        return jsonError(req, `Gagal menghubungi model "${modelName}" via ${provider} dalam ${latencyMs}ms${statusHint}. Periksa API key dan nama model.`, 502)
      }
    }

    // Default Action: SET VAULT SECRET (allowlisted secrets only + mandatory audit log)
    const secretName = typeof body?.secret_name === 'string' ? body.secret_name.trim() : ''
    const secretValue = typeof body?.secret_value === 'string' ? body.secret_value.trim() : ''

    if (!secretName || !secretValue) {
      return jsonError(req, 'secret_name dan secret_value wajib diisi', 400)
    }
    if (!ALLOWED_SECRET_NAMES.has(secretName)) {
      return jsonError(req, 'Nama secret tidak termasuk dalam daftar kredensial AI yang diizinkan.', 400)
    }
    if (secretValue.length < 8 || secretValue.length > 512) {
      return jsonError(req, 'Panjang nilai API key harus antara 8 hingga 512 karakter.', 400)
    }

    const { data: secretId, error: vaultErr } = await supabaseService.rpc('set_vault_secret', {
      secret_name: secretName,
      secret_value: secretValue,
      secret_description: 'Managed by Admin Panel',
    })

    if (vaultErr) {
      console.error('[admin-set-api-key] Vault RPC error:', vaultErr)
      return jsonError(req, 'Gagal menyimpan kredensial ke Vault.', 500)
    }

    const primaryRole = Array.isArray(callerRoles) && callerRoles.length > 0
      ? String(callerRoles[0])
      : 'tech_lead'

    const { error: auditErr } = await supabaseService.from('admin_audit_logs').insert({
      actor_id: userData.user.id,
      actor_email: userData.user.email ?? null,
      actor_role: primaryRole,
      action: 'SET_VAULT_SECRET',
      target_type: 'vault_secret',
      target_id: secretName,
      details: { secret_id: secretId, source: 'admin-set-api-key' },
    })
    if (auditErr) {
      console.warn('[admin-set-api-key] Failed writing admin_audit_logs:', auditErr)
    }

    return jsonResponse(req, { success: true, secret_id: secretId }, 200)
  } catch (err) {
    console.error('[admin-set-api-key] Unhandled error:', err)
    return jsonError(req, 'Terjadi kesalahan sistem internal.', 500)
  }
})
