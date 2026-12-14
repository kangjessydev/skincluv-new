import type { SkincareIngredient } from '@/types/database'

export type KnowledgeTab = 'ingredients' | 'interactions' | 'rules'
export type SafetyRating = 'aman' | 'hati' | 'hindari'
export type UsageTime = 'am' | 'pm' | 'both'
export type InteractionSeverity = 'fatal' | 'caution' | 'synergistic'
export type ConditionRuleSeverity = 'forbidden_absolute' | 'forbidden_temporarily' | 'caution'

export interface KnowledgeFeedback {
  type: 'success' | 'error'
  message: string
}

export interface IngredientFormState {
  id: string
  canonical_name: string
  inci_name: string
  aliases: string
  category: string
  safety_rating: SafetyRating
  comedogenic_rating: number
  usage_time: UsageTime
  is_banned_substance: boolean
  is_drug_only: boolean
  photosensitizing: boolean
  pregnancy_safe: boolean
  is_verified: boolean
  description: string
  common_functions: string
  incompatible_with: string
}

export interface IngredientInteraction {
  id: string
  ingredient_a: string
  ingredient_b: string
  severity: InteractionSeverity
  risk_title: string
  risk_description: string
  clinical_action: string
  bpom_warning: string | null
  is_verified: boolean
  created_at: string
  updated_at: string
}

export interface InteractionFormState {
  id: string
  ingredient_a: string
  ingredient_b: string
  severity: InteractionSeverity
  risk_title: string
  risk_description: string
  clinical_action: string
  bpom_warning: string
  is_verified: boolean
}

