// src/utils/ingredientScanHelpers.ts
// Types, constants, non-therapeutic bands & breakdown normalizer (Invariants 6, 13, 19).

import type { SkinProfile } from '@/types/database'
import type { ScoreRingVariant } from '@/components/ui/ScoreRing'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'

export type ScanStage = 'upload' | 'scanning' | 'result'
export type BadgeFilter = 'all' | 'aman' | 'hati' | 'hindari'
export type NormalizedBadge = 'aman' | 'hati' | 'hindari'

export interface PersonalContraindication {
  ingredient: string
  user_condition: string
  warning: string
  clinical_advice?: string
}

export interface LayeringCombo {
  pair: string | string[]
  benefit?: string
  warning?: string
  reason?: string
  severity?: 'fatal' | 'caution' | string
  clinical_action?: string
}

export interface IngredientItem {
  name: string
  badge?: NormalizedBadge | string
  badgeLabel?: string
  function?: string
  comedogenic_score?: number
  notes?: string
  skinType?: string
  interaction?: string
  is_drug_or_banned?: boolean
  is_hero_active?: boolean
  verified_by_skincluv?: boolean
  category?: 'active' | 'emollient' | 'base' | string
  personal?: { ok: boolean; text: string }
}

export interface IngredientAnalysisResult {
  is_valid_skincare?: boolean
  is_readable?: boolean
  rejection_reason?: string
  rejection_suggestion?: string
  partial_read_warning?: string
  product_name?: string
  brand?: string | null
  extracted_raw_text?: string
  clinical_summary?: string
  safety_score?: number | null
  comedogenic_rating?: string
  total_ingredients?: number
  safe_count?: number
  caution_count?: number
  avoid_count?: number
  overall_recommendation?: string
  bpom_alert?: string | null
  suitable_for_skin_types?: string[]
  layering_guide?: {
    best_combos?: LayeringCombo[]
    danger_combos?: LayeringCombo[]
  }
  personal_contraindications?: PersonalContraindication[]
  hero_actives?: IngredientItem[]
  key_ingredients?: IngredientItem[]
  ingredients_breakdown?: IngredientItem[]
}

export const HERO_ACTIVES_KEYWORDS = [
  'niacinamide', 'retinol', 'retinal', 'salicylic acid', 'glycolic acid', 'lactic acid',
  'ascorbic acid', 'vitamin c', 'ceramide', 'centella', 'madecassoside', 'asiaticoside',
  'hyaluronic acid', 'sodium hyaluronate', 'panthenol', 'azelaic acid', 'zinc pca',
  'snail secretion', 'bakuchiol', 'copper peptide', 'alpha arbutin', 'tranexamic acid',
  'peptide', 'adenosine', 'resveratrol', 'green tea', 'tea tree',
] as const

export const INGREDIENT_EDUCATION_TIPS = [
  'Urutan komposisi bahan pada kemasan kosmetik dicantumkan dari konsentrasi tertinggi hingga terendah.',
  'Bahan aktif seperti UV filter, retinoid, atau vitamin C bekerja optimal pada rentang konsentrasi yang sesuai.',
  'Formula dengan banyak bahan dievaluasi per molekul untuk mendeteksi potensi alergen dan pemicu iritasi.',
  'Indeks komedogenik (0–5) memperkirakan kecenderungan suatu bahan menyumbat pori-pori berdasarkan tipe kulitmu.',
] as const

export function getIngredientScanStagesText(skinLabel: string): string[] {
  return [
    'Menganalisis citra kemasan via Gemini Vision…',
    'Membaca teks mikro & mengurai urutan formula bahan…',
    `Mengevaluasi indeks komedogenik & kecocokan kulit (${skinLabel})…`,
    'Memvalidasi matriks komposisi & panduan layering…',
  ]
}

export function normalizeBadgeType(badge?: string, isDrugOrBanned?: boolean): NormalizedBadge {
  if (isDrugOrBanned === true) return 'hindari'
  const raw = String(badge || '').toLowerCase().trim()
  if (raw === 'hindari' || raw === 'avoid' || raw === 'danger' || raw === 'fatal') return 'hindari'
  if (raw === 'aman' || raw === 'safe') return 'aman'
  return 'hati'
}

