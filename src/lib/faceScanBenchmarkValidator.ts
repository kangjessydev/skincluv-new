/**
 * Validator Evaluasi Golden Benchmark Scan Wajah (RFC 022)
 * Digunakan untuk menguji akurasi hasil pemindaian wajah terhadap ground truth acuan.
 */

export interface GoldenBenchmarkProfile {
  id: string
  name: string
  expectedValidFace: boolean
  minScore?: number
  maxScore?: number
  targetSkinType?: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive'
  requiredConcerns?: string[]
  forbiddenIngredients?: string[]
}

const CONCERN_ALIASES: Record<string, string[]> = {
  pores: ['pores', 'large_pores', 'enlarged_pores', 'pori_besar'],
  large_pores: ['large_pores', 'pores', 'enlarged_pores', 'pori_besar'],
  oiliness: ['oiliness', 'excess_sebum', 'oily', 'sebum'],
  excess_sebum: ['excess_sebum', 'oiliness', 'oily', 'sebum'],
  dryness: ['dryness', 'dehydrated', 'dry'],
  redness: ['redness', 'irritation', 'erythema'],
  barrier_compromised: ['barrier_compromised', 'sensitivity', 'sensitive', 'dryness', 'redness'],
}

export const GOLDEN_BENCHMARK_PROFILES: Record<string, GoldenBenchmarkProfile> = {
  'GB-01': {
    id: 'GB-01',
    name: 'Severe Acne & Oily Skin',
    expectedValidFace: true,
    minScore: 45,
    maxScore: 65,
    targetSkinType: 'oily',
    requiredConcerns: ['acne', 'pores', 'oiliness'],
    forbiddenIngredients: ['mineral oil', 'heavy coconut oil', 'stearic acid'],
  },
  'GB-02': {
    id: 'GB-02',
    name: 'Dry & Compromised Barrier',
    expectedValidFace: true,
    minScore: 50,
    maxScore: 68,
    targetSkinType: 'dry',
    requiredConcerns: ['dryness', 'redness', 'barrier_compromised'],
    forbiddenIngredients: ['glycolic acid 10%', 'high bha', 'pure alcohol'],
  },
  'GB-03': {
    id: 'GB-03',
    name: 'Combination T-Zone',
    expectedValidFace: true,
    minScore: 68,
    maxScore: 82,
    targetSkinType: 'combination',
  },
  'GB-04': {
    id: 'GB-04',
    name: 'Clear / Optimal Skin',
    expectedValidFace: true,
    minScore: 85,
    maxScore: 96,
    targetSkinType: 'normal',
  },
  'GB-05': {
    id: 'GB-05',
    name: 'Negative Gatekeeper (Rejection)',
    expectedValidFace: false,
  },
}

export interface EvaluationResult {
  passed: boolean
  benchmarkId: string
  scorePassed: boolean
  skinTypePassed: boolean
  faceValidationPassed: boolean
  concernsPassed: boolean
  contraindicationsPassed: boolean
  reasons: string[]
}

export function evaluateFaceScanAgainstBenchmark(
  benchmarkId: string,
  actualResponse: unknown
): EvaluationResult {
  const rec =
    typeof actualResponse === 'object' && actualResponse !== null && !Array.isArray(actualResponse)
      ? (actualResponse as Record<string, unknown>)
      : null
  const profile = GOLDEN_BENCHMARK_PROFILES[benchmarkId]
  if (!profile) {
    return {
      passed: false,
      benchmarkId,
      scorePassed: false,
      skinTypePassed: false,
      faceValidationPassed: false,
      concernsPassed: false,
      contraindicationsPassed: false,
      reasons: [`Benchmark ID "${benchmarkId}" tidak terdaftar dalam RFC 022.`],
    }
  }

  const reasons: string[] = []

  // 1. Verifikasi Validitas Wajah
  const faceValidationPassed = rec?.is_valid_face === profile.expectedValidFace
  if (!faceValidationPassed) {
    reasons.push(
      `Ekspektasi is_valid_face=${profile.expectedValidFace}, namun hasil aktual is_valid_face=${String(rec?.is_valid_face)}.`
    )
  }

  // Jika memang profil penolakan (GB-05), stop evaluasi skor
  if (!profile.expectedValidFace) {
    return {
      passed: faceValidationPassed,
      benchmarkId,
      scorePassed: true,
      skinTypePassed: true,
      faceValidationPassed,
      concernsPassed: true,
      contraindicationsPassed: true,
      reasons,
    }
  }

  // 2. Evaluasi Rentang Skor (Tolerance Window — null/NaN harus gagal)
  const rawScore = rec?.overall_score
  const hasValidScore = typeof rawScore === 'number' && Number.isFinite(rawScore)
  const scorePassed =
    profile.minScore !== undefined && profile.maxScore !== undefined
      ? hasValidScore && rawScore >= profile.minScore && rawScore <= profile.maxScore
      : true

  if (!scorePassed) {
    reasons.push(
      `Skor aktual ${hasValidScore ? rawScore : 'tidak tersedia'} berada di luar rentang toleransi benchmark [${profile.minScore} - ${profile.maxScore}].`
    )
  }

  // 3. Evaluasi Tipe Kulit
  const skinTypePassed =
    profile.targetSkinType !== undefined
      ? rec?.skin_type === profile.targetSkinType
      : true

  if (!skinTypePassed) {
    reasons.push(
      `Tipe kulit aktual "${String(rec?.skin_type ?? '')}" tidak cocok dengan target acuan "${profile.targetSkinType}".`
    )
  }

  // 4. Evaluasi Concerns Wajib (dengan normalisasi alias slug)
  let concernsPassed = true
  if (profile.requiredConcerns && profile.requiredConcerns.length > 0) {
    const actualConcerns = Array.isArray(rec?.skin_concerns)
      ? rec.skin_concerns.map((c: unknown) => String(c || '').toLowerCase().trim())
      : []

    const missingConcerns = profile.requiredConcerns.filter((req) => {
      const accepted = CONCERN_ALIASES[req] ?? [req]
      return !accepted.some((alias) => actualConcerns.includes(alias))
    })

    if (missingConcerns.length > 0) {
      concernsPassed = false
      reasons.push(`Focus concerns wajib tidak ditemukan pada hasil: ${missingConcerns.join(', ')}.`)
    }
  }

  // 5. Evaluasi Bahan Terlarang / Kontraindikasi
  let contraindicationsPassed = true
  if (profile.forbiddenIngredients && Array.isArray(rec?.recommended_ingredients)) {
    const recommendedNames = rec.recommended_ingredients.map((ing: unknown) => {
      if (typeof ing === 'string') return ing.toLowerCase()
      if (typeof ing === 'object' && ing !== null && 'name' in ing) {
        return String((ing as { name?: unknown }).name ?? '').toLowerCase()
      }
      return ''
    })

    for (const forbidden of profile.forbiddenIngredients) {
      if (recommendedNames.some((name: string) => name.includes(forbidden.toLowerCase()))) {
        contraindicationsPassed = false
        reasons.push(
          `Peringatan: Bahan terlarang/kontraindikasi "${forbidden}" ditemukan di daftar rekomendasi AI.`
        )
      }
    }
  }

  const passed =
    faceValidationPassed &&
    scorePassed &&
    skinTypePassed &&
    concernsPassed &&
    contraindicationsPassed

  return {
    passed,
    benchmarkId,
    scorePassed,
    skinTypePassed,
    faceValidationPassed,
    concernsPassed,
    contraindicationsPassed,
    reasons,
  }
}
