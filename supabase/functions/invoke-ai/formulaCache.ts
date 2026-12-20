// invoke-ai/formulaCache.ts
// Verified semantic formula cache hit with fresh per-user personalization & zero cross-user leakage.

import {
  computeFormulaHash,
  dispatchMarketCorrelations,
  extractIngredientScanCorrelations,
  parseIngredientNamesFromText,
} from './analyticsTracking.ts'
import { collectIngredientCategories } from './chatbotGuidelines.ts'
import { postProcessIngredientScan } from './ingredientPostProcess.ts'
import type {
  ClinicalMemoryRow,
  DangerComboItem,
  FeatureRecord,
  IngredientBreakdownItem,
  IngredientScanParsed,
  ModelConfigRecord,
  PersonalContraindicationItem,
  PromptRecord,
  SanitizedInputContext,
  VerifiedInteractionRow,
} from './types.ts'
import { jsonResponse, scheduleBackground } from './validation.ts'

export const ESTIMATED_FORMULA_CACHE_TOKENS_SAVED = 2500

function deriveConditionFlags(skinType: string | null, skinConcerns: string[]): string[] {
  const combined = `${skinType ?? ''} ${skinConcerns.join(' ')}`.toLowerCase()
  const flags = new Set<string>()
  if (combined.includes('barrier') || combined.includes('kemerahan') || combined.includes('iritasi')) {
    flags.add('barrier_compromised')
  }
  if (combined.includes('jerawat') || combined.includes('beruntusan') || combined.includes('acne')) {
    flags.add('active_acne_inflamed')
  }
  if (combined.includes('rosacea')) flags.add('rosacea_suspected')
  if (combined.includes('sensitif') || combined.includes('sensitive')) flags.add('sensitive_skin')
  return Array.from(flags)
}

function buildDangerCombos(
  lowerIngredientNames: string[],
  verifiedInteractions: VerifiedInteractionRow[]
): DangerComboItem[] {
  const combos: DangerComboItem[] = []
  const seen = new Set<string>()
  for (const row of verifiedInteractions) {
    const ingA = String(row.ingredient_a ?? '').trim()
    const ingB = String(row.ingredient_b ?? '').trim()
    const lowerA = ingA.toLowerCase()
    const lowerB = ingB.toLowerCase()
    if (!lowerA || !lowerB) continue
    const hasA = lowerIngredientNames.some((n) => n.includes(lowerA))
    const hasB = lowerIngredientNames.some((n) => n.includes(lowerB))
    if (!hasA || !hasB) continue
    const key = [lowerA, lowerB].sort().join('|')
    if (seen.has(key)) continue
    seen.add(key)
    combos.push({
      pair: `${ingA} + ${ingB}`,
      warning: row.risk_title,
      clinical_action: row.clinical_action,
      severity: row.severity,
    })
    if (combos.length >= 5) break
  }
  return combos
}

