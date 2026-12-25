// src/utils/brandWidgetConstants.ts
// Shared types, options & ingredient synonym maps for Hosted Widget deterministic matching.

import type { ConflictMatrixPair } from '@/components/chat/artifactTypes'
import type { BrandWidgetProduct } from '@/types/database'

export type WidgetSkinType = 'normal' | 'oily' | 'dry' | 'combination' | 'sensitive'
export type WidgetConditionFlag =
  | 'bumil'
  | 'busui'
  | 'sensitif'
  | 'barrier_compromised'
  | 'active_acne_inflamed'
  | 'hyperpigmentation_active'

export const WIDGET_SKIN_TYPE_OPTIONS: Array<{ value: WidgetSkinType; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'oily', label: 'Berminyak' },
  { value: 'dry', label: 'Kering' },
  { value: 'combination', label: 'Kombinasi' },
  { value: 'sensitive', label: 'Sensitif' },
]

export const WIDGET_CONDITION_OPTIONS: Array<{ value: WidgetConditionFlag; label: string }> = [
  { value: 'bumil', label: 'Sedang Hamil' },
  { value: 'busui', label: 'Menyusui' },
  { value: 'sensitif', label: 'Mudah Iritasi' },
  { value: 'barrier_compromised', label: 'Skin Barrier Lemah' },
  { value: 'active_acne_inflamed', label: 'Jerawat Meradang' },
  { value: 'hyperpigmentation_active', label: 'Flek / Bekas Gelap' },
]

export const WIDGET_HOME_ACTIVE_OPTIONS: readonly string[] = [
  'Retinol',
  'AHA',
  'BHA',
  'Vitamin C',
  'Benzoyl Peroxide',
  'Niacinamide',
  'Azelaic Acid',
]

export const PREGNANCY_CAUTION_TERMS = [
  'retinol',
  'retinal',
  'retinoid',
  'tretinoin',
  'adapalene',
  'hydroquinone',
]

export const SEVERITY_ORDER: Record<ConflictMatrixPair['severity'], number> = {
  hindari: 0,
  pisahkan: 1,
  hati: 2,
}

const TERM_SYNONYMS: ReadonlyArray<[string, string[]]> = [
  ['retinoid', ['retinoid', 'retinol', 'retinal', 'tretinoin', 'adapalene', 'retinyl']],
  ['aha', ['aha', 'glycolic acid', 'lactic acid', 'mandelic acid', 'glycolic', 'lactic', 'mandelic']],
  ['bha', ['bha', 'salicylic acid', 'salicylic', 'betaine salicylate']],
  ['vitamin c', ['vitamin c', 'ascorbic acid', 'l-ascorbic', 'ethyl ascorbic', 'ascorbyl']],
  ['benzoyl peroxide', ['benzoyl peroxide', 'bpo']],
  ['niacinamide', ['niacinamide', 'nicotinamide', 'vitamin b3']],
  ['azelaic', ['azelaic acid', 'azelaic']],
  ['alcohol', ['alcohol denat', 'sd alcohol', 'isopropyl alcohol', 'denatured alcohol']],
  ['fragrance', ['fragrance', 'parfum', 'essential oil', 'citrus oil', 'lavender oil']],
]

export function hasBoundaryToken(haystackLower: string, termLower: string): boolean {
  if (termLower.length < 2) return false
  const escaped = termLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, 'i').test(haystackLower)
}

export function expandTerms(raw: string): string[] {
  const lower = raw.toLowerCase().trim()
  const out = new Set<string>(lower ? [lower] : [])
  for (const [key, aliases] of TERM_SYNONYMS) {
    if (hasBoundaryToken(lower, key) || aliases.some((a) => hasBoundaryToken(lower, a))) {
      for (const a of aliases) out.add(a)
    }
  }
  return [...out]
}

export function normalizeWidgetSeverity(raw: string): ConflictMatrixPair['severity'] {
  const s = raw.toLowerCase()
  if (s === 'fatal' || s === 'hindari' || s === 'forbidden_absolute' || s === 'forbidden_temporarily') {
    return 'hindari'
  }
  if (s === 'pisahkan' || s === 'moderate') return 'pisahkan'
  return 'hati'
}

export function skuMatchesAnyTerm(sku: BrandWidgetProduct, terms: string[]): boolean {
  const joined = `${sku.product_name} ${sku.inci_list.join(' ')}`.toLowerCase()
  return terms.some((term) => hasBoundaryToken(joined, term))
}

export function mapCategoryToRuleKeywords(ingredientCategory: string): string[] {
  const lower = ingredientCategory.toLowerCase()
  if (lower.includes('aha')) return expandTerms('aha')
  if (lower.includes('bha')) return expandTerms('bha')
  if (lower.includes('retinoid')) return expandTerms('retinoid')
  if (lower.includes('vitamin-c')) return expandTerms('vitamin c')
  if (lower.includes('benzoyl')) return expandTerms('benzoyl peroxide')
  if (lower.includes('alcohol')) return expandTerms('alcohol')
  if (lower.includes('fragrance')) return expandTerms('fragrance')
  return []
}
