// invoke-ai/analyticsTracking.ts
// Pure Deno-free formula hash, zero-PII market correlation extractors & non-blocking analytics dispatchers.

import type { FaceAnalysisParsed, IngredientScanParsed } from './types.ts'

export type MarketSourceFeature = 'face_scan' | 'ingredient_scan' | 'chatbot' | 'recommendation'

export interface MarketCorrelationPayload {
  p_skin_concern: string
  p_skin_type: string
  p_product_name: string
  p_brand: string | null
  p_category: string | null
  p_ingredients: string[]
  p_source_feature: MarketSourceFeature
}

const GENERIC_PRODUCT_NAMES = new Set([
  'produk skincare', 'formula skincare terdeteksi', 'produk tanpa nama', 'unknown', 'tidak diketahui',
])

const SKIN_TYPE_MAP: Record<string, string> = {
  oily: 'Berminyak', berminyak: 'Berminyak', dry: 'Kering', kering: 'Kering',
  combination: 'Kombinasi', kombinasi: 'Kombinasi', sensitive: 'Sensitif', sensitif: 'Sensitif', normal: 'Normal',
}

const CONCERN_RULES: ReadonlyArray<{ keywords: readonly string[]; canonical: string }> = [
  { keywords: ['flek', 'noda', 'bekas jerawat', 'hiperpigmentasi', 'dark spot', 'pih'], canonical: 'Flek Hitam' },
  { keywords: ['jerawat', 'beruntusan', 'acne'], canonical: 'Jerawat' },
  { keywords: ['kusam', 'warna tidak rata', 'dull'], canonical: 'Kulit Kusam' },
  { keywords: ['pori', 'komedo', 'pore'], canonical: 'Pori-pori Besar' },
  { keywords: ['barrier', 'kemerahan', 'iritasi', 'sensitif'], canonical: 'Skin Barrier Rusak' },
  { keywords: ['garis halus', 'penuaan', 'anti-aging', 'kerutan'], canonical: 'Anti-Aging' },
  { keywords: ['tekstur'], canonical: 'Tekstur Kasar' },
  { keywords: ['dehidrasi', 'kering'], canonical: 'Dehidrasi' },
]

const UNSAFE_INGREDIENT_TOKEN_RE =
  /[<>@{}]|(?:https?|javascript|data|vbscript):|--|['"`]|\b(?:drop|delete|insert|update|select|union)\s+(?:table|from|into|all)\b/i

export function parseIngredientNamesFromText(rawText: string): string[] {
  const cleaned = rawText
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .replace(/^(ingredients?|komposisi(?:\s+bahan)?)\s*[:-]\s*/i, '')

  if (!cleaned) return []

  const seen = new Set<string>()
  const names: string[] = []
  for (const rawPart of cleaned.split(/[,;\n•]+/)) {
    const token = rawPart.replace(/\s+/g, ' ').replace(/[.:]+$/, '').trim()
    if (token.length < 2 || token.length > 80) continue
    if (UNSAFE_INGREDIENT_TOKEN_RE.test(token)) continue
    const key = token.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(token)
  }

  return names.length >= 2 ? names : []
}

export function computeFormulaHash(ingredientNames: string[]): string | null {
  const normalized = ingredientNames
    .map((n) => n.toLowerCase().trim())
    .filter(Boolean)
    .sort()
    .slice(0, 30)
  return normalized.length > 0 ? normalized.join('|') : null
}

export function normalizeMarketSkinType(raw?: string | null): string {
  if (!raw) return 'all'
  const lower = raw.toLowerCase().trim()
  return SKIN_TYPE_MAP[lower] ?? 'all'
}

export function hasPiiPattern(text: string): boolean {
  return text.includes('@') || /(?:https?:\/\/|www\.)/i.test(text) || /\d{6,}/.test(text.replace(/[\s\-().+]+/g, ''))
}

function cleanOptionalMarketText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  return trimmed && !hasPiiPattern(trimmed) ? trimmed : null
}

