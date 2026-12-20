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
  rpcCalls?: Array<{ fn: string; args: Record<string, unknown> }>
  insertedLogs?: Array<Record<string, unknown>>
}) {
  const rpcCalls = options.rpcCalls ?? []
  const insertedLogs = options.insertedLogs ?? []

  return {
    rpcCalls,
    insertedLogs,
    from(table: string) {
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
    expect(feedbackBar).not.toMatch(/#[0-9a-fA-F]{3,8}/)

    const chatCss = readFile('src/styles/cluv/components/chat.css')
    const feedbackBlock = chatCss.slice(chatCss.indexOf('/* AI Response Meta Row & Feedback Controls */'))
    expect(feedbackBlock.length).toBeGreaterThan(50)
    expect(feedbackBlock).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(/)
  })
})