export function getDefaultBadgeLabel(badge: NormalizedBadge, isDrugOrBanned?: boolean): string {
  if (isDrugOrBanned) return 'Bahaya/Ilegal'
  if (badge === 'aman') return 'Risiko Rendah'
  if (badge === 'hindari') return 'Hindari'
  return 'Perlu Perhatian'
}

/**
 * Normalizes backend breakdown strictly without client neutral overrides (Invariants 6, 13).
 * Relies on backend ingredientPostProcess (`verified_by_skincluv`, `is_drug_or_banned`, `badge`).
 */
export function normalizeIngredientBreakdown(rawItems: IngredientItem[]): IngredientItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return []
  return rawItems.map((item) => {
    const name = String(item.name || 'Bahan Tidak Dikenal')
    const lowerName = name.toLowerCase().trim()
    const badge = normalizeBadgeType(item.badge, item.is_drug_or_banned)

    let badgeLabel = item.badgeLabel
    if (item.is_drug_or_banned) {
      badgeLabel = badgeLabel || 'Bahaya/Ilegal'
    } else if (!badgeLabel || badgeLabel.toLowerCase().trim() === 'aman') {
      badgeLabel = getDefaultBadgeLabel(badge, item.is_drug_or_banned)
    }

    const isHero = Boolean(
      item.is_hero_active ||
        item.category?.toLowerCase() === 'active' ||
        HERO_ACTIVES_KEYWORDS.some((k) => lowerName.includes(k))
    )

    return {
      name,
      badge,
      badgeLabel,
      function: item.function || item.notes || '',
      comedogenic_score: item.comedogenic_score,
      skinType: item.skinType || '',
      interaction: item.interaction || '',
      personal: item.personal?.text ? item.personal : undefined,
      is_drug_or_banned: item.is_drug_or_banned,
      verified_by_skincluv: item.verified_by_skincluv,
      is_hero_active: isHero,
      category: item.category,
    }
  })
}

export function deriveIngredientCounts(breakdown: IngredientItem[]): {
  total: number
  safe: number
  caution: number
  avoid: number
  hasBannedOrFatal: boolean
} {
  let safe = 0
  let caution = 0
  let avoid = 0
  let hasBannedOrFatal = false

  for (const item of breakdown) {
    const badge = normalizeBadgeType(item.badge, item.is_drug_or_banned)
    if (item.is_drug_or_banned) hasBannedOrFatal = true
    if (badge === 'aman') safe++
    else if (badge === 'hindari') avoid++
    else caution++
  }

  return { total: breakdown.length, safe, caution, avoid, hasBannedOrFatal }
}

export function extractHeroActives(
  breakdown: IngredientItem[],
  fallbackHero?: IngredientItem[]
): IngredientItem[] {
  const matched = breakdown.filter((i) => i.is_hero_active)
  if (matched.length > 0) return matched.slice(0, 6)
  if (Array.isArray(fallbackHero) && fallbackHero.length > 0) {
    return normalizeIngredientBreakdown(fallbackHero).slice(0, 6)
  }
  return breakdown.filter((i) => i.function && i.badge === 'aman').slice(0, 4)
}

export function getFormulaSafetyAssessment(
  score: number | null | undefined,
  avoidCount: number,
  hasBannedOrFatal: boolean,
  explicitIsSafe?: boolean | null
): {
  numericScore: number | null
  isSafe: boolean
  isVerySafe: boolean
  circleClass: 'is-safe' | 'is-caution' | 'is-danger'
  ringVariant: ScoreRingVariant
  shortLabel: string
  headline: string
} {
  const numericScore =
    typeof score === 'number' && Number.isFinite(score)
      ? Math.min(100, Math.max(0, Math.round(score)))
      : null

  if (numericScore === null) {
    return {
      numericScore: null,
      isSafe: false,
      isVerySafe: false,
      circleClass: 'is-caution',
      ringVariant: 'neutral',
      shortLabel: 'Profil Formula',
      headline: 'Profil Formula: Skor Belum Tersedia',
    }
  }

  const baseSafe = numericScore >= 65 && avoidCount === 0 && !hasBannedOrFatal
  const isSafe = explicitIsSafe === false ? false : baseSafe
  const isVerySafe = isSafe && numericScore >= 85

  return {
    numericScore,
    isSafe,
    isVerySafe,
    circleClass: isVerySafe ? 'is-safe' : isSafe ? 'is-caution' : 'is-danger',
    ringVariant: isVerySafe ? 'optimal' : isSafe ? 'good' : 'alert',
    shortLabel: isVerySafe ? 'Sangat Sesuai' : isSafe ? 'Sesuai' : 'Perhatian',
    headline: isVerySafe
      ? 'Profil Formula: Sangat Sesuai'
      : isSafe
      ? 'Profil Formula: Sesuai dengan Catatan'
      : 'Profil Formula: Perlu Perhatian Khusus',
  }
}