export function normalizeMarketConcern(raw?: string | null): string | null {
  if (!raw) return null
  const clean = raw.trim()
  if (!clean || clean.length > 60) return null
  if (clean.includes('@') || /https?:\/\//i.test(clean) || /\d{5,}/.test(clean.replace(/[\s\-().+]+/g, ''))) return null
  const lower = clean.toLowerCase()
  for (const rule of CONCERN_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) return rule.canonical
  }
  return null
}

export function isGenericPlaceholderProductName(name: string): boolean {
  const lower = name.trim().toLowerCase()
  return lower.length < 3 || GENERIC_PRODUCT_NAMES.has(lower)
}

function collectNormalizedConcerns(sources: Array<string | null | undefined>, max: number): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of sources) {
    const canonical = normalizeMarketConcern(raw)
    if (!canonical || seen.has(canonical)) continue
    seen.add(canonical)
    out.push(canonical)
    if (out.length >= max) break
  }
  return out
}

export function extractIngredientScanCorrelations(params: {
  parsed: IngredientScanParsed | null
  skinType?: string | null
  skinConcerns?: string[]
}): MarketCorrelationPayload[] {
  const { parsed, skinType, skinConcerns = [] } = params
  if (!parsed || parsed.is_valid_skincare === false) return []
  if ((parsed as Record<string, unknown>).is_readable === false) return []

  const productName = String(parsed.product_name ?? '').trim()
  if (isGenericPlaceholderProductName(productName) || hasPiiPattern(productName)) return []

  const concerns = collectNormalizedConcerns(skinConcerns, 3)
  if (concerns.length === 0) return []

  const breakdown = Array.isArray(parsed.ingredients_breakdown) ? parsed.ingredients_breakdown : []
  const prioritized = [...breakdown.filter((i) => i?.is_hero_active), ...breakdown.filter((i) => !i?.is_hero_active)]
  const seenIng = new Set<string>()
  const ingredients: string[] = []
  for (const item of prioritized) {
    const name = String(item?.name ?? '').trim()
    const key = name.toLowerCase()
    if (!name || hasPiiPattern(name) || seenIng.has(key)) continue
    seenIng.add(key)
    ingredients.push(name)
    if (ingredients.length >= 8) break
  }

  const normalizedType = normalizeMarketSkinType(skinType)
  const brand = cleanOptionalMarketText(parsed.brand)
  const category = cleanOptionalMarketText((parsed as Record<string, unknown>).category)

  return concerns.map((concern) => ({
    p_skin_concern: concern,
    p_skin_type: normalizedType,
    p_product_name: productName,
    p_brand: brand,
    p_category: category,
    p_ingredients: ingredients,
    p_source_feature: 'ingredient_scan',
  }))
}

export function extractFaceScanCorrelations(params: {
  parsed: FaceAnalysisParsed | null
  fallbackSkinType?: string | null
  fallbackConcerns?: string[]
}): MarketCorrelationPayload[] {
  const { parsed, fallbackSkinType, fallbackConcerns = [] } = params
  if (!parsed || parsed.is_valid_face === false) return []

  const recs = Array.isArray(parsed.product_recommendations) ? parsed.product_recommendations : []
  const realProducts = recs
    .filter((item) => item && !item.is_ingredient_recommendation && !isGenericPlaceholderProductName(String(item.product_name ?? '')))
    .slice(0, 2)
  if (realProducts.length === 0) return []

  const rawConcerns = Array.isArray(parsed.skin_concerns) && parsed.skin_concerns.length > 0
    ? parsed.skin_concerns
    : fallbackConcerns
  const concerns = collectNormalizedConcerns(rawConcerns, 2)
  if (concerns.length === 0) return []

  const normalizedType = normalizeMarketSkinType(
    typeof parsed.skin_type === 'string' ? parsed.skin_type : fallbackSkinType
  )
  const out: MarketCorrelationPayload[] = []
  for (const prod of realProducts) {
    const productName = String(prod.product_name).trim()
    if (hasPiiPattern(productName)) continue
    const brand = cleanOptionalMarketText(prod.brand)
    const category = cleanOptionalMarketText(prod.category)
    const ingredients = Array.isArray(prod.key_ingredients)
      ? prod.key_ingredients.map((i) => String(i ?? '').trim()).filter((i) => Boolean(i) && !hasPiiPattern(i)).slice(0, 8)
      : []

    for (const concern of concerns) {
      out.push({
        p_skin_concern: concern, p_skin_type: normalizedType, p_product_name: productName,
        p_brand: brand, p_category: category, p_ingredients: ingredients, p_source_feature: 'face_scan',
      })
    }
  }
  return out
}

