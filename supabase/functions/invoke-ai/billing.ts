// invoke-ai/billing.ts
// Rate limiting, quota/credit deduction, strict replay protection, Vault lookup, and error DTO mapping.

import { AiProviderError } from '../_shared/aiProviders.ts'
import type { AIErrorCode, AIErrorDTO, FeatureSlug } from './types.ts'
import { jsonError, jsonResponse, scheduleBackground } from './validation.ts'

const RATE_LIMIT_WINDOW_SECONDS = 60
const RATE_LIMIT_MAX = 10

const CREDIT_COST_PER_FEATURE: Record<FeatureSlug, number> = {
  face_validation: 0,
  face_analysis: 5,
  ingredient_scan: 3,
  chatbot: 1,
}

export function resolveCreditCost(featureSlug: FeatureSlug, dbCreditCost: number | null): number {
  if (typeof dbCreditCost === 'number' && dbCreditCost >= 0) {
    return dbCreditCost
  }
  return CREDIT_COST_PER_FEATURE[featureSlug] ?? 3
}

/**
 * Enforce 10 req/min/user/feature using atomic DB RPC consume_rate_limit with synchronous fallback.
 */
export async function checkAndRecordRateLimit(
  supabaseService: any,
  userId: string,
  featureSlug: FeatureSlug
): Promise<boolean> {
  const { data: allowed, error: rpcErr } = await supabaseService.rpc('consume_rate_limit', {
    p_user_id: userId,
    p_feature_slug: featureSlug,
    p_window_seconds: RATE_LIMIT_WINDOW_SECONDS,
    p_max_requests: RATE_LIMIT_MAX,
  })

  if (!rpcErr && typeof allowed === 'boolean') {
    return allowed
  }

  // Fallback for remote DB prior to Migration 094: count first, insert synchronously
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_SECONDS * 1000).toISOString()
  const { count: recentCount } = await supabaseService
    .from('rate_limit_log')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('feature_slug', featureSlug)
    .gte('requested_at', windowStart)

  if ((recentCount ?? 0) >= RATE_LIMIT_MAX) {
    return false
  }

  const { error: insertErr } = await supabaseService.from('rate_limit_log').insert({
    user_id: userId,
    feature_slug: featureSlug,
  })
  if (insertErr) {
    console.warn('[invoke-ai] Rate limit insert fallback warning:', insertErr)
  }

  scheduleBackground(
    supabaseService
      .from('rate_limit_log')
      .delete()
      .eq('user_id', userId)
      .eq('feature_slug', featureSlug)
      .lt('requested_at', new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_SECONDS * 1000).toISOString())
  )

  return true
}

export async function deductUsage(
  supabaseService: any,
  req: Request,
  params: {
    userId: string
    featureId: string
    featureSlug: FeatureSlug
    creditCost: number
    subscriptionId?: string
    useCoins: boolean
    operationRef: string
  }
): Promise<
  | { ok: true; deductMode: 'quota' | 'coin' | null; deductedFeatureId: string }
  | { ok: false; response: Response }
> {
  const { userId, featureId, featureSlug, creditCost, subscriptionId, useCoins, operationRef } = params
  if (creditCost === 0) {
    return { ok: true, deductMode: null, deductedFeatureId: featureId }
  }

  if (subscriptionId) {
    const { data: univFeature } = await supabaseService
      .from('ai_features')
      .select('id')
      .eq('slug', 'universal_ai')
      .eq('is_active', true)
      .maybeSingle()

    if (univFeature?.id) {
      const { data: quotaOk } = await supabaseService.rpc('deduct_quota', {
        p_user_id: userId,
        p_feature_id: univFeature.id,
        p_subscription_id: subscriptionId,
      })

      if (quotaOk) {
        return { ok: true, deductMode: 'quota', deductedFeatureId: univFeature.id }
      }
    }
  }

  if (!useCoins) {
    return {
      ok: false,
      response: jsonResponse(
        req,
        {
          success: false,
          error: 'Kuota bulanan habis. Gunakan AI Credits atau upgrade paket Akses.',
          code: 'QUOTA_EXCEEDED',
          credit_cost: creditCost,
          coin_cost: creditCost,
          feature_slug: featureSlug,
        },
        402
      ),
    }
  }

  // [SEC-E01] Reject replayed operationRef even on pre-094 remote DB before calling deduct_coins
  const { data: existingTx, error: replayErr } = await supabaseService
    .from('coin_transactions')
    .select('id')
    .eq('user_id', userId)
    .eq('reference_id', operationRef)
    .eq('type', 'ai_usage')
    .maybeSingle()

  if (replayErr) {
    console.error('[invoke-ai] Idempotency pre-check error:', replayErr)
    return { ok: false, response: jsonError(req, 'Gagal memverifikasi transaksi AI Credits.', 503, 'AI_SERVICE_ERROR') }
  }
  if (existingTx) {
    return {
      ok: false,
      response: jsonError(
        req,
        'Permintaan ini sudah pernah diproses. Muat ulang halaman dan coba lagi.',
        409,
        'AI_OPERATION_DUPLICATE'
      ),
    }
  }

  const { data: creditOk, error: deductErr } = await supabaseService.rpc('deduct_coins', {
    p_user_id: userId,
    p_amount: creditCost,
    p_reference_id: operationRef,
  })

  if (
    deductErr &&
    (deductErr.code === '23505' || String(deductErr.message || '').includes('DUPLICATE_OPERATION_REF'))
  ) {
    return {
      ok: false,
      response: jsonError(
        req,
        'Permintaan ini sudah pernah diproses. Muat ulang halaman dan coba lagi.',
        409,
        'AI_OPERATION_DUPLICATE'
      ),
    }
  }

  if (deductErr || !creditOk) {
    return {
      ok: false,
      response: jsonError(
        req,
        'AI Credits tidak mencukupi. Selesaikan Misi Glow untuk mendapatkan Credits atau upgrade paket Glow/Pro.',
        402,
        'INSUFFICIENT_CREDITS'
      ),
    }
  }

  return { ok: true, deductMode: 'coin', deductedFeatureId: featureId }
}

