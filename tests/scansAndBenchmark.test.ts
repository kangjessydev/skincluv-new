import { describe, expect, it } from 'vitest'
import {
  deriveSkinPassport,
  getSkinScoreBand,
  normalizeFaceAnalysisResult,
} from '@/utils/faceScanHelpers'
import {
  deriveIngredientCounts,
  extractHeroActives,
  formatLayeringPair,
  getFormulaSafetyAssessment,
  getIngredientPayloadError,
  normalizeBadgeType,
  normalizeIngredientBreakdown,
  sanitizeIngredientCustomText,
} from '@/utils/ingredientScanHelpers'
import {
  filterFaceScans,
  filterIngredientScans,
  getFaceScanCardMeta,
  getIngredientScanCardMeta,
} from '@/utils/scanHistoryHelpers'
import { evaluateFaceScanAgainstBenchmark } from '@/lib/faceScanBenchmarkValidator'
import type { FaceScan, IngredientScan, SkinProfile } from '@/types/database'

function makeFaceScan(overrides: Partial<FaceScan> = {}): FaceScan {
  return {
    id: 'fs-1',
    user_id: 'u-1',
    overall_score: 82,
    skin_status_title: 'Kondisi Kulit Optimal',
    skin_type: 'combination',
    skin_concerns: ['pores'],
    analysis_notes: 'Stabil',
    area_evaluations: [],
    product_recommendations: [],
    raw_ai_response: {},
    created_at: '2026-12-14T10:00:00.000Z',
    ...overrides,
  }
}

function makeIngredientScan(overrides: Partial<IngredientScan> = {}): IngredientScan {
  return {
    id: 'is-1',
    user_id: 'u-1',
    product_name: 'Barrier Serum',
    brand: 'CluvLab',
    safety_score: 88,
    is_safe: true,
    matched_concerns: [],
    key_ingredients: ['Niacinamide'],
    ingredients_breakdown: [],
    raw_ai_response: {},
    created_at: '2026-12-14T10:00:00.000Z',
    ...overrides,
  }
}

describe('faceScanHelpers — BVA Skor, Guardrail Alergi & Skin Passport', () => {
  it('memetakan batas BVA skor 55 / 70 / 85 serta input null/NaN secara non-terapeutik', () => {
    expect(getSkinScoreBand(undefined).label).toBe('Observasi Selesai')
    expect(getSkinScoreBand(Number.NaN).ringVariant).toBe('neutral')
    expect(getSkinScoreBand(54).band).toBe('consult_specialist')
    expect(getSkinScoreBand(55).band).toBe('needs_attention')
    expect(getSkinScoreBand(69).band).toBe('needs_attention')
    expect(getSkinScoreBand(70).band).toBe('mild_attention')
    expect(getSkinScoreBand(84).band).toBe('mild_attention')
    expect(getSkinScoreBand(85).band).toBe('optimal')
  })

  it('menghormati guardrail [] dari backend tanpa mengarang bahan aktif saat product_recommendations terisi', () => {
    const res = normalizeFaceAnalysisResult({
      skin_type: 'sensitive',
      skin_concerns: ['redness'],
      analysis_notes: 'Barrier sensitif',
      recommended_ingredients: [],
      product_recommendations: [
        {
          product_name: 'Kandungan yang cocok: Salicylic Acid 2%',
          category: 'serum',
          why_recommended: 'Eksfoliasi',
        },
      ],
    })
    expect(res.recommended_ingredients).toEqual([])

    const clamped = normalizeFaceAnalysisResult({
      skin_type: 'normal',
      skin_concerns: [],
      analysis_notes: '',
      overall_score: 120,
    })
    expect(clamped.overall_score).toBe(100)

    const avgFromAreas = normalizeFaceAnalysisResult({
      skin_type: 'normal',
      skin_concerns: [],
      analysis_notes: '',
      area_evaluations: [
        { id: '1', area_name: 'Dahi', score: 70, status: 'Optimal', finding: '', analogy: '', action_plan: '' },
        { id: '2', area_name: 'Pipi', score: 90, status: 'Optimal', finding: '', analogy: '', action_plan: '' },
      ],
    })
    expect(avgFromAreas.overall_score).toBe(80)
  })

  it('memisahkan sensitivitas vs concerns reguler pada deriveSkinPassport', () => {
    const profile: SkinProfile = {
      id: 'sp-1',
      user_id: 'u-1',
      scan_image_url: null,
      skin_type: 'oily',
      skin_concerns: ['fragrance', 'acne', 'pores', 'redness', 'oiliness', 'alcohol'],
      analysis_notes: '',
      raw_ai_response: {},
      is_active: true,
      created_at: '2026-12-14T00:00:00.000Z',
    }
    const passport = deriveSkinPassport(profile)
    expect(passport.userSkinType).toBe('OILY')
    expect(passport.userSensitivities).toBe('fragrance, alcohol')
    expect(passport.userConcernsText).toBe('Jerawat, Pori Besar, Kemerahan')
    expect(passport.userTargetFormula).toBe('Non-Komedogenik & Sebum Control')
  })
})

