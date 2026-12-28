// src/utils/brandWidgetEngine.ts
// 100% deterministic Layer-0 matcher (Rp 0 AI) for Hosted Widget `/w/:brandSlug`.
// Reuses ConflictMatrixPayload, RoutinePlanPayload & ProductComparisonPayload contracts.

import type {
  ConflictMatrixPair,
  ConflictMatrixPayload,
  ProductComparisonItem,
  ProductComparisonPayload,
  RoutinePlanPayload,
  RoutineStepItem,
} from '@/components/widget/artifactTypes'
import type { BrandWidgetProduct } from '@/types/database'
import {
  expandTerms,
  hasBoundaryToken,
  mapCategoryToRuleKeywords,
  normalizeWidgetSeverity,
  PREGNANCY_CAUTION_TERMS,
  SEVERITY_ORDER,
  skuMatchesAnyTerm,
  WIDGET_SKIN_TYPE_OPTIONS,
  type WidgetConditionFlag,
  type WidgetSkinType,
} from './brandWidgetConstants'
import { toStrictHttpsUrl } from './brandWidgetValidation'

export {
  WIDGET_CONDITION_OPTIONS,
  WIDGET_HOME_ACTIVE_OPTIONS,
  WIDGET_SKIN_TYPE_OPTIONS,
  type WidgetConditionFlag,
  type WidgetSkinType,
} from './brandWidgetConstants'

export interface IngredientInteractionRule {
  ingredient_a: string
  ingredient_b: string
  severity: string
  risk_title: string
  clinical_action: string
  bpom_warning?: string | null
}

export interface ClinicalConditionRuleRow {
  condition_flag: string
  ingredient_category: string
  severity: string
  risk_title: string
  clinical_rationale: string
  safe_alternative?: string | null
}

export interface IngredientSafetyRow {
  canonical_name: string
  aliases?: string[] | null
  category?: string | null
  pregnancy_safe?: boolean | null
  photosensitizing?: boolean | null
  usage_time?: string | null
}

export interface WidgetReferenceData {
  interactions: IngredientInteractionRule[]
  conditionRules: ClinicalConditionRuleRow[]
  ingredients: IngredientSafetyRow[]
}

export interface WidgetVisitorSelection {
  skinType: WidgetSkinType
  conditions: WidgetConditionFlag[]
  homeActives: string[]
}

export interface WidgetMatchResult {
  comparisonPayload: ProductComparisonPayload | null
  conflictPayload: ConflictMatrixPayload | null
  routinePayload: RoutinePlanPayload | null
  cautionProductIds: Set<string>
  matchedCount: number
}

function inferRoutineSlot(sku: BrandWidgetProduct, refs: IngredientSafetyRow[]): 'am' | 'pm' | 'both' {
  const cat = sku.category.toLowerCase()
  if (cat.includes('sunscreen') || cat.includes('spf') || cat.includes('tabir surya')) return 'am'
  if (skuMatchesAnyTerm(sku, expandTerms('retinoid')) || skuMatchesAnyTerm(sku, expandTerms('aha'))) {
    return 'pm'
  }
  const inciJoined = sku.inci_list.join(' ').toLowerCase()
  const matchedPm = refs.some(
    (r) =>
      (r.photosensitizing || r.usage_time === 'pm') &&
      hasBoundaryToken(inciJoined, r.canonical_name.toLowerCase())
  )
  return matchedPm ? 'pm' : 'both'
}

function inferSortRank(sku: BrandWidgetProduct): number {
  const cat = sku.category.toLowerCase()
  if (cat.includes('cleanser') || cat.includes('sabun') || cat.includes('pembersih')) return 1
  if (cat.includes('toner') || cat.includes('mist')) return 2
  if (cat.includes('essence') || cat.includes('serum') || cat.includes('ampoule')) return 3
  if (cat.includes('moist') || cat.includes('cream') || cat.includes('gel') || cat.includes('pelembap')) return 4
  if (cat.includes('sunscreen') || cat.includes('spf')) return 5
  return 6
}

