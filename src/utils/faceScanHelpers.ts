// src/utils/faceScanHelpers.ts
// Types, constants, non-therapeutic bands & fail-closed result normalizer (Invariants 6, 13, 19).

import type { SkinProfile } from '@/types/database'
import type { BadgeVariant } from '@/components/ui/Badge'
import type { ScoreRingVariant } from '@/components/ui/ScoreRing'

export type Stage = 'upload' | 'scanning' | 'result'

export interface AreaEvaluation {
  id: string
  area_name: string
  score: number
  status: 'Optimal' | 'Perlu Perhatian' | 'Waspada'
  finding: string
  analogy: string
  action_plan: string
}

export interface RecommendedIngredient {
  name: string
  purpose: string
  priority?: 'essential' | 'recommended' | 'optional'
}

export interface ProductRecommendation {
  product_name: string
  brand?: string
  category: string
  match_score?: number | null
  priority_label?: string
  key_ingredients?: string[]
  why_recommended: string
  price_estimate?: string
  priority?: 'essential' | 'recommended' | 'optional'
  is_ingredient_recommendation?: boolean
}

export interface AnalysisResult {
  skin_type: 'normal' | 'oily' | 'dry' | 'combination' | 'sensitive'
  skin_concerns: string[]
  analysis_notes: string
  confidence?: number
  overall_score?: number
  skin_status_title?: string
  area_evaluations?: AreaEvaluation[]
  recommended_ingredients?: RecommendedIngredient[]
  product_recommendations?: ProductRecommendation[]
  tips_avoid?: string[]
  tips_reduce?: string[]
  tips_do?: string[]
  cached?: boolean
  cached_at?: string
  scan_id?: string
  image_content_hash?: string
  analysis_version?: string
}

export interface FaceValidationResponse {
  is_valid_face?: boolean
  reason?: string
  confidence?: number
}

export interface SkinPassportInfo {
  userSkinType: string
  userSkinTypeLabel: string
  userSensitivities: string
  userConcernsText: string
  userTargetFormula: string
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const MAX_FACE_IMAGE_BYTES = 5 * 1024 * 1024

export const CONCERN_LABELS: Record<string, string> = {
  acne: 'Jerawat',
  hyperpigmentation: 'Hiperpigmentasi',
  wrinkles: 'Kerutan',
  dryness: 'Kering',
  oiliness: 'Berminyak',
  sensitivity: 'Sensitif',
  redness: 'Kemerahan',
  dark_circles: 'Mata Panda',
  pores: 'Pori Besar',
}

export const FACE_SCAN_STAGES_TEXT = [
  'Tahap 1/3: Memverifikasi kelayakan foto & orientasi wajah…',
  'Tahap 2/3: Memetakan 3 zona wajah (Dahi, T-Zone & Pipi, Dagu)…',
  'Tahap 3/3: Mengobservasi kelembapan, sebum, pori-pori & ketahanan barrier…',
  'Tahap 3/3: Menyelaraskan profil kulit & menyusun rekomendasi bahan aktif…',
] as const

export const FACIAL_EDUCATION_TIPS = [
  'Zona T (Dahi & Hidung) memiliki konsentrasi kelenjar minyak alami tertinggi, sehingga lebih cepat tampak berkilap.',
  'Pori-pori tidak membuka atau menutup seperti pintu; penumpukan sebum dan sel kulit mati membuatnya terlihat lebih jelas.',
  'Kombinasi BHA ringan dan Niacinamide saling melengkapi: BHA membantu membersihkan pori, sementara Niacinamide menjaga ketahanan barrier.',
  'Area sekitar mulut dan dagu sangat responsif terhadap kelembapan harian dan kenyamanan produk pembersih.',
  'Skin barrier yang terjaga membantu mempertahankan hidrasi alami kulit dan melindunginya dari paparan polusi.',
] as const

export function getSkinScoreBand(score: number | undefined): {
  band: 'optimal' | 'mild_attention' | 'needs_attention' | 'consult_specialist'
  label: string
  descriptor: string
  ringVariant: ScoreRingVariant
  badgeVariant: BadgeVariant
} {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return {
      band: 'mild_attention',
      label: 'Observasi Selesai',
      descriptor: 'Ringkasan observasi visual telah disusun berdasarkan profil kulitmu.',
      ringVariant: 'neutral',
      badgeVariant: 'slate',
    }
  }
  if (score >= 85) {
    return {
      band: 'optimal',
      label: 'Optimal',
      descriptor:
        'Kondisi skin barrier terpantau prima. Pertahankan rutinitas pembersihan lembut dan hidrasi harianmu.',
      ringVariant: 'optimal',
      badgeVariant: 'optimal',
    }
  }
  if (score >= 70) {
    return {
      band: 'mild_attention',
      label: 'Perhatian Ringan',
      descriptor:
        'Kondisi kulit cukup baik, dengan catatan kecil pada produksi sebum atau tekstur pori yang bisa dioptimalkan.',
      ringVariant: 'good',
      badgeVariant: 'optimal',
    }
  }
  if (score >= 55) {
    return {
      band: 'needs_attention',
      label: 'Perlu Perhatian',
      descriptor:
        'Beberapa area memerlukan perawatan rutin yang lebih konsisten serta penguatan lapisan pelindung kulit.',
      ringVariant: 'attention',
      badgeVariant: 'attention',
    }
  }
  return {
    band: 'consult_specialist',
    label: 'Konsultasi Dokter Disarankan',
    descriptor:
      'Hasil observasi menunjukkan kondisi yang sebaiknya ditinjau langsung oleh dokter spesialis kulit. AI Skincluv adalah panduan perawatan mandiri, bukan pengganti konsultasi dokter.',
    ringVariant: 'alert',
    badgeVariant: 'alert',
  }
}

