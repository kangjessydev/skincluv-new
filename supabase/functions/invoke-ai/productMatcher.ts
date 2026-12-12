// invoke-ai/productMatcher.ts
// Product matching engine for face_analysis with empty-string bug fix ([BE-E10]).

import type { ProductRecommendationItem, RecommendedIngredientItem } from './types.ts'

interface ProductRow {
  id: string
  name: string
  brand: string | null
  category: string
  key_ingredients: string[]
  skin_type_fit: string[]
  price_estimate: string | null
  listing_type: 'organic' | 'affiliate' | 'endorse'
  sponsor_weight: number
}

const PRIORITY_WEIGHT: Record<string, number> = {
  essential: 3,
  recommended: 2,
  optional: 1,
}

const MIN_MATCH_SCORE_FOR_BOOST = 60
const MAX_PRODUCTS_RETURNED = 3

function normalizeIngredientName(name: string | undefined | null): string {
  if (!name || typeof name !== 'string') return ''
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export async function matchProductsFromIngredients(
  supabaseService: any,
  recommendedIngredients: Array<string | RecommendedIngredientItem>,
  skinType: string | undefined
): Promise<ProductRecommendationItem[]> {
  if (!Array.isArray(recommendedIngredients) || recommendedIngredients.length === 0) {
    return []
  }

  const normalizedTargets = recommendedIngredients
    .map((ri) => ({
      normalized: normalizeIngredientName(typeof ri === 'string' ? ri : ri?.name),
      weight: PRIORITY_WEIGHT[typeof ri === 'object' && ri?.priority ? ri.priority : 'recommended'] ?? 2,
    }))
    .filter((t) => t.normalized.length > 0)

  if (normalizedTargets.length === 0) {
    return []
  }

  const { data: products, error } = await supabaseService
    .from('products')
    .select('id, name, brand, category, key_ingredients, skin_type_fit, price_estimate, listing_type, sponsor_weight')
    .eq('is_active', true)
    .order('sponsor_weight', { ascending: false })
    .limit(250)

  if (error || !products || products.length === 0) {
    return []
  }

  const maxPossible = normalizedTargets.reduce((sum, t) => sum + t.weight, 0)

  const scored = (products as ProductRow[]).map((p) => {
    const productIngredientsNormalized = (p.key_ingredients ?? [])
      .map(normalizeIngredientName)
      .filter((pi) => pi.length > 0)

    let rawScore = 0
    for (const target of normalizedTargets) {
      const isMatch = productIngredientsNormalized.some(
        (pi) => pi.includes(target.normalized) || target.normalized.includes(pi)
      )
      if (isMatch) rawScore += target.weight
    }

    let matchScore = maxPossible > 0 ? Math.round((rawScore / maxPossible) * 100) : 0

    if (skinType && Array.isArray(p.skin_type_fit) && p.skin_type_fit.includes(skinType)) {
      matchScore = Math.min(100, matchScore + 10)
    }

    let displayScore = matchScore
    if (matchScore >= MIN_MATCH_SCORE_FOR_BOOST && p.listing_type !== 'organic') {
      displayScore = Math.min(100, matchScore + (p.sponsor_weight ?? 0))
    }

    return { product: p, matchScore, displayScore }
  })

  return scored
    .filter((s) => s.matchScore > 0)
    .sort((a, b) => b.displayScore - a.displayScore)
    .slice(0, MAX_PRODUCTS_RETURNED)
    .map((s) => ({
      product_name: s.product.name,
      brand: s.product.brand ?? undefined,
      category: s.product.category,
      match_score: s.matchScore,
      key_ingredients: s.product.key_ingredients,
      why_recommended: `Mengandung bahan yang sesuai dengan pemetaan kondisi kulitmu (tingkat kecocokan ${s.matchScore}%).`,
      price_estimate: s.product.price_estimate ?? undefined,
    }))
}
