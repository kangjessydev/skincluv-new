// invoke-ai/faceCache.ts
// RFC 011: Exact SHA-256 face scan cache hit (48-hour TTL, zero credit charge).

import type { FeatureRecord, ModelConfigRecord, PromptRecord } from './types.ts'
import { computeSha256, jsonResponse } from './validation.ts'

export const ANALYSIS_VERSION = 'face-v4'
const TTL_HOURS = 48

export async function resolveExactFaceCacheHit(params: {
  req: Request
  supabaseService: any
  userId: string
  feature: FeatureRecord
  prompt: PromptRecord
  model: ModelConfigRecord
  imageBase64?: string
  forceReanalysis: boolean
  operationRef: string
}): Promise<{ imageContentHash: string | null; cachedResponse?: Response }> {
  const { req, supabaseService, userId, feature, prompt, model, imageBase64, forceReanalysis, operationRef } = params

  if (!imageBase64) {
    return { imageContentHash: null }
  }

  const imageContentHash = await computeSha256(imageBase64)
  if (forceReanalysis) {
    return { imageContentHash }
  }

  const cutoffTime = new Date(Date.now() - TTL_HOURS * 60 * 60 * 1000).toISOString()
  const { data: cachedScan, error: cacheErr } = await supabaseService
    .from('face_scans')
    .select(
      'id, overall_score, skin_status_title, skin_type, skin_concerns, analysis_notes, area_evaluations, product_recommendations, raw_ai_response, created_at'
    )
    .eq('user_id', userId)
    .eq('image_content_hash', imageContentHash)
    .eq('analysis_version', ANALYSIS_VERSION)
    .gte('created_at', cutoffTime)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (cacheErr || !cachedScan) {
    return { imageContentHash }
  }

  const { error: logErr } = await supabaseService.from('ai_request_logs').insert({
    user_id: userId,
    feature_id: feature.id,
    prompt_version_id: prompt.id,
    model_config_id: model.id,
    provider_id: model.provider,
    input_summary: 'Exact image cache hit (RFC 011)',
    output_summary: 'Loaded from exact hash match',
    raw_output: { cache_hit: true, operation_reference: operationRef, scan_id: cachedScan.id },
    tokens_used: 0,
    input_tokens: 0,
    output_tokens: 0,
    latency_ms: 0,
    cost_usd: 0,
    status: 'success',
  })
  if (logErr) {
    console.warn('[invoke-ai] Cache hit log warning:', logErr)
  }

  const rawResp = cachedScan.raw_ai_response
  const hasRichRawResponse = Boolean(
    rawResp &&
      typeof rawResp === 'object' &&
      !Array.isArray(rawResp) &&
      ('overall_score' in (rawResp as Record<string, unknown>) ||
        'skin_type' in (rawResp as Record<string, unknown>))
  )

  const cachedContent = hasRichRawResponse
    ? JSON.stringify({ ...(rawResp as Record<string, unknown>), is_valid_face: true })
    : JSON.stringify({
        is_valid_face: true,
        overall_score: cachedScan.overall_score,
        skin_status_title: cachedScan.skin_status_title,
        skin_type: cachedScan.skin_type,
        skin_concerns: cachedScan.skin_concerns,
        analysis_notes: cachedScan.analysis_notes,
        area_evaluations: cachedScan.area_evaluations,
        product_recommendations: cachedScan.product_recommendations,
      })

  return {
    imageContentHash,
    cachedResponse: jsonResponse(
      req,
      {
        success: true,
        cached: true,
        cached_at: cachedScan.created_at,
        scan_id: cachedScan.id,
        image_content_hash: imageContentHash,
        analysis_version: ANALYSIS_VERSION,
        deduct_mode: 'cache',
        credits_deducted: 0,
        content: cachedContent,
        raw_ai_response: cachedScan.raw_ai_response,
        overall_score: cachedScan.overall_score,
        skin_status_title: cachedScan.skin_status_title,
        skin_type: cachedScan.skin_type,
        skin_concerns: cachedScan.skin_concerns,
        analysis_notes: cachedScan.analysis_notes,
        area_evaluations: cachedScan.area_evaluations,
        product_recommendations: cachedScan.product_recommendations,
      },
      200
    ),
  }
}