export interface ConditionRule {
  id: string
  condition_flag: string
  ingredient_category: string
  severity: ConditionRuleSeverity
  risk_title: string
  clinical_rationale: string
  safe_alternative: string | null
  source_ref: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ConditionRuleFormState {
  id: string
  condition_flag: string
  ingredient_category: string
  severity: ConditionRuleSeverity
  risk_title: string
  clinical_rationale: string
  safe_alternative: string
  source_ref: string
  is_active: boolean
}

export interface KnowledgeDeleteTarget {
  kind: KnowledgeTab
  id: string
  label: string
}

export const INGREDIENT_CATEGORIES = [
  'Active',
  'Hydrating',
  'Antioxidant',
  'Preservative',
  'Emollient',
  'Exfoliant',
  'Other',
] as const

export const CONDITION_FLAG_SUGGESTIONS = [
  'barrier_compromised',
  'active_acne_inflamed',
  'rosacea_suspected',
  'sensitive_reactive',
  'all_conditions',
] as const

export const INGREDIENT_CATEGORY_SUGGESTIONS = [
  'Exfoliant-AHA',
  'Exfoliant-BHA',
  'Retinoid',
  'Vitamin-C-pure',
  'Alcohol-Denat',
  'Benzoyl-Peroxide',
  'Physical-Scrub',
  'High-Fragrance',
  'Drug-Illegal-Substance',
  'Steroid-Topical',
] as const

export const EMPTY_INGREDIENT_FORM: IngredientFormState = {
  id: '',
  canonical_name: '',
  inci_name: '',
  aliases: '',
  category: 'Active',
  safety_rating: 'aman',
  comedogenic_rating: 0,
  usage_time: 'both',
  is_banned_substance: false,
  is_drug_only: false,
  photosensitizing: false,
  pregnancy_safe: true,
  is_verified: true,
  description: '',
  common_functions: '',
  incompatible_with: '',
}

export const EMPTY_INTERACTION_FORM: InteractionFormState = {
  id: '',
  ingredient_a: '',
  ingredient_b: '',
  severity: 'caution',
  risk_title: '',
  risk_description: '',
  clinical_action: '',
  bpom_warning: '',
  is_verified: true,
}

export const EMPTY_RULE_FORM: ConditionRuleFormState = {
  id: '',
  condition_flag: 'barrier_compromised',
  ingredient_category: 'Exfoliant-AHA',
  severity: 'forbidden_temporarily',
  risk_title: '',
  clinical_rationale: '',
  safe_alternative: '',
  source_ref: 'Konsensus Kosmetik & Regulasi BPOM',
  is_active: true,
}

export function getSafetyBadgeMeta(rating: string): { label: string; badgeClass: string } {
  switch (rating) {
    case 'aman':
      return { label: 'Ramah / Risiko Rendah', badgeClass: 'is-success' }
    case 'hati':
      return { label: 'Perlu Perhatian', badgeClass: 'is-warning' }
    case 'hindari':
      return { label: 'Hindari', badgeClass: 'is-danger' }
    default:
      return { label: rating, badgeClass: 'is-neutral' }
  }
}

export function getInteractionSeverityMeta(severity: string): { label: string; badgeClass: string } {
  switch (severity) {
    case 'fatal':
      return { label: 'Kontraindikasi Berat', badgeClass: 'is-danger' }
    case 'caution':
      return { label: 'Perlu Jeda / Hati-hati', badgeClass: 'is-warning' }
    case 'synergistic':
      return { label: 'Sinergis (Mendukung)', badgeClass: 'is-success' }
    default:
      return { label: severity, badgeClass: 'is-neutral' }
  }
}

export function getRuleSeverityMeta(severity: string): { label: string; badgeClass: string } {
  switch (severity) {
    case 'forbidden_absolute':
      return { label: 'Dilarang Mutlak', badgeClass: 'is-danger' }
    case 'forbidden_temporarily':
      return { label: 'Tunda Sementara', badgeClass: 'is-warning' }
    case 'caution':
      return { label: 'Perlu Perhatian', badgeClass: 'is-neutral' }
    default:
      return { label: severity, badgeClass: 'is-neutral' }
  }
}

export function ingredientToForm(ing: SkincareIngredient): IngredientFormState {
  const safety: SafetyRating =
    ing.safety_rating === 'hati' || ing.safety_rating === 'hindari' ? ing.safety_rating : 'aman'
  const usage: UsageTime =
    ing.usage_time === 'am' ? 'am' : ing.usage_time === 'pm' ? 'pm' : 'both'
  return {
    id: ing.id,
    canonical_name: ing.canonical_name,
    inci_name: ing.inci_name ?? '',
    aliases: (ing.aliases ?? []).join(', '),
    category: ing.category || 'Other',
    safety_rating: safety,
    comedogenic_rating: ing.comedogenic_rating ?? 0,
    usage_time: usage,
    is_banned_substance: Boolean(ing.is_banned_substance),
    is_drug_only: Boolean(ing.is_drug_only),
    photosensitizing: Boolean(ing.photosensitizing),
    pregnancy_safe: ing.pregnancy_safe !== false,
    is_verified: Boolean(ing.is_verified),
    description: ing.description ?? '',
    common_functions: (ing.common_functions ?? []).join(', '),
    incompatible_with: (ing.incompatible_with ?? []).join(', '),
  }
}

export function interactionToForm(item: IngredientInteraction): InteractionFormState {
  return {
    id: item.id,
    ingredient_a: item.ingredient_a,
    ingredient_b: item.ingredient_b,
    severity: item.severity,
    risk_title: item.risk_title,
    risk_description: item.risk_description,
    clinical_action: item.clinical_action,
    bpom_warning: item.bpom_warning ?? '',
    is_verified: item.is_verified,
  }
}

export function conditionRuleToForm(item: ConditionRule): ConditionRuleFormState {
  return {
    id: item.id,
    condition_flag: item.condition_flag,
    ingredient_category: item.ingredient_category,
    severity: item.severity,
    risk_title: item.risk_title,
    clinical_rationale: item.clinical_rationale,
    safe_alternative: item.safe_alternative ?? '',
    source_ref: item.source_ref ?? '',
    is_active: item.is_active,
  }
}