export async function resolveFormulaSemanticCacheHit(params: {
  req: Request
  supabaseService: any
  userId: string
  feature: FeatureRecord
  prompt: PromptRecord
  model: ModelConfigRecord
  inputContext: SanitizedInputContext
  forceReanalysis: boolean
  operationRef: string
}): Promise<{ cachedResponse?: Response }> {
  const { req, supabaseService, userId, feature, prompt, model, inputContext, forceReanalysis, operationRef } = params
  if (forceReanalysis || inputContext.image_base64 || !inputContext.ingredient_text?.trim()) {
    return {}
  }

  const parsedNames = parseIngredientNamesFromText(inputContext.ingredient_text)
  if (parsedNames.length < 2 || parsedNames.length > 30) return {}
  const formulaHash = computeFormulaHash(parsedNames)
  if (!formulaHash) return {}

  const startTime = Date.now()
  try {
    const { data: cached, error: cacheErr } = await supabaseService
      .from('skincare_product_formulas')
      .select('id, product_name, brand, category, ingredients_list, ingredients_breakdown, overall_safety_score, is_verified')
      .eq('formula_hash', formulaHash)
      .eq('is_verified', true)
      .maybeSingle()

    if (cacheErr || !cached || !Array.isArray(cached.ingredients_breakdown) || cached.ingredients_breakdown.length < 2) {
      return {}
    }

    const expectedSet = new Set(parsedNames.map((n) => n.toLowerCase().trim()).filter(Boolean))
    const cachedSet = new Set(
      cached.ingredients_breakdown
        .map((r: unknown) => (r && typeof r === 'object' ? String((r as Record<string, unknown>).name ?? '').toLowerCase().trim() : ''))
        .filter(Boolean)
    )
    if (expectedSet.size !== cachedSet.size || expectedSet.size < 2) return {}
    for (const name of expectedSet) if (!cachedSet.has(name)) return {}

    const [skinProfileRes, userProfileRes, interactionsRes] = await Promise.all([
      supabaseService.from('skin_profiles').select('skin_type, skin_concerns').eq('user_id', userId).eq('is_active', true).maybeSingle(),
      supabaseService.from('profiles').select('chatbot_memory_consent').eq('id', userId).maybeSingle(),
      supabaseService
        .from('ingredient_interactions')
        .select('ingredient_a, ingredient_b, severity, risk_title, risk_description, clinical_action, bpom_warning')
        .eq('is_verified', true)
        .limit(250),
    ])

    const skinType = typeof skinProfileRes?.data?.skin_type === 'string' ? skinProfileRes.data.skin_type : null
    const skinConcerns = Array.isArray(skinProfileRes?.data?.skin_concerns) ? (skinProfileRes.data.skin_concerns as string[]) : []
    const hasMemoryConsent = userProfileRes?.data?.chatbot_memory_consent === true
    let memories: ClinicalMemoryRow[] = []
    if (hasMemoryConsent) {
      const { data: memData, error: memErr } = await supabaseService
        .from('user_clinical_memories')
        .select('memory_type, entity, clinical_fact')
        .eq('user_id', userId)
        .eq('is_active', true)
        .limit(8)
      if (memErr) console.warn('[invoke-ai] Formula cache memory lookup warning:', memErr)
      else memories = (memData ?? []) as ClinicalMemoryRow[]
    }
    const interactionsLoaded = !interactionsRes?.error
    const verifiedInteractions = interactionsLoaded
      ? ((interactionsRes?.data ?? []) as VerifiedInteractionRow[])
      : []

    // Clone cached breakdown while stripping any stale per-user personal field (zero cross-user leakage)
    const sanitizedBreakdown: IngredientBreakdownItem[] = cached.ingredients_breakdown.map((raw: unknown) => {
      const item = raw && typeof raw === 'object' ? { ...(raw as Record<string, unknown>) } : {}
      delete item.personal
      return item as IngredientBreakdownItem
    })

    const lowerNames = sanitizedBreakdown.map((item) => String(item.name ?? '').toLowerCase().trim()).filter(Boolean)
    const dangerCombos = interactionsLoaded ? buildDangerCombos(lowerNames, verifiedInteractions) : []
    const personalContraindications: PersonalContraindicationItem[] = []

    // Invariant 4 fail-closed: only apply allergy/sensitivity memories when consent is explicitly true
    if (hasMemoryConsent && memories.length > 0) {
      const sensitiveMemories = memories.filter((m) =>
        ['allergy', 'sensitivity', 'treatment_reaction'].includes(m.memory_type)
      )
      for (const mem of sensitiveMemories) {
        const entity = String(mem.entity ?? '').trim()
        const lowerEntity = entity.toLowerCase()
        if (!lowerEntity) continue
        const matched = sanitizedBreakdown.find((item) =>
          String(item.name ?? '').toLowerCase().includes(lowerEntity)
        )
        if (!matched) continue
        personalContraindications.push({
          ingredient: String(matched.name ?? entity),
          user_condition: `Catatan ${mem.memory_type}: ${entity}`,
          warning: mem.clinical_fact || `Terdapat catatan sensitivitas terhadap ${entity}.`,
          clinical_advice: 'Pertimbangkan uji tempel di area kecil atau hindari produk yang memuat bahan ini.',
        })
      }
    }

    // Invariant 6: deterministic condition rules check against current user profile
    const conditionFlags = deriveConditionFlags(skinType, skinConcerns)
    const ingredientCategories: string[] = []
    collectIngredientCategories(lowerNames.join(' '), ingredientCategories)
    if (conditionFlags.length > 0 && ingredientCategories.length > 0) {
      const { data: matchedRules, error: rulesErr } = await supabaseService.rpc('match_clinical_condition_rules', {
        p_condition_flags: conditionFlags,
        p_ingredient_categories: Array.from(new Set(ingredientCategories)),
      })
      if (rulesErr) {
        console.warn('[invoke-ai] Formula cache condition rules RPC error, failing closed:', rulesErr)
        return {}
      }
      if (Array.isArray(matchedRules)) {
        for (const rule of matchedRules.slice(0, 4)) {
          personalContraindications.push({
            ingredient: String(rule.ingredient_category ?? 'Bahan Aktif'),
            user_condition: String(rule.risk_title ?? 'Profil Kulit Saat Ini'),
            warning: String(rule.clinical_rationale ?? 'Perlu perhatian sesuai profil kulitmu.'),
            clinical_advice: String(rule.safe_alternative ?? 'Gunakan bertahap dan amati respons kulit.'),
          })
        }
      }
    }

    const draftPayload: IngredientScanParsed & Record<string, unknown> = {
      is_valid_skincare: true,
      is_readable: true,
      product_name: cached.product_name,
      brand: cached.brand ?? null,
      category: cached.category ?? null,
      extracted_raw_text: sanitizedBreakdown.map((item) => item.name).filter(Boolean).join(', '),
      clinical_summary: 'Formula ditemukan di Katalog Terverifikasi Skincluv dan disesuaikan ulang dengan profil kulit serta catatan preferensimu.',
      overall_recommendation:
        personalContraindications.length > 0
          ? 'Terdapat catatan kecocokan personal untuk profil kulitmu. Periksa daftar perhatian sebelum pemakaian rutin.'
          : 'Hasil evaluasi komposisi siap dijadikan panduan perawatan harian. Tetap lakukan uji tempel untuk produk baru.',
      safety_score: cached.overall_safety_score ?? 85,
      ingredients_breakdown: sanitizedBreakdown,
      layering_guide: { best_combos: [], danger_combos: dangerCombos },
      personal_contraindications: personalContraindications,
    }

    const postRes = await postProcessIngredientScan({
      supabaseService,
      rawContent: JSON.stringify(draftPayload),
      verifiedInteractions,
      interactionsLoaded,
    })

    scheduleBackground(
      Promise.resolve(
        supabaseService.rpc('record_formula_cache_hit', {
          p_formula_id: cached.id,
          p_tokens_saved: ESTIMATED_FORMULA_CACHE_TOKENS_SAVED,
        })
      ).then(({ error }) => {
        if (error) console.warn('[invoke-ai] Formula cache hit RPC warning:', error)
      })
    )

    scheduleBackground(
      dispatchMarketCorrelations(
        supabaseService,
        extractIngredientScanCorrelations({ parsed: postRes.parsedScan, skinType, skinConcerns })
      )
    )

    const { data: cacheLog, error: logErr } = await supabaseService
      .from('ai_request_logs')
      .insert({
        user_id: userId,
        feature_id: feature.id,
        prompt_version_id: prompt.id,
        model_config_id: model.id,
        provider_id: model.provider,
        input_summary: 'Formula semantic cache hit',
        output_summary: `Loaded verified formula ${cached.product_name}`.slice(0, 300),
        raw_output: { cache_hit: true, formula_id: cached.id, operation_reference: operationRef },
        tokens_used: 0,
        input_tokens: 0,
        output_tokens: 0,
        latency_ms: Date.now() - startTime,
        cost_usd: 0,
        status: 'success',
      })
      .select('id')
      .maybeSingle()

    if (logErr) console.warn('[invoke-ai] Formula cache hit log warning:', logErr)

    return {
      cachedResponse: jsonResponse(
        req,
        {
          success: true,
          cached: true,
          formula_id: cached.id,
          log_id: cacheLog?.id ?? null,
          deduct_mode: 'cache',
          credits_deducted: 0,
          tokens_used: 0,
          content: postRes.finalContent,
        },
        200
      ),
    }
  } catch (err) {
    console.warn('[invoke-ai] Formula semantic cache lookup skipped:', err)
    return {}
  }
}
