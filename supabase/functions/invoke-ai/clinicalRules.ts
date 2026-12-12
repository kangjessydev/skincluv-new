// invoke-ai/clinicalRules.ts
// Deterministic ingredient interactions & BPOM banned substance context builder (Invariant 6 & 19).

import type { FeatureSlug, VerifiedInteractionRow } from './types.ts'

export async function buildClinicalRulesContext(
  supabaseService: any,
  featureSlug: FeatureSlug
): Promise<{
  promptAddition: string
  verifiedInteractions: VerifiedInteractionRow[]
  interactionsLoaded: boolean
}> {
  if (!['ingredient_scan', 'chatbot', 'face_analysis'].includes(featureSlug)) {
    return { promptAddition: '', verifiedInteractions: [], interactionsLoaded: false }
  }

  let promptAddition = ''
  let verifiedInteractions: VerifiedInteractionRow[] = []
  let interactionsLoaded = false

  try {
    const [interactionsRes, bannedRes] = await Promise.all([
      supabaseService
        .from('ingredient_interactions')
        .select('ingredient_a, ingredient_b, severity, risk_title, risk_description, clinical_action, bpom_warning')
        .eq('is_verified', true)
        .order('severity', { ascending: true })
        .limit(250),
      supabaseService
        .from('skincare_ingredients')
        .select('canonical_name, aliases, is_drug_only, is_banned_substance, description')
        .or('is_drug_only.eq.true,is_banned_substance.eq.true')
        .order('is_banned_substance', { ascending: false })
        .limit(250),
    ])

    if (!interactionsRes.error) {
      interactionsLoaded = true
      verifiedInteractions = (interactionsRes.data ?? []) as VerifiedInteractionRow[]
    }

    if (verifiedInteractions.length > 0) {
      const interactionLines = verifiedInteractions
        .map((item) =>
          `- [${String(item.severity).toUpperCase()}] ${item.ingredient_a} + ${item.ingredient_b}: ${item.risk_title} -> Saran: ${item.clinical_action}${item.bpom_warning ? ` (Catatan BPOM: ${item.bpom_warning})` : ''}`
        )
        .join('\n')
      promptAddition += `\n\n[MATRIKS INTERAKSI BAHAN TERVERIFIKASI (RFC 004/005)]:\nBerikut adalah daftar aturan pasti interaksi bahan aktif perawatan kulit. Kamu WAJIB menggunakan data ini jika mendeteksi kombinasi bahan terkait:\n${interactionLines}`
    }

    if (!bannedRes.error && bannedRes.data && bannedRes.data.length > 0) {
      const bannedLines = bannedRes.data
        .map((b: any) =>
          `- ${b.canonical_name} (${(b.aliases ?? []).join(', ')}): ${b.is_banned_substance ? 'ZAT TERLARANG/BERACUN ILEGAL' : 'ZAT PENGAWASAN KHUSUS (Bukan kosmetik bebas)'}. ${b.description}`
        )
        .join('\n')
      promptAddition += `\n\n[DAFTAR ZAT TERLARANG & PENGAWASAN REGULASI BPOM RI]:\nJika formula mengandung zat di bawah ini, kamu WAJIB menandainya sebagai bahaya tinggi:\n${bannedLines}`
    }

    if (featureSlug === 'face_analysis') {
      promptAddition += `\n\n[ATURAN REKOMENDASI BAHAN AKTIF HARIAN (HERO ACTIVES - WAJIB)]:
- DILARANG KERAS merekomendasikan dua bahan dari pasangan interaksi terlarang di atas dalam satu sesi rekomendasi.
- Jika observasi visual menunjukkan skin barrier terganggu/sensitif (kemerahan, iritasi, peradangan tinggi): HANYA rekomendasikan bahan penenang barrier (Ceramide, Centella Asiatica, Hyaluronic Acid, Azelaic Acid <=10%, Niacinamide <=5%). DILARANG merekomendasikan Retinoid, AHA/BHA konsentrasi tinggi, atau Vitamin C murni sampai barrier tenang.
- Setiap bahan aktif rekomendasi WAJIB relevan dengan kebutuhan perawatan area wajah pengguna.`
    }

    if (featureSlug === 'ingredient_scan') {
      promptAddition += `\n\n[ATURAN FORMULASI & PEMISAHAN DOMAIN RFC 007]:
1. PEMISAHAN DOMAIN LAYERING VS PROFIL PERSONAL:
   - 'layering_guide.danger_combos': Eksklusif interaksi BAHAN KIMIA vs BAHAN KIMIA (antar-produk berbeda, misal Retinoid + AHA/BHA murni). DILARANG memasukkan kondisi kulit user (pori tersumbat, T-zone, jerawat, kemerahan) ke dalam danger_combos!
   - 'personal_contraindications': Eksklusif interaksi BAHAN vs PROFIL/KELUHAN KULIT USER. Format array: [{ "ingredient": string, "user_condition": string, "warning": string, "clinical_advice": string }].
   - HANYA masukkan item ke danger_combos jika salah satu bahan BENAR-BENAR ada dalam formula produk ini! Jika tidak ada interaksi berbahaya, kosongkan danger_combos ([]).

2. EFISIENSI TOKEN & KOMPRESI SELEKTIF:
   - Identifikasi 3-5 bahan aktif utama sebagai hero actives.
   - Bahan aktif dan bahan berstatus 'hati' / 'hindari': isi lengkap atribut (name, badge, badgeLabel, comedogenic_score, function, skinType, personal).
   - Bahan dasar/pelarut netral (Aqua/Water, Glycerin, Butylene Glycol, Carbomer, Phenoxyethanol, Xanthan Gum, Dimethicone, Cetyl Alcohol, PEG-8): isi name, badge ('aman'), badgeLabel ('Aman'), comedogenic_score (0-2), dan biarkan function/skinType/personal kosong ("").

3. ANTI-ALARM FATIGUE:
   - Dimethicone, Cetyl Alcohol, PEG-8, Petrolatum/Mineral Oil USP, Squalane, Aqua, Glycerin wajib berstatus 'aman' kecuali data BPOM menyatakan khusus.`
    }
  } catch (err) {
    console.warn('[invoke-ai] Clinical context fetch skipped:', err)
  }

  return { promptAddition, verifiedInteractions, interactionsLoaded }
}
