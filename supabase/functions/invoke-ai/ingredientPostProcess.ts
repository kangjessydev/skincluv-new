// invoke-ai/ingredientPostProcess.ts
// Post-processing for ingredient_scan: verified DB override, fail-closed interactions, & WPS scoring.

import type {
  DangerComboItem,
  IngredientBreakdownItem,
  IngredientScanParsed,
  VerifiedInteractionRow,
} from './types.ts'
import { tryParseAiJson } from './validation.ts'

const BADGE_LABEL_MAP: Record<string, string> = {
  aman: 'Aman',
  hati: 'Perlu Perhatian',
  hindari: 'Hindari',
}

const ALWAYS_SAFE_NEUTRAL = new Set([
  'dimethicone',
  'cetyl alcohol',
  'peg-8',
  'aqua',
  'water',
  'glycerin',
  'squalane',
  'petrolatum',
  'mineral oil',
])

const FATAL_KEYWORDS = [
  'merkuri',
  'mercury',
  'calomel',
  'hidrokuinon',
  'hydroquinone',
  'tretinoin',
  'dexamethasone',
  'asam retinoat',
  'retinoic acid',
]

export async function postProcessIngredientScan(params: {
  supabaseService: any
  rawContent: string
  verifiedInteractions: VerifiedInteractionRow[]
  interactionsLoaded: boolean
}): Promise<{ finalContent: string; parsedScan: IngredientScanParsed | null }> {
  const { supabaseService, rawContent, verifiedInteractions, interactionsLoaded } = params
  const parsed = tryParseAiJson<IngredientScanParsed>(rawContent)

  if (
    !parsed ||
    parsed.is_valid_skincare === false ||
    !Array.isArray(parsed.ingredients_breakdown) ||
    parsed.ingredients_breakdown.length === 0
  ) {
    return { finalContent: rawContent, parsedScan: parsed }
  }

  const breakdown: IngredientBreakdownItem[] = parsed.ingredients_breakdown
  const { data: verifiedMatches } = await supabaseService
    .from('skincare_ingredients')
    .select('canonical_name, aliases, safety_rating, comedogenic_rating')
    .eq('is_verified', true)
    .order('occurrence_count', { ascending: false })
    .limit(1000)

  for (const item of breakdown) {
    const itemName = String(item.name || '').toLowerCase().trim()
    let matchedVerified = false

    if (verifiedMatches && verifiedMatches.length > 0) {
      const match = verifiedMatches.find((v: any) => {
        const dbNames = [v.canonical_name, ...(v.aliases ?? [])].map((n: string) => String(n).toLowerCase().trim())
        return dbNames.includes(itemName)
      })
      if (match) {
        item.badge = match.safety_rating
        item.badgeLabel = BADGE_LABEL_MAP[match.safety_rating] ?? item.badgeLabel
        item.comedogenic_score = match.comedogenic_rating
        item.verified_by_skincluv = true
        matchedVerified = true
      }
    }

    // [BE-E13] Apply neutral safety override ONLY when not verified in DB, using exact canonical match
    if (!matchedVerified && ALWAYS_SAFE_NEUTRAL.has(itemName)) {
      item.badge = 'aman'
      item.badgeLabel = 'Aman'
      if (typeof item.comedogenic_score !== 'number') {
        item.comedogenic_score = 0
      }
    }
  }

  // Filter danger_combos deterministically; relocate condition leaks to personal_contraindications
  if (parsed.layering_guide && Array.isArray(parsed.layering_guide.danger_combos)) {
    parsed.layering_guide.danger_combos = parsed.layering_guide.danger_combos.filter((combo: DangerComboItem) => {
      const pairText = String(combo.pair || '').toLowerCase()
      const isConditionLeak =
        pairText.includes('t-zone') ||
        pairText.includes('pori') ||
        pairText.includes('jerawat') ||
        pairText.includes('kulit')

      if (isConditionLeak) {
        if (!Array.isArray(parsed.personal_contraindications)) {
          parsed.personal_contraindications = []
        }
        const parts = combo.pair?.split('+') ?? []
        parsed.personal_contraindications.push({
          ingredient: parts[0]?.trim() || combo.pair || 'Bahan Formula',
          user_condition: parts[1]?.trim() || 'Kondisi Kulit Tertentu',
          warning: combo.warning || 'Perlu diperhatikan sesuai profil kulitmu.',
          clinical_advice: combo.clinical_action || 'Gunakan secukupnya atau batasi pemakaian di area sensitif.',
        })
        return false
      }

      // [BE-E10] Fail closed when deterministic interactions failed to load or are empty
      if (!interactionsLoaded || verifiedInteractions.length === 0) {
        return false
      }

      return verifiedInteractions.some((v) => {
        const va = String(v.ingredient_a || '').toLowerCase().trim()
        const vb = String(v.ingredient_b || '').toLowerCase().trim()
        return Boolean(va && vb && pairText.includes(va) && pairText.includes(vb))
      })
    })
  }

  // Weighted Penalty Score (WPS) Calculation (RFC 007) + deterministic post-process counts
  let sumWeights = 0
  let nFatal = 0
  let nHero = 0
  let safeCount = 0
  let cautionCount = 0
  let avoidCount = 0

  for (const item of breakdown) {
    const itemName = String(item.name || '').toLowerCase()
    const rawBadge = String(item.badge || '').toLowerCase().trim()
    const isFatal =
      rawBadge === 'fatal' ||
      item.is_drug_or_banned === true ||
      FATAL_KEYWORDS.some((k) => itemName.includes(k))

    if (isFatal) {
      nFatal++
      sumWeights += 2.0
      item.badge = 'hindari'
      item.badgeLabel = 'Bahaya/Ilegal'
      item.is_drug_or_banned = true
      avoidCount++
    } else if (rawBadge === 'hindari' || rawBadge === 'avoid' || rawBadge === 'danger') {
      item.badge = 'hindari'
      sumWeights += 0.4
      avoidCount++
    } else if (rawBadge === 'aman' || rawBadge === 'safe') {
      item.badge = 'aman'
      safeCount++
    } else {
      item.badge = 'hati'
      sumWeights += 0.15
      cautionCount++
    }

    if (item.is_hero_active || item.category === 'active' || item.category === 'Active') {
      nHero++
    }
  }

  const baseScore = 100 * Math.exp(-sumWeights)
  const bonus = nFatal > 0 ? 0 : Math.min(8, nHero * 1.5)
  parsed.safety_score = Math.round(Math.max(0, Math.min(100, baseScore + bonus)))
  parsed.total_ingredients = breakdown.length
  parsed.safe_count = safeCount
  parsed.caution_count = cautionCount
  parsed.avoid_count = avoidCount

  return { finalContent: JSON.stringify(parsed), parsedScan: parsed }
}
