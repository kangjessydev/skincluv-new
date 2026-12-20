// invoke-ai/skincareArtifacts.ts
// Deterministic & schema-validated skincare artifact builders for Skinsistant AI (Fase P1-B).

import { isSafeHttpUrl } from '../_shared/geminiGrounding.ts'
import type {
  ChatAttachment,
  ConflictMatrixPair,
  ProductComparisonItem,
  RoutineStepItem,
  VerifiedInteractionRow,
} from './types.ts'

export const ARTIFACT_BLOCK_REGEX = /\[ARTIFACT:[A-Z_]+\][\s\S]*?\[\/ARTIFACT\]/gi

const MEDICAL_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bdiagnosis\b/gi, 'observasi'],
  [/\bdiagnosa\b/gi, 'observasi'],
  [/\bterapi\b/gi, 'perawatan'],
  [/\bresep\b/gi, 'panduan'],
  [/\bmengobati\b/gi, 'merawat'],
  [/\bmenyembuhkan\b/gi, 'membantu menenangkan'],
  [/\bdermatologis\b/gi, 'perawatan kulit'],
  [/\bklinis\b/gi, 'teruji'],
  [/\bmedis\b/gi, 'profesional'],
]

const INGREDIENT_ALIASES: Array<[string, string[]]> = [
  ['retinoid', ['retinoid', 'retinol', 'retinal', 'retinaldehyde', 'tretinoin', 'adapalene']],
  ['aha', ['aha', 'glycolic', 'lactic', 'mandelic', 'alpha hydroxy']],
  ['bha', ['bha', 'salicylic', 'beta hydroxy']],
  ['vitamin c', ['vitamin c', 'vit c', 'ascorbic', 'l-ascorbic', 'ascorbyl']],
  ['benzoyl peroxide', ['benzoyl peroxide', 'bpo']],
  ['niacinamide', ['niacinamide', 'nicotinamide', 'vitamin b3']],
  ['peptides', ['peptide', 'peptides', 'copper peptide']],
  ['azelaic', ['azelaic', 'azelaic acid']],
]

const SEVERITY_RANK: Record<ConflictMatrixPair['severity'], number> = { hindari: 0, pisahkan: 1, hati: 2 }

export function stripArtifactBlocks(text: string): string {
  if (!text) return ''
  return text.replace(ARTIFACT_BLOCK_REGEX, '').replace(/\[ARTIFACT:[A-Z_]+\][\s\S]*$/i, '').replace(/\n{3,}/g, '\n\n')
}

export function sanitizeNonTherapeuticText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return ''
  let text = input.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
  if (!text) return ''
  for (const [pattern, replacement] of MEDICAL_REPLACEMENTS) text = text.replace(pattern, replacement)
  return text.length > maxLen ? `${text.slice(0, maxLen - 1).trim()}…` : text
}

function containsTermWithBoundary(haystackLower: string, termLower: string): boolean {
  if (!termLower) return false
  const escaped = termLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, 'i').test(haystackLower)
}

function expandIngredientTerms(rawName: string): string[] {
  const cleaned = rawName.toLowerCase().replace(/[-_/()]+/g, ' ').replace(/\s+/g, ' ').trim()
  const terms = new Set<string>(cleaned.length >= 2 ? [cleaned] : [])
  for (const [key, aliases] of INGREDIENT_ALIASES) {
    if (containsTermWithBoundary(cleaned, key) || aliases.some((a) => containsTermWithBoundary(cleaned, a))) {
      for (const a of aliases) terms.add(a)
    }
  }
  return [...terms]
}

function normalizeSeverity(raw: string): ConflictMatrixPair['severity'] {
  const s = String(raw || '').toLowerCase()
  if (s === 'hindari' || s === 'avoid' || s === 'critical' || s === 'high' || s === 'danger') return 'hindari'
  if (s === 'pisahkan' || s === 'separate' || s === 'alternate' || s === 'medium' || s === 'moderate') return 'pisahkan'
  return 'hati'
}