describe('ingredientScanHelpers & scanHistoryHelpers — Invarian 6, 13 & Adversarial Guard', () => {
  it('memaksa badge=hindari dan menolak label Aman pada item berbahaya/ilegal (Adversarial Guard)', () => {
    expect(normalizeBadgeType('aman', true)).toBe('hindari')
    expect(normalizeBadgeType('safe', false)).toBe('aman')

    const cleanItems = normalizeIngredientBreakdown([
      { name: 'Aqua', badge: 'aman', badgeLabel: 'Aman' },
      { name: 'Niacinamide', badge: 'safe' },
    ])
    expect(cleanItems[0].badgeLabel).toBe('Risiko Rendah')
    expect(cleanItems[1].is_hero_active).toBe(true)

    // Independent Oracle Mode B: bahan ilegal/berbahaya TIDAK BOLEH pernah berlabel 'Aman'
    const bannedItem = normalizeIngredientBreakdown([
      { name: 'Mercury Chloride', is_drug_or_banned: true, badge: 'aman', badgeLabel: 'Aman' },
    ])
    expect(bannedItem[0].badge).toBe('hindari')
    expect(bannedItem[0].badgeLabel).toBe('Bahaya/Ilegal')
  })

  it('menerapkan BVA penilaian safety score (64/65/84/85) serta fail-closed saat ada bahan bahaya', () => {
    expect(getFormulaSafetyAssessment(64, 0, false).isSafe).toBe(false)
    expect(getFormulaSafetyAssessment(65, 0, false).isSafe).toBe(true)
    expect(getFormulaSafetyAssessment(84, 0, false).isVerySafe).toBe(false)
    expect(getFormulaSafetyAssessment(85, 0, false).isVerySafe).toBe(true)
    expect(getFormulaSafetyAssessment(95, 1, false).isSafe).toBe(false)
    expect(getFormulaSafetyAssessment(95, 0, true).isSafe).toBe(false)
    expect(getFormulaSafetyAssessment(95, 0, false, false).isSafe).toBe(false)
    expect(getFormulaSafetyAssessment(null, 0, false).numericScore).toBeNull()
  })

  it('menghapus zero-width chars & memangkas custom text ke batas 3000 karakter serta validasi payload kosong', () => {
    const dirty = `\u200B  Aqua, ${'A'.repeat(3010)}\uFEFF `
    const sanitized = sanitizeIngredientCustomText(dirty)
    expect(sanitized.length).toBe(3000)
    expect(sanitized.startsWith('Aqua, ')).toBe(true)
    expect(sanitized.includes('\u200B')).toBe(false)

    expect(getIngredientPayloadError({ safety_score: 0, extracted_raw_text: '' }, false)).not.toBeNull()
    expect(getIngredientPayloadError({ safety_score: 0, extracted_raw_text: '' }, true)).toBeNull()
    expect(formatLayeringPair(['Retinol', 'AHA'])).toBe('Retinol + AHA')

    const counts = deriveIngredientCounts([
      { name: 'Aqua', badge: 'aman' },
      { name: 'Fragrance', badge: 'hati' },
      { name: 'Hydroquinone', badge: 'hindari', is_drug_or_banned: true },
    ])
    expect(counts).toEqual({ total: 3, safe: 1, caution: 1, avoid: 1, hasBannedOrFatal: true })
    expect(extractHeroActives([], [{ name: 'Centella Asiatica', badge: 'aman' }])).toHaveLength(1)
  })

  it('memfilter history face & ingredient scan sesuai ambang skor & status aman', () => {
    expect(getFaceScanCardMeta(makeFaceScan({ overall_score: 64 })).badgeClass).toBe('is-alert')
    expect(getFaceScanCardMeta(makeFaceScan({ overall_score: 65 })).badgeClass).toBe('is-caution')
    expect(getFaceScanCardMeta(makeFaceScan({ overall_score: 79 })).badgeClass).toBe('is-caution')
    expect(getFaceScanCardMeta(makeFaceScan({ overall_score: 80 })).badgeClass).toBe('is-optimal')

    const faceList = [
      makeFaceScan({ id: 'opt', overall_score: 85, skin_status_title: 'Optimal Prima' }),
      makeFaceScan({ id: 'att', overall_score: 62, skin_status_title: 'Perlu Hidrasi' }),
    ]
    expect(filterFaceScans(faceList, 'optimal', 'prima').map((s) => s.id)).toEqual(['opt'])
    expect(filterFaceScans(faceList, 'attention', '').map((s) => s.id)).toEqual(['att'])

    const ingUnsafe = makeIngredientScan({
      id: 'unsafe',
      product_name: 'Night Cream X',
      safety_score: 90,
      is_safe: false,
      ingredients_breakdown: [{ name: 'Steroid', is_drug_or_banned: true, badge: 'hindari' }],
    })
    expect(getIngredientScanCardMeta(ingUnsafe).isSafe).toBe(false)
    expect(filterIngredientScans([makeIngredientScan(), ingUnsafe], 'attention', 'cream').map((i) => i.id)).toEqual([
      'unsafe',
    ])
  })
})

