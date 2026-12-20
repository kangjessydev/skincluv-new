import { describe, expect, it } from 'vitest'
import {
  ControlTagStreamFilter,
  resolveChatbotAttachments,
} from '../supabase/functions/invoke-ai/attachments.ts'
import { SKINCARE_ARTIFACTS_PROMPT } from '../supabase/functions/invoke-ai/chatbotGuidelines.ts'
import {
  buildConflictMatrixArtifact,
  parseRoutinePlanArtifact,
  resolveProductComparisonArtifact,
} from '../supabase/functions/invoke-ai/skincareArtifacts.ts'
import type { VerifiedInteractionRow } from '../supabase/functions/invoke-ai/types.ts'

describe('Skinsistant 2.0 Interactive Skincare Artifacts (Fase P1-B)', () => {
  it('menyapu ACTION/INTENT & blok [ARTIFACT:ROUTINE_PLAN] lintas chunk streaming dengan bersih', () => {
    const filter = new ControlTagStreamFilter()
    const chunks = [
      'Halo [INTENT:',
      'SHOW_CONFLICT_MATRIX]berikut jadwalnya:\n[ARTI',
      'FACT:ROUTINE_PLAN]{"title":"Rutinitas Kulit","am":["Cuci muka"],"pm":[]}',
      '[/ARTI',
      'FACT]\nSemoga cocok.[ACTION:FACE_SCAN]',
    ]
    const streamed = chunks.map((c) => filter.push(c)).join('') + filter.flush()
    expect(streamed).toBe('Halo berikut jadwalnya:\n\nSemoga cocok.')

    const brokenFilter = new ControlTagStreamFilter()
    const partialOut =
      brokenFilter.push('Teks aman [ARTIFACT:ROUTINE_PLAN]{"am":[1') + brokenFilter.flush()
    expect(partialOut).toBe('Teks aman ')
  })

  it('membangun conflict_matrix secara deterministik dari ingredient_interactions DB (Invarian 6)', () => {
    const rules: VerifiedInteractionRow[] = [
      {
        ingredient_a: 'Retinoid',
        ingredient_b: 'Exfoliant-AHA',
        severity: 'hindari',
        risk_title: 'Risiko over-eksfoliasi & iritasi barrier',
        clinical_action: 'Gunakan di malam terpisah (selang-seling).',
        bpom_warning: 'Hindari pemakaian berlapis tanpa adaptasi.',
      },
    ]

    const matched = buildConflictMatrixArtifact(
      rules,
      'Bolehkah retinol digabung glycolic acid malam ini?',
      'Sebaiknya pisahkan kedua bahan tersebut.'
    )
    expect(matched).not.toBeNull()
    expect(matched?.type).toBe('conflict_matrix')
    if (matched?.type === 'conflict_matrix') {
      expect(matched.payload.pairs).toHaveLength(1)
      expect(matched.payload.pairs[0].severity).toBe('hindari')
    }

    // False positive guard: kata "bahan" tidak boleh memicu alias "aha"
    const onlyOne = buildConflictMatrixArtifact(
      rules,
      'Apakah bahan retinol aman setiap malam?',
      'Retinol butuh adaptasi bertahap.'
    )
    expect(onlyOne).toBeNull()
  })

  it('memvalidasi routine_plan JSON, memberi nomor urut, dan membersihkan klaim medis/HTML (Invarian 19)', () => {
    const raw = `Berikut sarannya.
[ARTIFACT:ROUTINE_PLAN]{
  "title": "<script>Rutinitas Terapi Klinis</script>",
  "am": [
    {"step": "Pembersih Wajah", "product_type": "Cleanser", "key_active": "Ceramide", "note": "Mengobati kemerahan"}
  ],
  "pm": [
    {"step": "Pelembap Malam", "product_type": "Moisturizer", "note": "Resep dokter tidak diperlukan"}
  ]
}[/ARTIFACT]`

    const artifact = parseRoutinePlanArtifact(raw)
    expect(artifact?.type).toBe('routine_plan')
    if (artifact?.type === 'routine_plan') {
      expect(artifact.payload.title).not.toContain('<script>')
      expect(artifact.payload.title.toLowerCase()).not.toContain('terapi')
      expect(artifact.payload.title.toLowerCase()).not.toContain('klinis')
      expect(artifact.payload.am[0].order).toBe(1)
      expect(artifact.payload.am[0].note?.toLowerCase()).not.toContain('mengobati')
      expect(artifact.payload.pm[0].note?.toLowerCase()).not.toContain('resep')
    }

    expect(parseRoutinePlanArtifact('[ARTIFACT:ROUTINE_PLAN]{broken[/ARTIFACT]')).toBeNull()
    expect(parseRoutinePlanArtifact('[ARTIFACT:ROUTINE_PLAN]{"am":[],"pm":[]}[/ARTIFACT]')).toBeNull()
  })

  it('menyusun product_comparison dari katalog aktif, membuang URL berbahaya, dan menolak hasil < 2 produk', async () => {
    const sampleProducts = [
      {
        id: 'p1',
        name: 'Calm Serum 5%',
        brand: 'Skintific',
        category: 'Serum',
        key_ingredients: ['Niacinamide', 'Ceramide'],
        skin_type_fit: ['oily', 'combination'],
        price_estimate: 'Rp 99.000',
        marketplace_url: 'javascript:alert(1)',
        listing_type: 'endorse',
        sponsor_weight: 5,
      },
      {
        id: 'p2',
        name: 'Brightening Serum',
        brand: 'Somethinc',
        category: 'Serum',
        key_ingredients: ['Niacinamide', 'Zinc'],
        skin_type_fit: ['oily'],
        price_estimate: 'Rp 89.000',
        marketplace_url: 'https://somethinc.example/product',
        listing_type: 'affiliate',
        sponsor_weight: 2,
      },
    ]

    const makeMockClient = (rows: typeof sampleProducts) => ({
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: async () => ({ data: rows, error: null }),
            }),
          }),
        }),
      }),
    })

    const comparison = await resolveProductComparisonArtifact({
      supabaseService: makeMockClient(sampleProducts),
      skinType: 'oily',
      userText: 'Bandingkan serum niacinamide yang cocok untuk kulit berminyak',
      aiContent: 'Berikut perbandingannya [INTENT:SHOW_PRODUCT_COMPARISON]',
    })

    expect(comparison?.type).toBe('product_comparison')
    if (comparison?.type === 'product_comparison') {
      expect(comparison.payload.products).toHaveLength(2)
      expect(comparison.payload.products[0].marketplace_url).toBeNull()
      expect(comparison.payload.products[1].marketplace_url).toBe('https://somethinc.example/product')
      expect(comparison.payload.products[0].listing_type).toBe('endorse')
    }

    const singleMatch = await resolveProductComparisonArtifact({
      supabaseService: makeMockClient([sampleProducts[0]]),
      skinType: 'oily',
      userText: 'Bandingkan serum niacinamide',
      aiContent: '[INTENT:SHOW_PRODUCT_COMPARISON]',
    })
    expect(singleMatch).toBeNull()
  })

  it('mem-parse JSON mentah, batas 6 langkah & batas 4000 karakter di [ARTIFACT:ROUTINE_PLAN]', () => {
    const raw = `[ARTIFACT:ROUTINE_PLAN]{"title":"Rutinitas Pagi Malam","skin_type":"kombinasi","am":["Cuci muka",{"step":"Sunscreen","product_type":"SPF 50","key_active":"Zinc Oxide","note":"Oles dua ruas jari"}],"pm":["Micellar Water","Pembersih","Toner","Serum","Moisturizer","Sleeping Mask","Langkah Ketujuh"],"note":"Lakukan uji tempel."}[/ARTIFACT]`
    const parsed = parseRoutinePlanArtifact(raw)
    expect(parsed?.type).toBe('routine_plan')
    if (parsed?.type === 'routine_plan') {
      expect(parsed.payload.title).toBe('Rutinitas Pagi Malam')
      expect(parsed.payload.skin_type).toBe('kombinasi')
      expect(parsed.payload.am).toEqual([
        { order: 1, step: 'Cuci muka', product_type: 'Perawatan Rutin' },
        {
          order: 2,
          step: 'Sunscreen',
          product_type: 'SPF 50',
          key_active: 'Zinc Oxide',
          note: 'Oles dua ruas jari',
        },
      ])
      // 3-value BVA: 7 langkah dipangkas tepat ke batas maks 6
      expect(parsed.payload.pm).toHaveLength(6)
      expect(parsed.payload.pm[5].step).toBe('Sleeping Mask')
      expect(parsed.payload.note).toBe('Lakukan uji tempel.')
    }

    // 3-value BVA: panjang inner content 4000 (diterima) vs 4001 (ditolak)
    const baseJson = JSON.stringify({ title: 'Uji', am: ['Cuci muka'], pm: [] })
    const exact4000 = baseJson + ' '.repeat(4000 - baseJson.length)
    const over4001 = baseJson + ' '.repeat(4001 - baseJson.length)
    expect(exact4000).toHaveLength(4000)
    expect(over4001).toHaveLength(4001)
    expect(parseRoutinePlanArtifact(`[ARTIFACT:ROUTINE_PLAN]${exact4000}[/ARTIFACT]`)).not.toBeNull()
    expect(parseRoutinePlanArtifact(`[ARTIFACT:ROUTINE_PLAN]${over4001}[/ARTIFACT]`)).toBeNull()
  })

  it('mem-parse JSON yang dibungkus markdown code fence (```json dan ```) serta menyapunya di streaming filter', () => {
    const fencedJson = `[ARTIFACT:ROUTINE_PLAN]
\`\`\`json
{"title":"Rutinitas Berpagar","am":[{"step":"Toner Hidrasi","product_type":"Toner"}],"pm":[{"step":"Pelembap","product_type":"Moisturizer"}]}
\`\`\`
[/ARTIFACT]`
    const res1 = parseRoutinePlanArtifact(fencedJson)
    expect(res1?.type).toBe('routine_plan')
    if (res1?.type === 'routine_plan') {
      expect(res1.payload.title).toBe('Rutinitas Berpagar')
      expect(res1.payload.am).toHaveLength(1)
      expect(res1.payload.pm).toHaveLength(1)
    }

    const fencedPlain = `[ARTIFACT:ROUTINE_PLAN]\n\`\`\`\n{"am":["Facial Wash"],"pm":["Ceramide Cream"]}\n\`\`\`\n[/ARTIFACT]`
    const res2 = parseRoutinePlanArtifact(fencedPlain)
    expect(res2?.type).toBe('routine_plan')
    if (res2?.type === 'routine_plan') {
      expect(res2.payload.title).toBe('Jadwal Rutinitas AM/PM')
      expect(res2.payload.am[0].step).toBe('Facial Wash')
      expect(res2.payload.pm[0].step).toBe('Ceramide Cream')
    }

    const fencedUpper = `[ARTIFACT:ROUTINE_PLAN]\`\`\`JSON\n{"am":["Sunscreen"],"pm":[]}\n\`\`\`[/ARTIFACT]`
    expect(parseRoutinePlanArtifact(fencedUpper)?.type).toBe('routine_plan')

    const filter = new ControlTagStreamFilter()
    const streamed =
      filter.push('Penjelasan singkat.\n[ARTIFACT:ROUTINE_PLAN]\n```json\n') +
      filter.push('{"am":["Facial Wash"],"pm":["Cream"]}\n```\n[/ARTIFACT]') +
      filter.push('\nSelesai.') +
      filter.flush()
    expect(streamed).toBe('Penjelasan singkat.\n\nSelesai.')
  })

  it('memetakan fallback key Bahasa Indonesia (pagi/malam) ke am/pm dan memprioritaskan am/pm saat keduanya hadir', () => {
    const idKeysOnly = `[ARTIFACT:ROUTINE_PLAN]{
      "title": "Jadwal Harian Indonesia",
      "pagi": [{"step": "Cuci Muka Pagi", "product_type": "Cleanser"}],
      "malam": [{"step": "Pelembap Malam", "product_type": "Moisturizer"}]
    }[/ARTIFACT]`
    const idParsed = parseRoutinePlanArtifact(idKeysOnly)
    expect(idParsed?.type).toBe('routine_plan')
    if (idParsed?.type === 'routine_plan') {
      expect(idParsed.payload.am.map((s) => s.step)).toEqual(['Cuci Muka Pagi'])
      expect(idParsed.payload.pm.map((s) => s.step)).toEqual(['Pelembap Malam'])
    }

    // Prioritas am/pm atas pagi/malam (termasuk am: [] eksplisit)
    const bothPresent = `[ARTIFACT:ROUTINE_PLAN]{
      "am": [{"step": "AM Kanonikal"}],
      "pagi": [{"step": "Pagi Fallback"}],
      "pm": [{"step": "PM Kanonikal"}],
      "malam": [{"step": "Malam Fallback"}]
    }[/ARTIFACT]`
    const bothParsed = parseRoutinePlanArtifact(bothPresent)
    expect(bothParsed?.type).toBe('routine_plan')
    if (bothParsed?.type === 'routine_plan') {
      expect(bothParsed.payload.am.map((s) => s.step)).toEqual(['AM Kanonikal'])
      expect(bothParsed.payload.pm.map((s) => s.step)).toEqual(['PM Kanonikal'])
    }

    const emptyAmWins = `[ARTIFACT:ROUTINE_PLAN]{
      "am": [],
      "pagi": [{"step": "Tidak Boleh Dipakai"}],
      "malam": [{"step": "Malam Tetap Dipakai"}]
    }[/ARTIFACT]`
    const mixedParsed = parseRoutinePlanArtifact(emptyAmWins)
    expect(mixedParsed?.type).toBe('routine_plan')
    if (mixedParsed?.type === 'routine_plan') {
      expect(mixedParsed.payload.am).toEqual([])
      expect(mixedParsed.payload.pm.map((s) => s.step)).toEqual(['Malam Tetap Dipakai'])
    }
  })

  it('membersihkan seluruh istilah terlarang Invarian 19 pada judul, langkah, dan catatan routine_plan', () => {
    const forbiddenTerms =
      /\b(diagnosis|diagnosa|terapi|resep|mengobati|menyembuhkan|dermatologis|klinis|medis)\b/i
    const raw = `[ARTIFACT:ROUTINE_PLAN]{
      "title": "Diagnosis & Terapi Dermatologis",
      "am": [{
        "step": "Pembersih Klinis untuk Mengobati Jerawat",
        "product_type": "Resep Medis",
        "key_active": "Ceramide",
        "note": "Membantu menyembuhkan diagnosa kulit kering"
      }],
      "pm": ["Pelembap Malam"],
      "note": "Bukan resep terapi medis atau diagnosis klinis."
    }[/ARTIFACT]`

    const parsed = parseRoutinePlanArtifact(raw)
    expect(parsed?.type).toBe('routine_plan')
    if (parsed?.type === 'routine_plan') {
      expect(parsed.payload.title).not.toMatch(forbiddenTerms)
      expect(parsed.payload.am[0].step).not.toMatch(forbiddenTerms)
      expect(parsed.payload.am[0].product_type).not.toMatch(forbiddenTerms)
      expect(parsed.payload.am[0].note).not.toMatch(forbiddenTerms)
      expect(parsed.payload.note).not.toMatch(forbiddenTerms)
    }
  })

  it('mendukung koeksistensi dual-intent (routine_plan + conflict_matrix + product_comparison) di resolveChatbotAttachments', async () => {
    const rules: VerifiedInteractionRow[] = [
      {
        ingredient_a: 'Retinol',
        ingredient_b: 'AHA',
        severity: 'pisahkan',
        risk_title: 'Risiko iritasi barrier bila dipakai bersamaan',
        clinical_action: 'Gunakan di malam terpisah.',
      },
    ]
    const catalogProducts = [
      {
        id: 'p1',
        name: 'Gentle Retinol Serum',
        brand: 'Somethinc',
        category: 'Serum',
        key_ingredients: ['Retinol', 'Ceramide'],
        skin_type_fit: ['combination'],
        price_estimate: 'Rp 119.000',
        marketplace_url: 'https://somethinc.example/retinol',
        listing_type: 'organic',
        sponsor_weight: 1,
      },
      {
        id: 'p2',
        name: 'Barrier Ceramide Serum',
        brand: 'Skintific',
        category: 'Serum',
        key_ingredients: ['Ceramide', 'Niacinamide'],
        skin_type_fit: ['combination'],
        price_estimate: 'Rp 109.000',
        marketplace_url: 'https://skintific.example/ceramide',
        listing_type: 'affiliate',
        sponsor_weight: 2,
      },
    ]
    const supabaseService = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: async () => ({ data: catalogProducts, error: null }),
            }),
          }),
        }),
      }),
    }
    const supabaseUser = {
      rpc: async () => ({ data: { master_consented: false } }),
    }

    const aiResponse = [
      'Berikut panduan lengkap untuk retinol dan glycolic acid (AHA) serta perbandingan serum.',
      '[INTENT:SHOW_LATEST_FACE_SCAN]',
      '[INTENT:SHOW_CONFLICT_MATRIX]',
      '[INTENT:SHOW_PRODUCT_COMPARISON]',
      '[ACTION:FACE_SCAN]',
      '[ARTIFACT:ROUTINE_PLAN]```json\n{"title":"Jadwal Selang-Seling","pagi":[{"step":"Sunscreen","product_type":"SPF"}],"malam":[{"step":"Retinol Serum","product_type":"Serum"}]}\n```[/ARTIFACT]',
    ].join('\n')

    const result = await resolveChatbotAttachments({
      supabaseUser,
      supabaseService,
      finalContent: aiResponse,
      cachedChatbotScanContext: { master_consented: false, face_scan: { id: 'face-secret-1' } },
      historicalScanContext: null,
      requestedDatePeriod: null,
      verifiedInteractions: rules,
      userText: 'Bandingkan serum retinol dan buat jadwal rutinitas pagi malam bersama AHA',
      skinType: 'combination',
    })

    // Non-personal artifacts coexist even when master_consented is false; personal face scan stays blocked
    const types = result.detectedAttachments.map((a) => a.type)
    expect(types).toContain('conflict_matrix')
    expect(types).toContain('routine_plan')
    expect(types).toContain('product_comparison')
    expect(types).not.toContain('face_scan_summary')
    expect(result.detectedActions).toEqual(['FACE_SCAN'])

    // Clean final text strips all tags, artifact blocks & markdown fences
    expect(result.cleanFinalContent).not.toMatch(/\[(?:INTENT|ACTION|ARTIFACT):/i)
    expect(result.cleanFinalContent).not.toContain('[/ARTIFACT]')
    expect(result.cleanFinalContent).not.toContain('```')

    const routine = result.detectedAttachments.find((a) => a.type === 'routine_plan')
    if (routine?.type === 'routine_plan') {
      expect(routine.payload.am[0].step).toBe('Sunscreen')
      expect(routine.payload.pm[0].step).toBe('Retinol Serum')
    }
  })

  it('menjaga SKINCARE_ARTIFACTS_PROMPT memuat instruksi koeksistensi dan larangan markdown code fence', () => {
    expect(SKINCARE_ARTIFACTS_PROMPT).toMatch(/BOLEH hadir bersamaan/i)
    expect(SKINCARE_ARTIFACTS_PROMPT).toMatch(/jangan menghilangkan salah satu penanda/i)
    expect(SKINCARE_ARTIFACTS_PROMPT).toMatch(/TANPA markdown code fence/i)
    expect(SKINCARE_ARTIFACTS_PROMPT).toContain('```json')
    expect(SKINCARE_ARTIFACTS_PROMPT).toContain('[INTENT:SHOW_CONFLICT_MATRIX]')
    expect(SKINCARE_ARTIFACTS_PROMPT).toContain('[INTENT:SHOW_PRODUCT_COMPARISON]')
    expect(SKINCARE_ARTIFACTS_PROMPT).toContain('[ARTIFACT:ROUTINE_PLAN]')
    expect(SKINCARE_ARTIFACTS_PROMPT).toContain('[/ARTIFACT]')

    // Example inside prompt itself must parse cleanly as valid raw JSON routine_plan
    const exampleArtifact = parseRoutinePlanArtifact(SKINCARE_ARTIFACTS_PROMPT)
    expect(exampleArtifact?.type).toBe('routine_plan')
    if (exampleArtifact?.type === 'routine_plan') {
      expect(exampleArtifact.payload.am.length).toBeGreaterThanOrEqual(1)
      expect(exampleArtifact.payload.pm.length).toBeGreaterThanOrEqual(1)
    }
  })
})