export function buildConflictMatrixArtifact(
  verifiedInteractions: VerifiedInteractionRow[],
  userText: string,
  aiContent: string
): ChatAttachment | null {
  if (!Array.isArray(verifiedInteractions) || verifiedInteractions.length === 0) return null
  const combinedLower = `${userText}\n${stripArtifactBlocks(aiContent)}`.toLowerCase()
  if (!combinedLower.trim()) return null

  const seenKeys = new Set<string>()
  const matched: ConflictMatrixPair[] = []
  for (const row of verifiedInteractions) {
    const hasA = expandIngredientTerms(row.ingredient_a).some((t) => containsTermWithBoundary(combinedLower, t))
    const hasB = expandIngredientTerms(row.ingredient_b).some((t) => containsTermWithBoundary(combinedLower, t))
    if (!hasA || !hasB) continue

    const dedupKey = [row.ingredient_a.trim().toLowerCase(), row.ingredient_b.trim().toLowerCase()].sort().join('::')
    if (seenKeys.has(dedupKey)) continue
    seenKeys.add(dedupKey)
    matched.push({
      ingredient_a: sanitizeNonTherapeuticText(row.ingredient_a, 48),
      ingredient_b: sanitizeNonTherapeuticText(row.ingredient_b, 48),
      severity: normalizeSeverity(row.severity),
      risk_title: sanitizeNonTherapeuticText(row.risk_title, 100),
      clinical_action: sanitizeNonTherapeuticText(row.clinical_action, 160),
      ...(row.bpom_warning ? { bpom_warning: sanitizeNonTherapeuticText(row.bpom_warning, 140) } : {}),
    })
  }
  if (matched.length === 0) return null

  matched.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
  return {
    type: 'conflict_matrix',
    resource_id: 'deterministic-matrix',
    resource_version: 1,
    payload: { pairs: matched.slice(0, 6), source_label: 'Referensi Matriks Interaksi Bahan Skincluv & BPOM' },
  }
}

