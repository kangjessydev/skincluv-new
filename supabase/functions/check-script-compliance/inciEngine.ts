// check-script-compliance/inciEngine.ts
// Deterministic Layer-0 INCI conflict & PerBPOM 25/2025 checker (Rp 0 AI, cache-first).

import {
  computeFormulaHash,
  parseIngredientNamesFromText,
} from '../invoke-ai/analyticsTracking.ts'
import { MAX_INCI_CHARS, type ComplianceFinding } from './validation.ts'

export interface InciCachedProduct {
  id: string
  product_name: string
  brand: string | null
  category: string | null
  overall_safety_score: number | null
  ingredients_list: string[]
}

export interface InciConflictItem {
  pair: string
  severity: string
  risk_title: string
  risk_description: string
  clinical_action: string
  bpom_warning: string | null
}

export interface InciRestrictedItem {
  canonical_name: string
  is_banned_substance: boolean
  is_drug_only: boolean
  description: string | null
}

export interface InciCheckPayload {
  cache_hit: boolean
  cached_product: InciCachedProduct | null
  matched_products: InciCachedProduct[]
  parsed_ingredients: string[]
  conflicts: InciConflictItem[]
  restricted_substances: InciRestrictedItem[]
  regulatory_findings: ComplianceFinding[]
  requires_ocr_fallback: boolean
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function tokenContainsIngredient(candidateText: string, needle: string): boolean {
  const cleanNeedle = needle.trim().toLowerCase()
  if (cleanNeedle.length < 2) return false
  const haystack = candidateText.toLowerCase()
  if (cleanNeedle.length <= 4) {
    const boundaryRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(cleanNeedle)}(?:[^a-z0-9]|$)`, 'i')
    return boundaryRe.test(haystack)
  }
  return haystack.includes(cleanNeedle)
}

export function findDeterministicConflicts(
  ingredientNames: string[],
  verifiedInteractions: Array<{
    ingredient_a?: string | null
    ingredient_b?: string | null
    severity?: string | null
    risk_title?: string | null
    risk_description?: string | null
    clinical_action?: string | null
    bpom_warning?: string | null
  }>
): InciConflictItem[] {
  const conflicts: InciConflictItem[] = []
  const seen = new Set<string>()
  const lowered = ingredientNames.map((n) => n.toLowerCase())

  for (const row of verifiedInteractions) {
    const ingA = String(row.ingredient_a ?? '').trim()
    const ingB = String(row.ingredient_b ?? '').trim()
    if (!ingA || !ingB) continue

    const hasA = lowered.some((name) => tokenContainsIngredient(name, ingA))
    const hasB = lowered.some((name) => tokenContainsIngredient(name, ingB))
    if (!hasA || !hasB) continue

    const key = [ingA.toLowerCase(), ingB.toLowerCase()].sort().join('|')
    if (seen.has(key)) continue
    seen.add(key)

    conflicts.push({
      pair: `${ingA} + ${ingB}`,
      severity: String(row.severity ?? 'caution'),
      risk_title: String(row.risk_title ?? 'Interaksi Bahan Terdeteksi'),
      risk_description: String(row.risk_description ?? ''),
      clinical_action: String(row.clinical_action ?? ''),
      bpom_warning: row.bpom_warning ? String(row.bpom_warning) : null,
    })
  }

  return conflicts
}

export function findRestrictedSubstances(
  ingredientNames: string[],
  flaggedRows: Array<{
    canonical_name?: string | null
    aliases?: string[] | null
    is_banned_substance?: boolean | null
    is_drug_only?: boolean | null
    description?: string | null
  }>
): InciRestrictedItem[] {
  const matches: InciRestrictedItem[] = []
  const seen = new Set<string>()

  for (const row of flaggedRows) {
    const canonical = String(row.canonical_name ?? '').trim()
    if (!canonical) continue
    const candidates = [
      canonical,
      ...(Array.isArray(row.aliases) ? row.aliases.map((a) => String(a ?? '').trim()) : []),
    ].filter((c) => c.length >= 3)

    const hit = candidates.some((needle) =>
      ingredientNames.some((name) => tokenContainsIngredient(name, needle))
    )
    if (!hit) continue

    const key = canonical.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    matches.push({
      canonical_name: canonical,
      is_banned_substance: row.is_banned_substance === true,
      is_drug_only: row.is_drug_only === true,
      description: row.description ? String(row.description) : null,
    })
  }

  return matches
}

function mapFormulaRow(row: Record<string, unknown>): InciCachedProduct {
  return {
    id: String(row.id ?? ''),
    product_name: String(row.product_name ?? 'Produk Terverifikasi'),
    brand: typeof row.brand === 'string' ? row.brand : null,
    category: typeof row.category === 'string' ? row.category : null,
    overall_safety_score:
      typeof row.overall_safety_score === 'number' ? row.overall_safety_score : null,
    ingredients_list: Array.isArray(row.ingredients_list)
      ? row.ingredients_list.map((i) => String(i ?? '').trim()).filter(Boolean)
      : [],
  }
}

export async function runInciComplianceEngine(params: {
  // deno-lint-ignore no-explicit-any
  supabaseService: any
  inciText: string
  productQuery: string
}): Promise<InciCheckPayload> {
  const { supabaseService, inciText, productQuery } = params
  let cachedProduct: InciCachedProduct | null = null
  let matchedProducts: InciCachedProduct[] = []

  // 1. Cache-first lookup by product name / brand
  if (productQuery.length >= 2) {
    const byName = await supabaseService
      .from('skincare_product_formulas')
      .select('id, product_name, brand, category, overall_safety_score, ingredients_list')
      .eq('is_verified', true)
      .ilike('product_name', `%${productQuery}%`)
      .limit(5)

    let rows = Array.isArray(byName.data) ? byName.data : []
    if (rows.length === 0) {
      const byBrand = await supabaseService
        .from('skincare_product_formulas')
        .select('id, product_name, brand, category, overall_safety_score, ingredients_list')
        .eq('is_verified', true)
        .ilike('brand', `%${productQuery}%`)
        .limit(5)
      rows = Array.isArray(byBrand.data) ? byBrand.data : []
    }

    matchedProducts = rows.map((r: Record<string, unknown>) => mapFormulaRow(r))
    if (matchedProducts.length > 0) {
      cachedProduct = matchedProducts[0]
    }
  }

  // 2. Parse INCI tokens (from explicit text, else from cached product)
  const rawNames = inciText
    ? parseIngredientNamesFromText(inciText)
    : cachedProduct?.ingredients_list ?? []

  // 3. Cache-first exact formula hash match when INCI text is provided
  if (!cachedProduct && rawNames.length >= 2) {
    const formulaHash = computeFormulaHash(rawNames)
    if (formulaHash) {
      const byHash = await supabaseService
        .from('skincare_product_formulas')
        .select('id, product_name, brand, category, overall_safety_score, ingredients_list')
        .eq('formula_hash', formulaHash)
        .eq('is_verified', true)
        .maybeSingle()

      if (byHash.data) {
        cachedProduct = mapFormulaRow(byHash.data as Record<string, unknown>)
        matchedProducts = [cachedProduct]
      }
    }
  }

  const effectiveText = (inciText || rawNames.join(', ')).slice(0, MAX_INCI_CHARS)
  const requiresOcrFallback = Boolean(!inciText && productQuery.length >= 2 && !cachedProduct)

  if (rawNames.length === 0 && !effectiveText) {
    return {
      cache_hit: false,
      cached_product: null,
      matched_products: [],
      parsed_ingredients: [],
      conflicts: [],
      restricted_substances: [],
      regulatory_findings: [],
      requires_ocr_fallback: requiresOcrFallback,
    }
  }

  const [interactionsRes, bannedRes, evalRes] = await Promise.all([
    supabaseService
      .from('ingredient_interactions')
      .select(
        'ingredient_a, ingredient_b, severity, risk_title, risk_description, clinical_action, bpom_warning'
      )
      .eq('is_verified', true)
      .limit(250),
    supabaseService
      .from('skincare_ingredients')
      .select('canonical_name, aliases, is_drug_only, is_banned_substance, description')
      .or('is_drug_only.eq.true,is_banned_substance.eq.true')
      .limit(250),
    supabaseService.rpc('evaluate_compliance_text', { p_input: effectiveText }),
  ])

  const conflicts =
    !interactionsRes.error && Array.isArray(interactionsRes.data)
      ? findDeterministicConflicts(rawNames, interactionsRes.data)
      : []

  const restrictedSubstances =
    !bannedRes.error && Array.isArray(bannedRes.data)
      ? findRestrictedSubstances(rawNames, bannedRes.data)
      : []

  const allFindings =
    !evalRes.error && Array.isArray(evalRes.data) ? (evalRes.data as ComplianceFinding[]) : []

  return {
    cache_hit: cachedProduct !== null,
    cached_product: cachedProduct,
    matched_products: matchedProducts,
    parsed_ingredients: rawNames,
    conflicts,
    restricted_substances: restrictedSubstances,
    regulatory_findings: allFindings,
    requires_ocr_fallback: requiresOcrFallback,
  }
}
