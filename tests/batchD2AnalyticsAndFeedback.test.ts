import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../supabase/functions/_shared/cors.ts', () => ({
  getCorsHeaders: () => ({ 'Access-Control-Allow-Origin': 'https://skincluv.com' }),
  handleCors: () => null,
  resolveSafeWebOrigin: () => 'https://skincluv.com',
}))

import {
  computeFormulaHash,
  dispatchFacePostScanAnalytics,
  dispatchIngredientPostScanAnalytics,
  extractFaceScanCorrelations,
  extractIngredientScanCorrelations,
  hasPiiPattern,
  isGenericPlaceholderProductName,
  normalizeMarketConcern,
  normalizeMarketSkinType,
  parseIngredientNamesFromText,
} from '../supabase/functions/invoke-ai/analyticsTracking'
import {
  ESTIMATED_FORMULA_CACHE_TOKENS_SAVED,
  resolveFormulaSemanticCacheHit,
} from '../supabase/functions/invoke-ai/formulaCache'
import { extractBotReplyPayload, sanitizeFeedbackRating, sanitizeUuid } from '@/pages/app/chatbotTypes'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readFile = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

const VALID_UUID = '11111111-2222-4333-8444-555555555555'

function createFormulaCacheMockSupabase(options: {
  cachedFormula: Record<string, unknown> | null
  memoryConsent: boolean
  memories?: Array<{ memory_type: string; entity: string; clinical_fact: string }>
  skinProfile?: { skin_type: string; skin_concerns: string[] } | null
  interactions?: Array<Record<string, unknown>>
  matchedRules?: Array<Record<string, unknown>>
  matchedRulesError?: { message: string } | null
  rpcCalls?: Array<{ fn: string; args: Record<string, unknown> }>
  insertedLogs?: Array<Record<string, unknown>>
  fromCalls?: string[]
}) {
  const rpcCalls = options.rpcCalls ?? []
  const insertedLogs = options.insertedLogs ?? []
  const fromCalls = options.fromCalls ?? []

  return {
    rpcCalls,
    insertedLogs,
    fromCalls,
    from(table: string) {
      fromCalls.push(table)
      const chain = {
        select() { return chain },
        eq() { return chain },
        order() { return chain },
        limit() {
          if (table === 'user_clinical_memories') return Promise.resolve({ data: options.memories ?? [], error: null })
          if (table === 'ingredient_interactions') return Promise.resolve({ data: options.interactions ?? [], error: null })
          if (table === 'skincare_ingredients') return Promise.resolve({ data: [], error: null })
          return Promise.resolve({ data: [], error: null })
        },
        maybeSingle() {
          if (table === 'skincare_product_formulas') return Promise.resolve({ data: options.cachedFormula, error: null })
          if (table === 'skin_profiles') return Promise.resolve({ data: options.skinProfile ?? null, error: null })
          if (table === 'profiles') return Promise.resolve({ data: { chatbot_memory_consent: options.memoryConsent }, error: null })
          if (table === 'ai_request_logs') return Promise.resolve({ data: { id: VALID_UUID }, error: null })
          return Promise.resolve({ data: null, error: null })
        },
        insert(payload: Record<string, unknown>) {
          insertedLogs.push(payload)
          return {
            select() {
              return { maybeSingle: () => Promise.resolve({ data: { id: VALID_UUID }, error: null }) }
            },
          }
        },
      }
      return chain
    },
    rpc(fn: string, args: Record<string, unknown>) {
      rpcCalls.push({ fn, args })
      if (fn === 'match_clinical_condition_rules') {
        if (options.matchedRulesError) {
          return Promise.resolve({ data: null, error: options.matchedRulesError })
        }
        return Promise.resolve({ data: options.matchedRules ?? [], error: null })
      }
      return Promise.resolve({ data: null, error: null })
    },
  }
}

