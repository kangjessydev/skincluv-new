// invoke-ai/facePostProcess.ts
// Post-filtering for face_analysis: consent-gated allergy filter, barrier guardrail, & product fallback.

import { matchProductsFromIngredients } from './productMatcher.ts'
import type { ClinicalMemoryRow, FaceAnalysisParsed, RecommendedIngredientItem } from './types.ts'
import { tryParseAiJson } from './validation.ts'

const AGGRESSIVE_ACTIVES = [
  'retinol',
  'retinoid',
  'tretinoin',
  'glycolic acid',
  'lactic acid',
  'salicylic acid >2%',
]

export async function postProcessFaceAnalysis(params: {
  supabaseService: any
  rawContent: string
  memories: ClinicalMemoryRow[]
  hasMemoryConsent: boolean
}): Promise<string> {
  const { supabaseService, rawContent, memories, hasMemoryConsent } = params
  const parsed = tryParseAiJson<FaceAnalysisParsed>(rawContent)

  if (!parsed || parsed.is_valid_face === false || !Array.isArray(parsed.recommended_ingredients)) {
    return rawContent
  }

  let recIngredients = parsed.recommended_ingredients

  // 1. Filter recorded allergies/sensitivities only when user memory consent is enabled (Invariant 4)
  if (hasMemoryConsent && memories.length > 0) {
    const forbiddenEntities = memories
      .filter((m) => ['allergy', 'sensitivity', 'treatment_reaction'].includes(m.memory_type))
      .map((m) => String(m.entity || '').toLowerCase().trim())
      .filter(Boolean)

    if (forbiddenEntities.length > 0) {
      recIngredients = recIngredients.filter((ri) => {
        const name = String(typeof ri === 'string' ? ri : ri?.name || '').toLowerCase()
        return !forbiddenEntities.some((forbidden) => name.includes(forbidden))
      })
    }
  }

  // 2. Skin barrier compromised guardrail
  const analysisNotesLower = String(parsed.analysis_notes || '').toLowerCase()
  const isBarrierCompromised =
    analysisNotesLower.includes('barrier rusak') ||
    analysisNotesLower.includes('barrier terganggu') ||
    analysisNotesLower.includes('iritasi') ||
    analysisNotesLower.includes('kemerahan') ||
    analysisNotesLower.includes('mengelupas')

  if (isBarrierCompromised) {
    recIngredients = recIngredients.filter((ri) => {
      const name = String(typeof ri === 'string' ? ri : ri?.name || '').toLowerCase()
      return !AGGRESSIVE_ACTIVES.some((agg) => name.includes(agg))
    })

    const hasBarrierActive = recIngredients.some((ri) => {
      const name = String(typeof ri === 'string' ? ri : ri?.name || '').toLowerCase()
      return name.includes('ceramide') || name.includes('centella') || name.includes('hyaluronic')
    })

    if (!hasBarrierActive) {
      recIngredients.unshift({
        name: 'Ceramide NP',
        purpose: 'Membantu menjaga dan memperkuat lapisan pelindung alami kulit yang sedang sensitif.',
        priority: 'essential',
      })
    }
  }

  parsed.recommended_ingredients = recIngredients

  // 3. Match catalog products
  try {
    parsed.product_recommendations = await matchProductsFromIngredients(
      supabaseService,
      recIngredients,
      typeof parsed.skin_type === 'string' ? parsed.skin_type : undefined
    )
  } catch (matchErr) {
    console.error('[invoke-ai] Product matching failed:', matchErr)
    parsed.product_recommendations = []
  }

  // 4. Fallback ingredient cards when product catalog has 0 matches (Invariant 19 compliant wording)
  if (!Array.isArray(parsed.product_recommendations) || parsed.product_recommendations.length === 0) {
    if (recIngredients.length > 0) {
      const normalizedRecs: RecommendedIngredientItem[] = recIngredients.map((item) => ({
        name: typeof item === 'string' ? item : (item.name || item.ingredient || 'Bahan Aktif'),
        purpose: typeof item === 'object' ? (item.purpose || item.why_recommended || item.reason || '') : '',
        priority: typeof item === 'object' && item.priority ? item.priority : 'recommended',
      }))

      parsed.recommended_ingredients = normalizedRecs
      parsed.product_recommendations = normalizedRecs.slice(0, 4).map((item) => {
        const name = item.name || 'Bahan Aktif'
        const priority = item.priority || 'essential'
        const reason =
          item.purpose ||
          `Kandungan ${name} dikenal dalam perawatan kosmetika untuk membantu merawat profil kulitmu.`

        return {
          product_name: name,
          category: priority === 'essential' ? 'Bahan Utama (Essential)' : 'Bahan Pendukung (Recommended)',
          priority_label: priority === 'essential' ? 'Tingkat prioritas: utama' : 'Tingkat prioritas: pendukung',
          match_score: null,
          key_ingredients: [name],
          why_recommended: reason,
          priority,
          is_ingredient_recommendation: true,
        }
      })
    }
  }

  return JSON.stringify(parsed)
}