export function normalizeFaceAnalysisResult(
  res: AnalysisResult & { is_valid_face?: boolean }
): AnalysisResult {
  const normalized: AnalysisResult = { ...res }

  let overallScore: number | undefined =
    typeof res.overall_score === 'number' && Number.isFinite(res.overall_score)
      ? Math.min(100, Math.max(0, Math.round(res.overall_score)))
      : undefined

  const areaEvals = Array.isArray(res.area_evaluations) ? res.area_evaluations : []
  if (overallScore === undefined && areaEvals.length > 0) {
    const validScores = areaEvals
      .map((a) => a.score)
      .filter((val): val is number => typeof val === 'number' && Number.isFinite(val))
    if (validScores.length > 0) {
      const avg = validScores.reduce((sum, val) => sum + val, 0) / validScores.length
      overallScore = Math.min(100, Math.max(0, Math.round(avg)))
    }
  }

  normalized.overall_score = overallScore
  normalized.area_evaluations = areaEvals

  if (!normalized.skin_status_title) {
    const bandInfo = getSkinScoreBand(overallScore)
    normalized.skin_status_title = `Kondisi Kulit: ${bandInfo.label}`
  }

  // Respect explicit empty array from backend allergy/barrier guardrail — never invent Salicylic Acid 2%
  if (Array.isArray(res.recommended_ingredients)) {
    normalized.recommended_ingredients = (res.recommended_ingredients as unknown[]).map((item: unknown) => {
      if (typeof item === 'string') {
        return {
          name: item,
          purpose: 'Membantu merawat dan menjaga stabilitas skin barrier.',
          priority: 'recommended' as const,
        }
      }
      const obj =
        typeof item === 'object' && item !== null && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : null
      const name =
        typeof obj?.name === 'string' && obj.name.trim()
          ? obj.name
          : typeof obj?.ingredient === 'string' && obj.ingredient.trim()
            ? obj.ingredient
            : 'Bahan Aktif'
      const rawPurpose = obj?.purpose ?? obj?.why_recommended ?? obj?.reason
      const rawPrio = obj?.priority
      const priority: RecommendedIngredient['priority'] =
        rawPrio === 'essential' || rawPrio === 'optional' ? rawPrio : 'recommended'
      return {
        name,
        purpose:
          typeof rawPurpose === 'string' && rawPurpose.trim()
            ? rawPurpose
            : 'Membantu merawat dan menjaga stabilitas skin barrier.',
        priority,
      }
    })
  } else if (Array.isArray(res.product_recommendations) && res.product_recommendations.length > 0) {
    normalized.recommended_ingredients = res.product_recommendations.map((p) => ({
      name: p.product_name.replace(/^Kandungan yang cocok:\s*/i, ''),
      purpose: p.why_recommended,
      priority: p.priority || 'recommended',
    }))
  } else {
    normalized.recommended_ingredients = []
  }

  normalized.tips_avoid = Array.isArray(res.tips_avoid) ? res.tips_avoid : []
  normalized.tips_reduce = Array.isArray(res.tips_reduce) ? res.tips_reduce : []
  normalized.tips_do = Array.isArray(res.tips_do) ? res.tips_do : []

  return normalized
}

export function deriveSkinPassport(activeSkinProfile: SkinProfile | null): SkinPassportInfo {
  const rawSkinType = (activeSkinProfile?.skin_type || 'combination').toLowerCase()
  const typeLabelMap: Record<string, string> = {
    normal: 'Normal',
    dry: 'Kering (Dry)',
    oily: 'Berminyak (Oily)',
    combination: 'Kombinasi (Combination)',
    sensitive: 'Sensitif (Sensitive)',
  }

  const rawConcerns = activeSkinProfile?.skin_concerns || []
  const sensitivityRegex = /fragrance|parfum|alcohol|alkohol|essential|sulfat|sls|paraben/i
  const sensitivities = rawConcerns.filter((c) => sensitivityRegex.test(c))
  const regularConcerns = rawConcerns
    .filter((c) => !sensitivityRegex.test(c))
    .map((c) => CONCERN_LABELS[c] || c)
    .slice(0, 3)

  let userTargetFormula = 'Non-Komedogenik & Barrier Balance'
  if (rawSkinType.includes('oily') || rawSkinType.includes('berminyak')) {
    userTargetFormula = 'Non-Komedogenik & Sebum Control'
  } else if (rawSkinType.includes('dry') || rawSkinType.includes('kering')) {
    userTargetFormula = 'Deep Hydration & Barrier Support'
  } else if (rawSkinType.includes('sensitive') || rawSkinType.includes('sensitif')) {
    userTargetFormula = 'Lembut & Menenangkan Barrier'
  }

  return {
    userSkinType: activeSkinProfile?.skin_type ? activeSkinProfile.skin_type.toUpperCase() : 'KOMBINASI',
    userSkinTypeLabel: typeLabelMap[rawSkinType] || 'Kombinasi',
    userSensitivities: sensitivities.length ? sensitivities.join(', ') : 'Bebas Alkohol & Parfum',
    userConcernsText: (regularConcerns.length
      ? regularConcerns
      : ['Pori besar', 'Minyak T-Zone', 'Skin Barrier']
    ).join(', '),
    userTargetFormula,
  }
}
