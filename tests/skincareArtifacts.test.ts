import { describe, expect, it } from 'vitest'
import { ControlTagStreamFilter } from '../supabase/functions/invoke-ai/attachments.ts'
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
})