export function sanitizeIngredientCustomText(raw: string): string {
  return raw.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().slice(0, 3000)
}

export function getIngredientPayloadError(
  result: IngredientAnalysisResult,
  hasCustomText: boolean
): string | null {
  const rawList = result.ingredients_breakdown || result.key_ingredients || []
  const hasExtractedText = Boolean(result.extracted_raw_text?.trim())
  if (
    (result.safety_score === 0 || result.safety_score === null) &&
    !hasExtractedText &&
    !hasCustomText
  ) {
    return 'AI tidak dapat mengidentifikasi teks komposisi skincare pada foto ini. Pastikan foto memuat label "Ingredients" yang jelas.'
  }
  if (rawList.length === 0 && !hasExtractedText && !hasCustomText) {
    return 'Tidak ditemukan teks komposisi bahan pada foto kemasan ini. Pastikan foto memuat tabel ingredients yang jelas.'
  }
  return null
}

export function formatLayeringPair(pair: unknown): string {
  if (Array.isArray(pair)) {
    const joined = pair.map((p) => String(p || '').trim()).filter(Boolean).join(' + ')
    return joined || 'Inkompatibilitas Bahan'
  }
  if (typeof pair === 'string' && pair.trim()) return pair.trim()
  return 'Inkompatibilitas Bahan'
}

export function buildIngredientPrompt(params: {
  sanitizedCustomText?: string
  activeSkinProfile: SkinProfile | null
  passport: SkinPassportInfo
}): string {
  const { sanitizedCustomText, activeSkinProfile, passport } = params
  const hasSavedProfile = Boolean(activeSkinProfile?.skin_type)
  const promptSkinType = hasSavedProfile ? passport.userSkinType : 'BELUM DIATUR (UMUM)'
  const promptConcerns = hasSavedProfile ? passport.userConcernsText : 'Belum diatur'

  if (sanitizedCustomText) {
    return `Teks komposisi produk skincare telah dilampirkan via input_context. Lakukan analisis komposisi kosmetik mendalam untuk profil kulit Pengguna: Tipe ${promptSkinType}, Fokus Perhatian: ${promptConcerns}.`
  }

  return `Foto kemasan produk skincare telah dilampirkan bersama permintaan ini.

PETUNJUK OCR & ANALISIS WAJIB:
1. BACA dan EKSTRAK teks komposisi (Ingredients / Komposisi) yang TERCETAK NYATA pada foto ini secara presisi huruf demi huruf.
2. DILARANG KERAS MENEBAK, MENAMBAH, ATAU MENGGANTI bahan dengan produk pasaran lain! Ekstrak HANYA bahan yang benar-benar tercetak di kemasan foto ini dan keluarkan tepat bahan tersebut di extracted_raw_text serta ingredients_breakdown.
3. Nama produk: Ambil nama yang tercetak pada foto produk atau jika tidak terbaca tulis "Formula Skincare Terdeteksi".
4. Evaluasi kecocokan setiap bahan untuk profil kulit Pengguna: Tipe ${promptSkinType}, Fokus Perhatian: ${promptConcerns}.
5. Jika foto BUKAN produk kosmetik/skincare atau teks tidak terbaca sama sekali, kembalikan is_valid_skincare: false atau is_readable: false sesuai aturan sistem.`
}