describe('Batch D-2 Analytics Producers, Formula Cache & AI Feedback', () => {
  it('mem-parsing teks komposisi dan menghasilkan hash formula deterministik (parity ingest)', () => {
    const parsedA = parseIngredientNamesFromText(
      'Komposisi: Aqua, Niacinamide; Glycerin\nNiacinamide • Zinc PCA.'
    )
    const parsedB = parseIngredientNamesFromText('Ingredients: Zinc PCA, Glycerin, Niacinamide, Aqua')

    expect(parsedA).toEqual(['Aqua', 'Niacinamide', 'Glycerin', 'Zinc PCA'])
    expect(computeFormulaHash(parsedA)).toBe(computeFormulaHash(parsedB))
    expect(computeFormulaHash(parsedA)).toBe('aqua|glycerin|niacinamide|zinc pca')

    expect(parseIngredientNamesFromText('Aqua')).toEqual([])
    expect(parseIngredientNamesFromText('https://evil.test, user@mail.com, {bad}, Aqua')).toEqual([])
  })

  it('menormalisasi tipe kulit & keluhan ke allowlist zero-PII dan menolak input berisiko', () => {
    expect(normalizeMarketSkinType('oily')).toBe('Berminyak')
    expect(normalizeMarketSkinType('Kering')).toBe('Kering')
    expect(normalizeMarketSkinType('combination')).toBe('Kombinasi')
    expect(normalizeMarketSkinType('sensitive')).toBe('Sensitif')
    expect(normalizeMarketSkinType('unknown')).toBe('all')

    expect(normalizeMarketConcern('Jerawat & Beruntusan')).toBe('Jerawat')
    expect(normalizeMarketConcern('Flek Hitam & Noda Bekas Jerawat')).toBe('Flek Hitam')
    expect(normalizeMarketConcern('Kemerahan & Skin Barrier Rusak')).toBe('Skin Barrier Rusak')
    expect(normalizeMarketConcern('nama@example.com')).toBeNull()
    expect(normalizeMarketConcern('hubungi 081234567890')).toBeNull()
    expect(normalizeMarketConcern('https://skincluv.com/rahasia')).toBeNull()
    expect(normalizeMarketConcern('a'.repeat(65))).toBeNull()
    expect(normalizeMarketConcern('keluhan bebas tak dikenal')).toBeNull()

    expect(isGenericPlaceholderProductName('Formula Skincare Terdeteksi')).toBe(true)
    expect(isGenericPlaceholderProductName('Produk Skincare')).toBe(true)
    expect(isGenericPlaceholderProductName('Skintific 5X Ceramide')).toBe(false)
  })

  it('mengekstrak korelasi ingredient_scan dan face_scan dengan guard validitas & batas jumlah', () => {
    expect(
      extractIngredientScanCorrelations({
        parsed: { is_valid_skincare: false, product_name: 'Serum A' },
        skinConcerns: ['Jerawat'],
      })
    ).toEqual([])
    expect(
      extractIngredientScanCorrelations({
        parsed: { is_valid_skincare: true, product_name: 'Formula Skincare Terdeteksi' },
        skinConcerns: ['Jerawat'],
      })
    ).toEqual([])

    const ingCorr = extractIngredientScanCorrelations({
      parsed: {
        is_valid_skincare: true,
        product_name: 'Calm Barrier Serum',
        brand: 'SkinLab',
        ingredients_breakdown: [
          { name: 'Aqua' },
          { name: 'Ceramide NP', is_hero_active: true },
          { name: 'Niacinamide', is_hero_active: true },
        ],
      },
      skinType: 'oily',
      skinConcerns: ['Jerawat & Beruntusan', 'Komedo & Pori Tersumbat', 'Kulit Kusam', 'Tekstur Kasar'],
    })
    expect(ingCorr).toHaveLength(3)
    expect(ingCorr[0]).toMatchObject({
      p_source_feature: 'ingredient_scan',
      p_skin_type: 'Berminyak',
      p_skin_concern: 'Jerawat',
      p_product_name: 'Calm Barrier Serum',
    })
    expect(ingCorr[0].p_ingredients.slice(0, 2)).toEqual(['Ceramide NP', 'Niacinamide'])

    expect(
      extractFaceScanCorrelations({
        parsed: { is_valid_face: false, product_recommendations: [] },
      })
    ).toEqual([])

    const faceCorr = extractFaceScanCorrelations({
      parsed: {
        is_valid_face: true,
        skin_type: 'sensitive',
        skin_concerns: ['Kemerahan & Skin Barrier Rusak'],
        product_recommendations: [
          { product_name: 'Ceramide NP', category: 'Bahan Utama', match_score: null, why_recommended: 'x', is_ingredient_recommendation: true },
          { product_name: 'Soothing Relief Gel', brand: 'CalmCo', category: 'Moisturizer', match_score: 90, key_ingredients: ['Centella Asiatica'], why_recommended: 'y' },
        ],
      },
    })
    expect(faceCorr).toHaveLength(1)
    expect(faceCorr[0]).toMatchObject({
      p_source_feature: 'face_scan',
      p_skin_type: 'Sensitif',
      p_skin_concern: 'Skin Barrier Rusak',
      p_product_name: 'Soothing Relief Gel',
    })
  })

  it('dispatch post-scan analytics memanggil RPC kanonikal dan menelan error tanpa crash', async () => {
    const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = []
    const failingSupabase = {
      rpc(fn: string, args: Record<string, unknown>) {
        rpcCalls.push({ fn, args })
        return Promise.reject(new Error('DB transient error'))
      },
    }

    await expect(
      dispatchIngredientPostScanAnalytics({
        supabaseService: failingSupabase,
        parsedIng: {
          is_valid_skincare: true,
          product_name: 'Gentle Hydrating Toner',
          brand: 'BrandX',
          safety_score: 92,
          ingredients_breakdown: [{ name: 'Aqua' }, { name: 'Glycerin' }],
        },
        skinType: 'dry',
        skinConcerns: ['Dehidrasi'],
        enrichMeta: {
          userId: VALID_UUID,
          featureId: VALID_UUID,
          promptVersionId: VALID_UUID,
          modelConfigId: VALID_UUID,
        },
        onEnrich: () => Promise.reject(new Error('enrich fail')),
      })
    ).resolves.toBeUndefined()

    expect(rpcCalls.map((c) => c.fn)).toEqual([
      'ingest_ingredient_scan_knowledge',
      'record_market_correlation',
    ])

    await expect(
      dispatchFacePostScanAnalytics({
        supabaseService: failingSupabase,
        parsedFace: {
          is_valid_face: true,
          skin_type: 'oily',
          skin_concerns: ['Jerawat'],
          product_recommendations: [
            { product_name: 'BHA Serum 2%', category: 'Serum', match_score: 88, why_recommended: 'ok' },
          ],
        },
      })
    ).resolves.toBeUndefined()
    expect(rpcCalls[2]?.fn).toBe('record_market_correlation')
  })

  it('formulaCache memanggil record_formula_cache_hit, membuang personal basi, & fail-closed UU PDP consent', async () => {
    const cachedFormula = {
      id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      product_name: 'Hydra Calm Gel',
      brand: 'LabID',
      category: 'Moisturizer',
      ingredients_breakdown: [
        { name: 'Aqua', badge: 'aman', personal: { ok: false, text: 'RAHASIA_USER_A' } },
        { name: 'Fragrance', badge: 'hati', personal: { ok: false, text: 'RAHASIA_USER_A' } },
        { name: 'Retinol', badge: 'hati' },
      ],
      overall_safety_score: 80,
      is_verified: true,
    }

    const baseArgs = {
      req: new Request('https://skincluv.com/functions/v1/invoke-ai', { method: 'POST' }),
      userId: VALID_UUID,
      feature: { id: VALID_UUID, slug: 'ingredient_scan', is_active: true, credit_cost: 3 },
      prompt: { id: VALID_UUID, system_prompt: '', user_prompt: null },
      model: { id: VALID_UUID, provider: 'google', model_name: 'gemini-3.5-flash', api_key_secret: 'k', parameters: null },
      inputContext: { ingredient_text: 'Retinol, Aqua, Fragrance' },
      forceReanalysis: false,
      operationRef: 'op-1',
    }

    const noConsentSb = createFormulaCacheMockSupabase({
      cachedFormula,
      memoryConsent: false,
      memories: [{ memory_type: 'allergy', entity: 'Fragrance', clinical_fact: 'Gatal di pipi' }],
      skinProfile: { skin_type: 'sensitive', skin_concerns: ['Kemerahan & Skin Barrier Rusak'] },
      matchedRules: [
        {
          ingredient_category: 'Retinoid',
          risk_title: 'Kontraindikasi: Barrier vs Retinoid',
          clinical_rationale: 'Tunda retinoid sementara.',
          safe_alternative: 'Gunakan Ceramide.',
        },
      ],
    })

    const noConsentHit = await resolveFormulaSemanticCacheHit({ ...baseArgs, supabaseService: noConsentSb })
    expect(noConsentHit.cachedResponse).toBeDefined()
    const noConsentJson = await noConsentHit.cachedResponse!.json()
    expect(noConsentJson).toMatchObject({
      success: true,
      cached: true,
      deduct_mode: 'cache',
      tokens_used: 0,
      log_id: VALID_UUID,
    })
    expect(noConsentJson.content).not.toContain('RAHASIA_USER_A')
    expect(noConsentJson.content).not.toContain('Gatal di pipi')
    expect(noConsentJson.content).toContain('Kontraindikasi: Barrier vs Retinoid')
    // P2-04: when chatbot_memory_consent is false, user_clinical_memories must not be queried at all
    expect(noConsentSb.fromCalls).not.toContain('user_clinical_memories')

    const cacheRpc = noConsentSb.rpcCalls.find((c) => c.fn === 'record_formula_cache_hit')
    expect(cacheRpc?.args).toEqual({
      p_formula_id: cachedFormula.id,
      p_tokens_saved: ESTIMATED_FORMULA_CACHE_TOKENS_SAVED,
    })

    const withConsentSb = createFormulaCacheMockSupabase({
      cachedFormula,
      memoryConsent: true,
      memories: [{ memory_type: 'allergy', entity: 'Fragrance', clinical_fact: 'Gatal di pipi' }],
    })
    const withConsentHit = await resolveFormulaSemanticCacheHit({ ...baseArgs, supabaseService: withConsentSb })
    const withConsentJson = await withConsentHit.cachedResponse!.json()
    expect(withConsentJson.content).toContain('Gatal di pipi')
    expect(withConsentSb.fromCalls).toContain('user_clinical_memories')

    const skipForce = await resolveFormulaSemanticCacheHit({ ...baseArgs, forceReanalysis: true, supabaseService: noConsentSb })
    expect(skipForce.cachedResponse).toBeUndefined()
    const skipImg = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { image_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', ingredient_text: 'Aqua, Retinol' },
      supabaseService: noConsentSb,
    })
    expect(skipImg.cachedResponse).toBeUndefined()
    const skipShort = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua' },
      supabaseService: noConsentSb,
    })
    expect(skipShort.cachedResponse).toBeUndefined()
  })

  it('memvalidasi UUID log_id dan kontrak static wiring Skinsistant feedback tanpa hex hardcoded', () => {
    expect(sanitizeUuid(VALID_UUID)).toBe(VALID_UUID)
    expect(sanitizeUuid('not-a-uuid')).toBeUndefined()
    expect(sanitizeUuid(`${VALID_UUID}; DROP TABLE ai_feedback;`)).toBeUndefined()
    expect(sanitizeFeedbackRating(1)).toBe(1)
    expect(sanitizeFeedbackRating(-1)).toBe(-1)
    expect(sanitizeFeedbackRating(0)).toBe(0)
    expect(sanitizeFeedbackRating(5)).toBeUndefined()

    const validReply = extractBotReplyPayload({ content: 'Halo!', log_id: VALID_UUID })
    expect(validReply.metadata.log_id).toBe(VALID_UUID)

    const badReply = extractBotReplyPayload({ content: 'Halo!', log_id: 'bad-id-123' })
    expect(badReply.metadata.log_id).toBeUndefined()

    expect(readFile('supabase/functions/invoke-ai/chatStreamExecution.ts')).toContain('log_id: insertedMainLog?.id ?? null')
    expect(readFile('supabase/functions/invoke-ai/index.ts')).toContain('log_id: aiRun.mainLogId ?? null')

    const feedbackBar = readFile('src/components/chat/ChatFeedbackBar.tsx')
    expect(feedbackBar).toContain('submitAiFeedbackRpc')
    expect(feedbackBar).toContain('aria-pressed')
    expect(feedbackBar).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/i)
    expect(feedbackBar).toContain('border-brand-line')
    expect(feedbackBar).toContain('bg-brand-soft')
    expect(feedbackBar).toContain('border-destructive/35')
    expect(feedbackBar).toContain('bg-danger-soft')
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/styles/cluv/components/chat.css'))).toBe(false)
  })

  it('P1-01 buildDangerCombos hanya memicu Retinol + AHA bila KEDUA bahan ada dalam formula cache', async () => {
    const interactions = [
      {
        ingredient_a: 'Retinol',
        ingredient_b: 'AHA',
        severity: 'high',
        risk_title: 'Risiko iritasi Retinol + AHA',
        risk_description: 'Potensi iritasi barrier berlebih.',
        clinical_action: 'Pisahkan malam pemakaian.',
        bpom_warning: null,
      },
    ]

    const baseArgs = {
      req: new Request('https://skincluv.com/functions/v1/invoke-ai', { method: 'POST' }),
      userId: VALID_UUID,
      feature: { id: VALID_UUID, slug: 'ingredient_scan', is_active: true, credit_cost: 3 },
      prompt: { id: VALID_UUID, system_prompt: '', user_prompt: null },
      model: { id: VALID_UUID, provider: 'google', model_name: 'gemini-3.5-flash', api_key_secret: 'k', parameters: null },
      forceReanalysis: false,
      operationRef: 'op-p1-01',
    }

    const retinolOnlySb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '22222222-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Night Retinol Serum',
        brand: 'LabID',
        category: 'Serum',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'Retinol', badge: 'hati' },
        ],
        overall_safety_score: 82,
        is_verified: true,
      },
      memoryConsent: false,
      interactions,
    })

    const retinolOnlyRes = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua, Retinol' },
      supabaseService: retinolOnlySb,
    })
    expect(retinolOnlyRes.cachedResponse).toBeDefined()
    const retinolOnlyParsed = JSON.parse((await retinolOnlyRes.cachedResponse!.json()).content)
    expect(retinolOnlyParsed.layering_guide.danger_combos).toEqual([])

    const ahaOnlySb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '33333333-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Gentle Exfoliating Toner',
        brand: 'LabID',
        category: 'Toner',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'AHA', badge: 'hati' },
        ],
        overall_safety_score: 84,
        is_verified: true,
      },
      memoryConsent: false,
      interactions,
    })

    const ahaOnlyRes = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua, AHA' },
      supabaseService: ahaOnlySb,
    })
    expect(ahaOnlyRes.cachedResponse).toBeDefined()
    const ahaOnlyParsed = JSON.parse((await ahaOnlyRes.cachedResponse!.json()).content)
    expect(ahaOnlyParsed.layering_guide.danger_combos).toEqual([])

    const bothSb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '44444444-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Dual Active Night Treatment',
        brand: 'LabID',
        category: 'Serum',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'Retinol', badge: 'hati' },
          { name: 'AHA', badge: 'hati' },
        ],
        overall_safety_score: 70,
        is_verified: true,
      },
      memoryConsent: false,
      interactions,
    })

    const bothRes = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua, Retinol, AHA' },
      supabaseService: bothSb,
    })
    expect(bothRes.cachedResponse).toBeDefined()
    const bothParsed = JSON.parse((await bothRes.cachedResponse!.json()).content)
    expect(bothParsed.layering_guide.danger_combos).toEqual([
      {
        pair: 'Retinol + AHA',
        warning: 'Risiko iritasi Retinol + AHA',
        clinical_action: 'Pisahkan malam pemakaian.',
        severity: 'high',
      },
    ])
  })

  it('P1-02 formulaCache melewati input >30 bahan (BVA 30 vs 31) dan kolisi hash yang set bahannya tidak identik 1:1', async () => {
    const baseArgs = {
      req: new Request('https://skincluv.com/functions/v1/invoke-ai', { method: 'POST' }),
      userId: VALID_UUID,
      feature: { id: VALID_UUID, slug: 'ingredient_scan', is_active: true, credit_cost: 3 },
      prompt: { id: VALID_UUID, system_prompt: '', user_prompt: null },
      model: { id: VALID_UUID, provider: 'google', model_name: 'gemini-3.5-flash', api_key_secret: 'k', parameters: null },
      forceReanalysis: false,
      operationRef: 'op-p1-02',
    }

    const thirtyNames = Array.from({ length: 30 }, (_, i) => `Compound${String(i + 1).padStart(2, '0')}`)
    const thirtyOneNames = [...thirtyNames, 'Tretinoin']
    const cached30 = {
      id: '55555555-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      product_name: 'Long Formula',
      brand: 'LabID',
      category: 'Cream',
      ingredients_breakdown: thirtyNames.map((name) => ({ name, badge: 'aman' })),
      overall_safety_score: 88,
      is_verified: true,
    }

    // N+1 = 31 ingredients -> must skip cache completely without querying formula table or recording hit
    const over30Sb = createFormulaCacheMockSupabase({ cachedFormula: cached30, memoryConsent: false })
    const over30Res = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: thirtyOneNames.join(', ') },
      supabaseService: over30Sb,
    })
    expect(over30Res.cachedResponse).toBeUndefined()
    expect(over30Sb.fromCalls).not.toContain('skincare_product_formulas')
    expect(over30Sb.rpcCalls.some((c) => c.fn === 'record_formula_cache_hit')).toBe(false)

    // N = 30 exact match -> cache hit allowed
    const exact30Sb = createFormulaCacheMockSupabase({ cachedFormula: cached30, memoryConsent: false })
    const exact30Res = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: thirtyNames.join(', ') },
      supabaseService: exact30Sb,
    })
    expect(exact30Res.cachedResponse).toBeDefined()
    expect((await exact30Res.cachedResponse!.json()).cached).toBe(true)

    // Hash collision: extra ingredient in cached breakdown
    const extraCachedSb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '66666666-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Colliding Formula Extra',
        brand: 'LabID',
        category: 'Serum',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'Niacinamide', badge: 'aman' },
          { name: 'Glycerin', badge: 'aman' },
          { name: 'Tretinoin', badge: 'hindari' },
        ],
        overall_safety_score: 40,
        is_verified: true,
      },
      memoryConsent: false,
    })
    const extraCachedRes = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua, Niacinamide, Glycerin' },
      supabaseService: extraCachedSb,
    })
    expect(extraCachedRes.cachedResponse).toBeUndefined()
    expect(extraCachedSb.rpcCalls.some((c) => c.fn === 'record_formula_cache_hit')).toBe(false)

    // Hash collision: swapped ingredient of same length
    const swappedCachedSb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '77777777-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Colliding Formula Swap',
        brand: 'LabID',
        category: 'Serum',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'Niacinamide', badge: 'aman' },
          { name: 'Salicylic Acid', badge: 'hati' },
        ],
        overall_safety_score: 76,
        is_verified: true,
      },
      memoryConsent: false,
    })
    const swappedCachedRes = await resolveFormulaSemanticCacheHit({
      ...baseArgs,
      inputContext: { ingredient_text: 'Aqua, Niacinamide, Glycerin' },
      supabaseService: swappedCachedSb,
    })
    expect(swappedCachedRes.cachedResponse).toBeUndefined()
    expect(swappedCachedSb.rpcCalls.some((c) => c.fn === 'record_formula_cache_hit')).toBe(false)
  })

  it('P1-05 formulaCache fail-closed saat RPC match_clinical_condition_rules mengembalikan error', async () => {
    const failingRulesSb = createFormulaCacheMockSupabase({
      cachedFormula: {
        id: '88888888-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        product_name: 'Retinol Recovery Cream',
        brand: 'LabID',
        category: 'Cream',
        ingredients_breakdown: [
          { name: 'Aqua', badge: 'aman' },
          { name: 'Retinol', badge: 'hati' },
        ],
        overall_safety_score: 80,
        is_verified: true,
      },
      memoryConsent: false,
      skinProfile: { skin_type: 'sensitive', skin_concerns: ['Kemerahan & Skin Barrier Rusak'] },
      matchedRulesError: { message: 'rpc down' },
    })

    const res = await resolveFormulaSemanticCacheHit({
      req: new Request('https://skincluv.com/functions/v1/invoke-ai', { method: 'POST' }),
      supabaseService: failingRulesSb,
      userId: VALID_UUID,
      feature: { id: VALID_UUID, slug: 'ingredient_scan', is_active: true, credit_cost: 3 },
      prompt: { id: VALID_UUID, system_prompt: '', user_prompt: null },
      model: { id: VALID_UUID, provider: 'google', model_name: 'gemini-3.5-flash', api_key_secret: 'k', parameters: null },
      inputContext: { ingredient_text: 'Aqua, Retinol' },
      forceReanalysis: false,
      operationRef: 'op-p1-05',
    })

    expect(res.cachedResponse).toBeUndefined()
    expect(failingRulesSb.rpcCalls.some((c) => c.fn === 'match_clinical_condition_rules')).toBe(true)
    expect(failingRulesSb.rpcCalls.some((c) => c.fn === 'record_formula_cache_hit')).toBe(false)
    expect(failingRulesSb.insertedLogs).toHaveLength(0)
  })

  it('P2-03 hasPiiPattern & correlation extractors membuang/me-null-kan email, URL, dan nomor HP', () => {
    expect(hasPiiPattern('budi@gmail.com')).toBe(true)
    expect(hasPiiPattern('https://evil.example/a')).toBe(true)
    expect(hasPiiPattern('www.evil.example')).toBe(true)
    expect(hasPiiPattern('0812-3456-7890')).toBe(true)
    expect(hasPiiPattern('+62 812 3456 7890')).toBe(true)
    expect(hasPiiPattern('081234567890')).toBe(true)
    expect(hasPiiPattern('Kode 123456')).toBe(true)
    expect(hasPiiPattern('Kode 12345')).toBe(false)
    expect(hasPiiPattern('Niacinamide 10% + Zinc 1%')).toBe(false)

    // ingredient_scan: product_name containing PII drops entire correlation
    expect(
      extractIngredientScanCorrelations({
        parsed: {
          is_valid_skincare: true,
          product_name: 'Serum Kontak budi@gmail.com',
          brand: 'BrandA',
          ingredients_breakdown: [{ name: 'Aqua' }, { name: 'Niacinamide' }],
        },
        skinConcerns: ['Jerawat'],
      })
    ).toEqual([])
    expect(
      extractIngredientScanCorrelations({
        parsed: {
          is_valid_skincare: true,
          product_name: 'Serum https://evil.test',
          ingredients_breakdown: [{ name: 'Aqua' }, { name: 'Niacinamide' }],
        },
        skinConcerns: ['Jerawat'],
      })
    ).toEqual([])
    expect(
      extractIngredientScanCorrelations({
        parsed: {
          is_valid_skincare: true,
          product_name: 'Serum 0812-3456-7890',
          ingredients_breakdown: [{ name: 'Aqua' }, { name: 'Niacinamide' }],
        },
        skinConcerns: ['Jerawat'],
      })
    ).toEqual([])

    // ingredient_scan: clean product_name keeps row, nulls PII brand/category, strips PII ingredients
    const cleanedIng = extractIngredientScanCorrelations({
      parsed: {
        is_valid_skincare: true,
        product_name: 'Clean Barrier Serum',
        brand: 'cs@brand.co.id',
        category: 'https://spam.example/serum',
        ingredients_breakdown: [
          { name: 'Niacinamide', is_hero_active: true },
          { name: '0812-3456-7890', is_hero_active: true },
          { name: 'budi@gmail.com' },
          { name: 'www.evil.test' },
          { name: 'Ceramide NP' },
        ],
      } as never,
      skinType: 'oily',
      skinConcerns: ['Jerawat'],
    })
    expect(cleanedIng).toHaveLength(1)
    expect(cleanedIng[0]).toMatchObject({
      p_product_name: 'Clean Barrier Serum',
      p_brand: null,
      p_category: null,
      p_ingredients: ['Niacinamide', 'Ceramide NP'],
    })

    // face_scan: drops product_name with PII, nulls PII brand/category, strips PII p_ingredients
    const cleanedFace = extractFaceScanCorrelations({
      parsed: {
        is_valid_face: true,
        skin_type: 'sensitive',
        skin_concerns: ['Jerawat'],
        product_recommendations: [
          {
            product_name: 'Promo +62 812 3456 7890',
            brand: 'SpamCo',
            category: 'Serum',
            match_score: 90,
            why_recommended: 'x',
          },
          {
            product_name: 'Calm Moisturizer',
            brand: 'www.brand-spam.test',
            category: '081234567890',
            match_score: 91,
            key_ingredients: ['Panthenol', 'owner@brand.com', 'https://x.test', '+62 812 3456 7890', 'Centella Asiatica'],
            why_recommended: 'y',
          },
        ],
      },
    })
    expect(cleanedFace).toHaveLength(1)
    expect(cleanedFace[0]).toMatchObject({
      p_product_name: 'Calm Moisturizer',
      p_brand: null,
      p_category: null,
      p_ingredients: ['Panthenol', 'Centella Asiatica'],
    })
  })
})