/**
 * [BE-E03] Inspect RPC error and throw on failure so credit_status accurately reports PENDING.
 */
export async function rollbackDeduction(
  supabaseService: any,
  userId: string,
  featureId: string,
  subscriptionId: string | undefined,
  mode: 'quota' | 'coin' | null,
  coinAmount?: number,
  operationRef?: string
): Promise<void> {
  if (!mode) return
  const { error } = await supabaseService.rpc('rollback_deduction', {
    p_user_id: userId,
    p_feature_id: featureId,
    p_subscription_id: subscriptionId ?? '00000000-0000-0000-0000-000000000000',
    p_mode: mode,
    p_coin_amount: mode === 'coin' ? (coinAmount ?? 0) : null,
    p_coin_ref: operationRef ?? null,
  })

  if (error) {
    console.error('[invoke-ai] rollback_deduction RPC failed:', error)
    throw error
  }
}

export async function resolveVaultApiKey(supabaseService: any, secretName: string): Promise<string> {
  let apiKey = ''
  try {
    const { data, error: vaultErr } = await supabaseService.rpc('get_decrypted_secret', {
      secret_name: secretName,
    })
    if (!vaultErr && data) {
      apiKey = String(data)
    }
  } catch {
    // Vault fallback to env var for local development
  }
  if (!apiKey && secretName) {
    const envKey = `AI_KEY_${secretName.toUpperCase()}`
    apiKey = Deno.env.get(envKey) ?? ''
  }
  return apiKey
}

export function mapAiErrorToDto(
  aiError: Error,
  creditStatus: 'RELEASED' | 'PENDING',
  operationRef: string
): { httpResponseStatus: number; errorCode: AIErrorCode; dto: AIErrorDTO } {
  const providerDetails = aiError instanceof AiProviderError ? aiError.details : (aiError as any)?.details
  const httpStatus = providerDetails?.httpStatus || 500
  const isTransient = providerDetails?.isTransient ?? true

  let errorCode: AIErrorCode = 'AI_SERVICE_ERROR'
  let userMessage = 'Layanan analisis AI sedang mengalami gangguan sementara. Silakan coba kembali.'
  let retryAfter: number | null = null

  if (httpStatus === 503) {
    errorCode = 'AI_TEMPORARILY_UNAVAILABLE'
    retryAfter = 20
    userMessage = creditStatus === 'RELEASED'
      ? 'Layanan AI sedang mengalami lonjakan antrean padat sesaat. Silakan coba lagi dalam 15–20 detik. Credit kamu sudah dikembalikan dan aman.'
      : 'Layanan AI sedang mengalami lonjakan antrean padat sesaat. Permintaan Credit kamu sedang diamankan dan tidak akan ditagihkan ganda.'
  } else if (httpStatus === 429) {
    errorCode = 'AI_RATE_LIMITED'
    retryAfter = 30
    userMessage = creditStatus === 'RELEASED'
      ? 'Layanan AI sedang menerima banyak permintaan secara bersamaan. Silakan tunggu sebentar dan coba lagi. Credit kamu tidak terpotong.'
      : 'Layanan AI sedang menerima banyak permintaan. Status Credit kamu sedang diamankan.'
  } else if (httpStatus === 400) {
    errorCode = 'AI_INVALID_REQUEST'
    userMessage = 'Permintaan analisis tidak dapat diproses karena format data tidak valid. Silakan gunakan foto yang jelas.'
  } else if (aiError.name === 'AbortError' || aiError.name === 'TimeoutError' || httpStatus === 504) {
    errorCode = 'AI_REQUEST_TIMEOUT'
    retryAfter = 20
    userMessage = creditStatus === 'RELEASED'
      ? 'Waktu permintaan AI habis karena koneksi lambat. Silakan coba klik Mulai Analisis lagi. Credit kamu tetap aman.'
      : 'Waktu permintaan AI habis. Status Credit kamu sedang diamankan.'
  }

  return {
    httpResponseStatus: httpStatus === 503 ? 503 : httpStatus === 429 ? 429 : httpStatus === 504 ? 504 : 502,
    errorCode,
    dto: {
      ok: false,
      success: false,
      error: {
        error_code: errorCode,
        is_transient: isTransient,
        retry_after_seconds: retryAfter,
        credit_status: creditStatus,
        message: userMessage,
        operation_id: operationRef,
      },
    },
  }
}