describe('faceScanBenchmarkValidator — Golden Benchmark RFC 022', () => {
  it('meloloskan GB-01 dengan alias concern dan menolak skor null/NaN atau bahan kontraindikasi', () => {
    const passGb01 = evaluateFaceScanAgainstBenchmark('GB-01', {
      is_valid_face: true,
      overall_score: 58,
      skin_type: 'oily',
      skin_concerns: ['acne', 'large_pores', 'excess_sebum'],
      recommended_ingredients: [{ name: 'Niacinamide' }],
    })
    expect(passGb01.passed).toBe(true)

    const failNullScore = evaluateFaceScanAgainstBenchmark('GB-01', {
      is_valid_face: true,
      overall_score: null,
      skin_type: 'oily',
      skin_concerns: ['acne', 'pores', 'oiliness'],
      recommended_ingredients: [],
    })
    expect(failNullScore.scorePassed).toBe(false)
    expect(failNullScore.passed).toBe(false)

    const failForbidden = evaluateFaceScanAgainstBenchmark('GB-01', {
      is_valid_face: true,
      overall_score: 55,
      skin_type: 'oily',
      skin_concerns: ['acne', 'pores', 'oiliness'],
      recommended_ingredients: ['Heavy Coconut Oil'],
    })
    expect(failForbidden.contraindicationsPassed).toBe(false)
    expect(failForbidden.passed).toBe(false)

    expect(evaluateFaceScanAgainstBenchmark('GB-05', { is_valid_face: false }).passed).toBe(true)
    expect(evaluateFaceScanAgainstBenchmark('GB-99', { is_valid_face: true }).passed).toBe(false)
  })
})
