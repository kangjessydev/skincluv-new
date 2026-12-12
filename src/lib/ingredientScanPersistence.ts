// src/lib/ingredientScanPersistence.ts
// Edge invocation wrapper & DB persistence for ingredient_scans (normalized safety & hero actives).

import { supabase } from '@/lib/supabase'
import { AI_ERROR_USER_CANCELLED } from '@/hooks/invokeAiHelpers'
import type { InvokeAIRequest } from '@/hooks/useInvokeAI'
import type { Json, SkinProfile } from '@/types/database'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'
import {
  buildIngredientPrompt,
  deriveIngredientCounts,
  extractHeroActives,
  getIngredientPayloadError,
  normalizeIngredientBreakdown,
  type IngredientAnalysisResult,
  type IngredientItem,
} from '@/utils/ingredientScanHelpers'

export type IngredientScanExecutionOutcome =
  | {
      ok: true
      result: IngredientAnalysisResult
      normalizedList: IngredientItem[]
      heroActives: IngredientItem[]
    }
  | {
      ok: false
      error: string | null
      refreshBalance?: boolean
    }

export async function executeIngredientScanRequest(params: {
  invoke: <T = IngredientAnalysisResult>(req: InvokeAIRequest) => Promise<T | null>
  getLastError: () => string | null
  sanitizedCustomText?: string
  imageBase64: string | null
  activeSkinProfile: SkinProfile | null
  passport: SkinPassportInfo
  useCoins: boolean
  ingredientCost: number
}): Promise<IngredientScanExecutionOutcome> {
  const {
    invoke,
    getLastError,
    sanitizedCustomText,
    imageBase64,
    activeSkinProfile,
    passport,
    useCoins,
    ingredientCost,
  } = params

  const input_context: Record<string, string> = {}
  if (sanitizedCustomText) input_context.ingredient_text = sanitizedCustomText
  else if (imageBase64) input_context.image_base64 = imageBase64

  const promptText = buildIngredientPrompt({ sanitizedCustomText, activeSkinProfile, passport })
  const result = await invoke<IngredientAnalysisResult>({
    feature_slug: 'ingredient_scan',
    messages: [{ role: 'user', content: promptText }],
    input_context,
    use_coins: useCoins,
  })

  if (!result || typeof result !== 'object') {
    const actualErr = getLastError()
    if (actualErr === AI_ERROR_USER_CANCELLED) return { ok: false, error: null }
    return {
      ok: false,
      error:
        actualErr === 'INSUFFICIENT_CREDITS'
          ? `Credits kamu tidak mencukupi untuk Analisis Komposisi (butuh ${ingredientCost} Credits). Selesaikan misi harian atau tingkatkan ke paket Glow / PRO.`
          : actualErr || 'Gagal menganalisis komposisi produk. Saldo Credit kamu aman. Silakan coba lagi.',
    }
  }

  if (result.is_valid_skincare === false || result.is_readable === false) {
    const reason =
      result.rejection_reason ||
      'Foto tidak dapat dianalisis sebagai produk skincare yang sah. Pastikan foto memuat kemasan atau teks komposisi yang jelas.'
    const suggestion = result.rejection_suggestion ? ` (${result.rejection_suggestion})` : ''
    return { ok: false, error: `${reason}${suggestion}`, refreshBalance: true }
  }

  const payloadError = getIngredientPayloadError(result, Boolean(sanitizedCustomText))
  if (payloadError) return { ok: false, error: payloadError }

  const rawList = result.ingredients_breakdown || result.key_ingredients || []
  const normalizedList = normalizeIngredientBreakdown(rawList)
  const heroActives = extractHeroActives(normalizedList, result.hero_actives)

  return { ok: true, result, normalizedList, heroActives }
}

export async function persistIngredientScan(params: {
  userId: string
  result: IngredientAnalysisResult
  normalizedBreakdown: IngredientItem[]
  heroActives: IngredientItem[]
  skinConcerns: string[]
}): Promise<{ scanId: string | null; warning: string | null }> {
  const { userId, result, normalizedBreakdown, heroActives, skinConcerns } = params
  if (!userId) return { scanId: null, warning: null }

  const keyIngredients = (
    heroActives.length > 0
      ? heroActives.map((item) => item.name)
      : (result.hero_actives || result.key_ingredients || []).map((k) =>
          typeof k === 'string' ? k : k?.name || ''
        )
  ).filter(Boolean)

  const counts = deriveIngredientCounts(normalizedBreakdown)
  const numericScore =
    typeof result.safety_score === 'number' && Number.isFinite(result.safety_score)
      ? Math.min(100, Math.max(0, Math.round(result.safety_score)))
      : null

  const isSafe =
    numericScore !== null &&
    numericScore >= 65 &&
    counts.avoid === 0 &&
    !counts.hasBannedOrFatal

  const { data: insertedScan, error } = await supabase
    .from('ingredient_scans')
    .insert({
      user_id: userId,
      product_name: result.product_name || 'Formula Skincare Terdeteksi',
      brand: result.brand || null,
      safety_score: numericScore,
      is_safe: isSafe,
      matched_concerns: skinConcerns,
      key_ingredients: keyIngredients,
      ingredients_breakdown: normalizedBreakdown as unknown as Json,
      raw_ai_response: result as unknown as Json,
    })
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('[ingredientScanPersistence] Insert ingredient_scans error:', error)
    return {
      scanId: null,
      warning: 'Hasil analisis ditampilkan, namun gagal menyimpan ke riwayat akun.',
    }
  }

  return { scanId: insertedScan?.id ?? null, warning: null }
}