function normalizeRoutineSteps(rawSteps: unknown): RoutineStepItem[] {
  if (!Array.isArray(rawSteps)) return []
  const items: RoutineStepItem[] = []
  for (const entry of rawSteps) {
    if (items.length >= 6) break
    if (typeof entry === 'string') {
      const step = sanitizeNonTherapeuticText(entry, 120)
      if (step) items.push({ order: items.length + 1, step, product_type: 'Perawatan Rutin' })
      continue
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const rec = entry as Record<string, unknown>
    const step = sanitizeNonTherapeuticText(rec.step ?? rec.name ?? rec.product_type, 120)
    if (!step) continue
    const productType = sanitizeNonTherapeuticText(rec.product_type ?? rec.category ?? 'Perawatan Rutin', 60)
    const keyActive = sanitizeNonTherapeuticText(rec.key_active ?? rec.active, 60)
    const note = sanitizeNonTherapeuticText(rec.note, 120)
    items.push({
      order: items.length + 1,
      step,
      product_type: productType || 'Perawatan Rutin',
      ...(keyActive ? { key_active: keyActive } : {}),
      ...(note ? { note } : {}),
    })
  }
  return items
}

export function parseRoutinePlanArtifact(rawContent: string): ChatAttachment | null {
  const match = rawContent?.match(/\[ARTIFACT:ROUTINE_PLAN\]([\s\S]*?)\[\/ARTIFACT\]/i)
  if (!match || match[1].length > 4000) return null

  const trimmed = match[1].trim()
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  const jsonText = (fenceMatch ? fenceMatch[1] : trimmed).trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null

  const obj = parsed as Record<string, unknown>
  const am = normalizeRoutineSteps(obj.am ?? obj.pagi)
  const pm = normalizeRoutineSteps(obj.pm ?? obj.malam)
  if (am.length === 0 && pm.length === 0) return null

  const title = sanitizeNonTherapeuticText(obj.title, 80) || 'Jadwal Rutinitas AM/PM'
  const skinType = sanitizeNonTherapeuticText(obj.skin_type, 40)
  const note = sanitizeNonTherapeuticText(obj.note, 160)
  return {
    type: 'routine_plan',
    resource_id: 'routine-am-pm',
    resource_version: 1,
    payload: { title, ...(skinType ? { skin_type: skinType } : {}), am, pm, ...(note ? { note } : {}) },
  }
}

interface RawProductCatalogRow {
  id: string
  name: string
  brand: string | null
  category: string
  key_ingredients: string[] | null
  skin_type_fit: string[] | null
  price_estimate: string | null
  marketplace_url: string | null
  listing_type: string | null
  sponsor_weight: number | null
}

function scoreProductCandidate(row: RawProductCatalogRow, combinedLower: string, normalizedSkin: string): number {
  let relevance = 0
  const catLower = (row.category || '').toLowerCase().trim()
  if (catLower.length >= 3 && containsTermWithBoundary(combinedLower, catLower)) relevance += 30
  for (const ing of Array.isArray(row.key_ingredients) ? row.key_ingredients : []) {
    const ingLower = String(ing || '').toLowerCase().trim()
    if (ingLower.length >= 3 && containsTermWithBoundary(combinedLower, ingLower)) relevance += 20
  }
  const brandLower = (row.brand || '').toLowerCase().trim()
  const nameLower = (row.name || '').toLowerCase().trim()
  if (
    (brandLower.length >= 3 && containsTermWithBoundary(combinedLower, brandLower)) ||
    (nameLower.length >= 4 && combinedLower.includes(nameLower))
  ) {
    relevance += 35
  }
  const skinFits = Array.isArray(row.skin_type_fit) ? row.skin_type_fit : []
  if (normalizedSkin && skinFits.some((s) => String(s).toLowerCase() === normalizedSkin)) relevance += 15
  const sponsorBoost = relevance >= 30 ? Math.min(10, Math.max(0, row.sponsor_weight ?? 0)) : 0
  return relevance + sponsorBoost
}

export async function resolveProductComparisonArtifact(params: {
  supabaseService?: any
  skinType?: string | null
  userText: string
  aiContent: string
}): Promise<ChatAttachment | null> {
  const { supabaseService, skinType, userText, aiContent } = params
  if (!supabaseService) return null
  const wantsCompare =
    aiContent.includes('[INTENT:SHOW_PRODUCT_COMPARISON]') ||
    /\b(bandingkan|perbandingan|compare|versus|vs\b|rekomendasi produk|produk apa yang cocok|pilih produk)\b/i.test(userText)
  if (!wantsCompare) return null

  try {
    const { data, error } = await supabaseService
      .from('products')
      .select('id, name, brand, category, key_ingredients, skin_type_fit, price_estimate, marketplace_url, listing_type, sponsor_weight')
      .eq('is_active', true)
      .order('sponsor_weight', { ascending: false })
      .limit(120)
    if (error || !Array.isArray(data) || data.length === 0) return null

    const combinedLower = `${userText}\n${stripArtifactBlocks(aiContent)}`.toLowerCase()
    const normalizedSkin = skinType?.trim().toLowerCase() || ''
    const ranked = (data as RawProductCatalogRow[])
      .map((row) => ({ row, totalScore: scoreProductCandidate(row, combinedLower, normalizedSkin) }))
      .filter((item) => item.totalScore > 0)
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 3)

    if (ranked.length < 2) return null

    const products: ProductComparisonItem[] = ranked.map(({ row }) => ({
      id: row.id,
      name: sanitizeNonTherapeuticText(row.name, 90),
      brand: row.brand ? sanitizeNonTherapeuticText(row.brand, 50) : null,
      category: sanitizeNonTherapeuticText(row.category, 40),
      key_ingredients: (row.key_ingredients ?? []).slice(0, 5).map((k) => sanitizeNonTherapeuticText(k, 40)).filter(Boolean),
      skin_type_fit: (row.skin_type_fit ?? []).slice(0, 4).map((s) => sanitizeNonTherapeuticText(s, 30)).filter(Boolean),
      price_estimate: row.price_estimate ? sanitizeNonTherapeuticText(row.price_estimate, 50) : null,
      marketplace_url: isSafeHttpUrl(row.marketplace_url),
      listing_type: row.listing_type === 'affiliate' || row.listing_type === 'endorse' ? row.listing_type : 'organic',
    }))

    return {
      type: 'product_comparison',
      resource_id: 'catalog-compare',
      resource_version: 1,
      payload: {
        title: 'Perbandingan Produk Katalog Terkurasi',
        ...(skinType ? { skin_type: sanitizeNonTherapeuticText(skinType, 40) } : {}),
        products,
      },
    }
  } catch (err) {
    console.warn('[invoke-ai] Product comparison artifact skipped:', err)
    return null
  }
}