export async function dispatchMarketCorrelations(supabaseService: any, items: MarketCorrelationPayload[]): Promise<void> {
  const safeItems = items
    .filter((item) => item.p_product_name && !hasPiiPattern(item.p_product_name))
    .map((item) => ({
      ...item,
      p_brand: cleanOptionalMarketText(item.p_brand),
      p_category: cleanOptionalMarketText(item.p_category),
      p_ingredients: item.p_ingredients.filter((ing) => Boolean(ing) && !hasPiiPattern(ing)),
    }))
  if (safeItems.length === 0) return
  const results = await Promise.allSettled(
    safeItems.map((item) => Promise.resolve(supabaseService.rpc('record_market_correlation', item)))
  )
  for (const res of results) {
    if (res.status === 'rejected') {
      console.warn('[invoke-ai] Market correlation dispatch warning:', res.reason)
    } else if (res.value?.error) {
      console.warn('[invoke-ai] Market correlation RPC warning:', res.value.error)
    }
  }
}

export async function dispatchIngredientPostScanAnalytics(params: {
  supabaseService: any
  parsedIng: IngredientScanParsed
  skinType?: string | null
  skinConcerns?: string[]
  enrichMeta: {
    parentLogId?: string
    userId: string
    featureId: string
    promptVersionId: string
    modelConfigId: string
  }
  onEnrich: (candidates: string[]) => Promise<unknown>
}): Promise<void> {
  const { supabaseService, parsedIng, skinType, skinConcerns, onEnrich } = params
  if (
    parsedIng.is_valid_skincare === false ||
    !Array.isArray(parsedIng.ingredients_breakdown) ||
    parsedIng.ingredients_breakdown.length === 0
  ) {
    return
  }

  const prodName = String(parsedIng.product_name || 'Produk Skincare')
  const breakdown = parsedIng.ingredients_breakdown
  const candidates = breakdown.map((i) => String(i?.name || '').trim()).filter(Boolean)
  const formulaHash = computeFormulaHash(candidates) ?? `${prodName.toLowerCase()}_${Date.now()}`

  try {
    const ingestRes = await supabaseService.rpc('ingest_ingredient_scan_knowledge', {
      p_product_name: prodName,
      p_brand: parsedIng.brand || null,
      p_formula_hash: formulaHash,
      p_ingredients: breakdown,
      p_safety_score: parsedIng.safety_score ?? 85,
    })
    if (ingestRes?.error) {
      console.warn('[invoke-ai] Formula ingest RPC warning:', ingestRes.error)
    }
  } catch (err) {
    console.warn('[invoke-ai] Formula ingest warning:', err)
  }

  await dispatchMarketCorrelations(
    supabaseService,
    extractIngredientScanCorrelations({ parsed: parsedIng, skinType, skinConcerns })
  )

  try {
    await onEnrich(candidates)
  } catch (err) {
    console.warn('[invoke-ai] Enrichment warning:', err)
  }
}

export async function dispatchFacePostScanAnalytics(params: {
  supabaseService: any
  parsedFace: FaceAnalysisParsed | null
  fallbackSkinType?: string | null
  fallbackConcerns?: string[]
}): Promise<void> {
  const correlations = extractFaceScanCorrelations({
    parsed: params.parsedFace,
    fallbackSkinType: params.fallbackSkinType,
    fallbackConcerns: params.fallbackConcerns,
  })
  await dispatchMarketCorrelations(params.supabaseService, correlations)
}
