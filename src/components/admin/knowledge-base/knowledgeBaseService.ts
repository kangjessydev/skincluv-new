import { supabase } from '@/lib/supabase'
import type { SkincareIngredient } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import type {
  ConditionRule,
  ConditionRuleFormState,
  ConditionRuleSeverity,
  IngredientFormState,
  IngredientInteraction,
  InteractionFormState,
  InteractionSeverity,
  KnowledgeDeleteTarget,
  SafetyRating,
} from './types'

function splitCsv(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function normalizeSafety(raw: string | null): SafetyRating {
  if (raw === 'hati' || raw === 'hindari') return raw
  return 'aman'
}

function normalizeInteractionSeverity(raw: string): InteractionSeverity {
  if (raw === 'fatal' || raw === 'synergistic') return raw
  return 'caution'
}

function normalizeRuleSeverity(raw: string): ConditionRuleSeverity {
  if (raw === 'forbidden_absolute' || raw === 'caution') return raw
  return 'forbidden_temporarily'
}

export async function fetchAllKnowledgeData(): Promise<{
  ingredients: SkincareIngredient[]
  interactions: IngredientInteraction[]
  rules: ConditionRule[]
}> {
  const [ingRes, intRes, ruleRes] = await Promise.all([
    supabase
      .from('skincare_ingredients')
      .select('*')
      .order('occurrence_count', { ascending: false })
      .limit(200),
    supabase
      .from('ingredient_interactions')
      .select('*')
      .order('severity', { ascending: true })
      .order('ingredient_a', { ascending: true })
      .limit(200),
    supabase
      .from('clinical_condition_rules')
      .select('*')
      .order('condition_flag', { ascending: true })
      .order('ingredient_category', { ascending: true })
      .limit(200),
  ])

  if (ingRes.error) {
    throw new Error(sanitizeAdminError(ingRes.error, 'Gagal memuat kamus bahan skincare.'))
  }
  if (intRes.error) {
    throw new Error(sanitizeAdminError(intRes.error, 'Gagal memuat matriks interaksi bahan.'))
  }
  if (ruleRes.error) {
    throw new Error(sanitizeAdminError(ruleRes.error, 'Gagal memuat aturan kondisi kulit.'))
  }

  const ingredients: SkincareIngredient[] = (ingRes.data ?? []).map((row) => ({
    id: row.id,
    canonical_name: row.canonical_name,
    inci_name: row.inci_name,
    aliases: row.aliases ?? [],
    category: row.category ?? 'Other',
    safety_rating: normalizeSafety(row.safety_rating),
    comedogenic_rating: row.comedogenic_rating ?? 0,
    description: row.description,
    common_functions: row.common_functions ?? [],
    incompatible_with: row.incompatible_with ?? [],
    occurrence_count: row.occurrence_count ?? 1,
    is_verified: Boolean(row.is_verified),
    is_banned_substance: row.is_banned_substance,
    is_drug_only: row.is_drug_only,
    photosensitizing: row.photosensitizing,
    pregnancy_safe: row.pregnancy_safe,
    usage_time: row.usage_time,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }))

  const interactions: IngredientInteraction[] = (intRes.data ?? []).map((row) => ({
    id: row.id,
    ingredient_a: row.ingredient_a,
    ingredient_b: row.ingredient_b,
    severity: normalizeInteractionSeverity(row.severity),
    risk_title: row.risk_title,
    risk_description: row.risk_description,
    clinical_action: row.clinical_action,
    bpom_warning: row.bpom_warning,
    is_verified: row.is_verified,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }))

  const rules: ConditionRule[] = (ruleRes.data ?? []).map((row) => ({
    id: row.id,
    condition_flag: row.condition_flag,
    ingredient_category: row.ingredient_category,
    severity: normalizeRuleSeverity(row.severity),
    risk_title: row.risk_title,
    clinical_rationale: row.clinical_rationale,
    safe_alternative: row.safe_alternative,
    source_ref: row.source_ref,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }))

  return { ingredients, interactions, rules }
}

export async function saveIngredientRecord(
  form: IngredientFormState
): Promise<{ created: boolean; name: string }> {
  const comedogenic = Math.min(5, Math.max(0, Math.round(Number(form.comedogenic_rating) || 0)))
  const payload = {
    canonical_name: form.canonical_name.trim(),
    inci_name: form.inci_name.trim() || null,
    aliases: splitCsv(form.aliases),
    category: form.category,
    safety_rating: form.safety_rating,
    comedogenic_rating: comedogenic,
    usage_time: form.usage_time,
    is_banned_substance: form.is_banned_substance,
    is_drug_only: form.is_drug_only,
    photosensitizing: form.photosensitizing,
    pregnancy_safe: form.pregnancy_safe,
    description: form.description.trim() || null,
    common_functions: splitCsv(form.common_functions),
    incompatible_with: splitCsv(form.incompatible_with),
    is_verified: form.is_verified,
    updated_at: new Date().toISOString(),
  }

  if (form.id) {
    const { error } = await supabase
      .from('skincare_ingredients')
      .update(payload)
      .eq('id', form.id)
    if (error) {
      if (error.code === '23505') throw new Error('Nama bahan kanonikal tersebut sudah terdaftar.')
      throw new Error(sanitizeAdminError(error, 'Gagal memperbarui data bahan.'))
    }
    return { created: false, name: payload.canonical_name }
  }

  const { error } = await supabase
    .from('skincare_ingredients')
    .insert({ ...payload, occurrence_count: 1 })
  if (error) {
    if (error.code === '23505') throw new Error('Nama bahan kanonikal tersebut sudah terdaftar.')
    throw new Error(sanitizeAdminError(error, 'Gagal menambahkan bahan baru.'))
  }
  return { created: true, name: payload.canonical_name }
}

export async function saveInteractionRecord(
  form: InteractionFormState
): Promise<{ created: boolean; pairLabel: string }> {
  const ingA = form.ingredient_a.trim()
  const ingB = form.ingredient_b.trim()
  const payload = {
    ingredient_a: ingA,
    ingredient_b: ingB,
    severity: form.severity,
    risk_title: form.risk_title.trim(),
    risk_description: form.risk_description.trim(),
    clinical_action: form.clinical_action.trim(),
    bpom_warning: form.bpom_warning.trim() || null,
    is_verified: form.is_verified,
    updated_at: new Date().toISOString(),
  }

  if (form.id) {
    const { error } = await supabase
      .from('ingredient_interactions')
      .update(payload)
      .eq('id', form.id)
    if (error) {
      if (error.code === '23505') {
        throw new Error('Pasangan interaksi bahan tersebut (dua arah) sudah terdaftar.')
      }
      throw new Error(sanitizeAdminError(error, 'Gagal memperbarui aturan interaksi bahan.'))
    }
    return { created: false, pairLabel: `${ingA} × ${ingB}` }
  }

  const { error } = await supabase.from('ingredient_interactions').insert(payload)
  if (error) {
    if (error.code === '23505') {
      throw new Error('Pasangan interaksi bahan tersebut (dua arah) sudah terdaftar.')
    }
    throw new Error(sanitizeAdminError(error, 'Gagal menambahkan interaksi bahan baru.'))
  }
  return { created: true, pairLabel: `${ingA} × ${ingB}` }
}

export async function saveConditionRuleRecord(
  form: ConditionRuleFormState
): Promise<{ created: boolean; ruleLabel: string }> {
  const flag = form.condition_flag.trim()
  const category = form.ingredient_category.trim()
  const payload = {
    condition_flag: flag,
    ingredient_category: category,
    severity: form.severity,
    risk_title: form.risk_title.trim(),
    clinical_rationale: form.clinical_rationale.trim(),
    safe_alternative: form.safe_alternative.trim() || null,
    source_ref: form.source_ref.trim() || null,
    is_active: form.is_active,
    updated_at: new Date().toISOString(),
  }

  if (form.id) {
    const { error } = await supabase
      .from('clinical_condition_rules')
      .update(payload)
      .eq('id', form.id)
    if (error) {
      if (error.code === '23505') {
        throw new Error('Kombinasi condition_flag dan kategori bahan tersebut sudah terdaftar.')
      }
      throw new Error(sanitizeAdminError(error, 'Gagal memperbarui aturan kondisi kulit.'))
    }
    return { created: false, ruleLabel: `${flag} × ${category}` }
  }

  const { error } = await supabase.from('clinical_condition_rules').insert(payload)
  if (error) {
    if (error.code === '23505') {
      throw new Error('Kombinasi condition_flag dan kategori bahan tersebut sudah terdaftar.')
    }
    throw new Error(sanitizeAdminError(error, 'Gagal menambahkan aturan kondisi kulit baru.'))
  }
  return { created: true, ruleLabel: `${flag} × ${category}` }
}

export async function toggleConditionRuleActive(
  id: string,
  nextActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('clinical_condition_rules')
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status aktif aturan kondisi.'))
  }
}

export async function deleteKnowledgeRecord(target: KnowledgeDeleteTarget): Promise<void> {
  const table =
    target.kind === 'ingredients'
      ? 'skincare_ingredients'
      : target.kind === 'interactions'
        ? 'ingredient_interactions'
        : 'clinical_condition_rules'
  const { error } = await supabase.from(table).delete().eq('id', target.id)
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menghapus entri database knowledge base.'))
  }
}