export function evaluateBrandWidgetCatalog(
  brandName: string,
  products: BrandWidgetProduct[],
  selection: WidgetVisitorSelection,
  refs: WidgetReferenceData
): WidgetMatchResult {
  const activeSkus = products.filter((p) => p.is_active !== false)
  const conflictPairs: ConflictMatrixPair[] = []
  const seenConflicts = new Set<string>()
  const cautionProductIds = new Set<string>()

  const pushPair = (pair: ConflictMatrixPair, skuId?: string) => {
    const key = [pair.ingredient_a.toLowerCase(), pair.ingredient_b.toLowerCase()].sort().join('::')
    if (!seenConflicts.has(key)) {
      seenConflicts.add(key)
      conflictPairs.push(pair)
    }
    if (skuId && pair.severity === 'hindari') cautionProductIds.add(skuId)
  }

  const isPregOrNursing = selection.conditions.includes('bumil') || selection.conditions.includes('busui')
  const unsafePregnancyTerms = new Set(PREGNANCY_CAUTION_TERMS)
  for (const ing of refs.ingredients) {
    if (ing.pregnancy_safe === false) unsafePregnancyTerms.add(ing.canonical_name.toLowerCase())
  }

  if (isPregOrNursing) {
    for (const sku of activeSkus) {
      if (skuMatchesAnyTerm(sku, [...unsafePregnancyTerms])) {
        pushPair(
          {
            ingredient_a: selection.conditions.includes('bumil') ? 'Kondisi Hamil' : 'Kondisi Menyusui',
            ingredient_b: sku.product_name,
            severity: 'hindari',
            risk_title: 'Perlu Kehati-hatian untuk Ibu Hamil / Menyusui',
            clinical_action:
              'Produk mengandung bahan aktif seperti retinoid/turunannya yang sebaiknya ditunda selama hamil atau menyusui. Diskusikan alternatif lembut bersama dokter.',
          },
          sku.id
        )
      }
    }
  }

  const activeRuleFlags = new Set<string>(selection.conditions)
  if (selection.conditions.includes('sensitif') || selection.skinType === 'sensitive') {
    activeRuleFlags.add('sensitive_reactive')
  }
  for (const sku of activeSkus) {
    for (const rule of refs.conditionRules) {
      if (!activeRuleFlags.has(rule.condition_flag)) continue
      const keywords = mapCategoryToRuleKeywords(rule.ingredient_category)
      if (keywords.length === 0 || !skuMatchesAnyTerm(sku, keywords)) continue
      pushPair(
        {
          ingredient_a: rule.ingredient_category.replace(/-/g, ' '),
          ingredient_b: sku.product_name,
          severity: normalizeWidgetSeverity(rule.severity),
          risk_title: rule.risk_title,
          clinical_action: rule.safe_alternative
            ? `${rule.clinical_rationale} Alternatif: ${rule.safe_alternative}`
            : rule.clinical_rationale,
        },
        sku.id
      )
    }
  }

  if (selection.homeActives.length > 0) {
    for (const sku of activeSkus) {
      for (const row of refs.interactions) {
        if (String(row.severity).toLowerCase() === 'synergistic') continue
        const termsA = expandTerms(row.ingredient_a)
        const termsB = expandTerms(row.ingredient_b)
        const homeHasA = selection.homeActives.some((h) => termsA.some((t) => hasBoundaryToken(h.toLowerCase(), t)))
        const homeHasB = selection.homeActives.some((h) => termsB.some((t) => hasBoundaryToken(h.toLowerCase(), t)))
        const skuHasA = skuMatchesAnyTerm(sku, termsA)
        const skuHasB = skuMatchesAnyTerm(sku, termsB)
        if ((homeHasA && skuHasB) || (homeHasB && skuHasA)) {
          pushPair(
            {
              ingredient_a: row.ingredient_a,
              ingredient_b: `${row.ingredient_b} (${sku.product_name})`,
              severity: normalizeWidgetSeverity(row.severity),
              risk_title: row.risk_title,
              clinical_action: row.clinical_action,
              bpom_warning: row.bpom_warning ?? null,
            },
            sku.id
          )
        }
      }
    }
  }

  conflictPairs.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])

  const matchedSkus = activeSkus.filter((sku) => {
    if (sku.skin_types.length === 0) return true
    return sku.skin_types.map((s) => s.toLowerCase()).includes(selection.skinType)
  })
  const orderedSkus = [...(matchedSkus.length > 0 ? matchedSkus : activeSkus)].sort((a, b) => {
    const aCaution = cautionProductIds.has(a.id) ? 1 : 0
    const bCaution = cautionProductIds.has(b.id) ? 1 : 0
    return aCaution !== bCaution ? aCaution - bCaution : a.sort_order - b.sort_order
  })

  const comparisonItems: ProductComparisonItem[] = orderedSkus.map((sku) => ({
    id: sku.id,
    name: sku.product_name,
    brand: sku.bpom_nie ? `${brandName} · ${sku.bpom_nie}` : brandName,
    category: sku.category,
    key_ingredients: sku.inci_list.slice(0, 4),
    skin_type_fit: sku.skin_types,
    price_estimate: sku.price_idr > 0 ? `Rp ${sku.price_idr.toLocaleString('id-ID')}` : null,
    marketplace_url: toStrictHttpsUrl(sku.buy_url),
    listing_type: 'organic',
  }))

  const routineSkus = orderedSkus
    .filter((sku) => !cautionProductIds.has(sku.id))
    .sort((a, b) => inferSortRank(a) - inferSortRank(b))
  const am: RoutineStepItem[] = []
  const pm: RoutineStepItem[] = []
  for (const sku of routineSkus) {
    const slot = inferRoutineSlot(sku, refs.ingredients)
    const keyActive = sku.inci_list.find((i) => !/^aqua|water$/i.test(i.trim())) ?? sku.inci_list[0]
    if ((slot === 'am' || slot === 'both') && am.length < 6) {
      am.push({ order: am.length + 1, step: sku.product_name, product_type: sku.category, key_active: keyActive })
    }
    if ((slot === 'pm' || slot === 'both') && pm.length < 6) {
      pm.push({ order: pm.length + 1, step: sku.product_name, product_type: sku.category, key_active: keyActive })
    }
  }

  const skinLabel = WIDGET_SKIN_TYPE_OPTIONS.find((s) => s.value === selection.skinType)?.label
  return {
    comparisonPayload:
      comparisonItems.length > 0
        ? { title: `Katalog ${brandName}`, skin_type: skinLabel, products: comparisonItems }
        : null,
    conflictPayload:
      conflictPairs.length > 0
        ? {
            pairs: conflictPairs.slice(0, 10),
            source_label: 'Evaluasi deterministik aturan bahan Skincluv (biaya AI Rp 0)',
          }
        : null,
    routinePayload:
      am.length > 0 || pm.length > 0
        ? {
            title: `Saran Urutan Pakai ${brandName}`,
            skin_type: skinLabel,
            am,
            pm,
            note:
              cautionProductIds.size > 0
                ? 'Produk bertanda perlu kehati-hatian disembunyikan otomatis dari rutinitas ini.'
                : 'Urutan disusun deterministik berdasarkan kategori produk dan bahan aktif utama.',
          }
        : null,
    cautionProductIds,
    matchedCount: matchedSkus.length,
  }
}
