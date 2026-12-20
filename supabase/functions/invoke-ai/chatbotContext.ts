// invoke-ai/chatbotContext.ts
// RAG ingredient injection, consented scan context, temporal comparison, and chatbot tone rules.

import { detectChatbotRelevance, parseTemporalDatePeriod } from './temporalParser.ts'
import type { DatePeriod, IncomingMessage, StageEmitter } from './types.ts'
import { extractMessageText, scheduleBackground } from './validation.ts'
import { enrichMissingIngredientsWithGemini } from './ingredientEnrichment.ts'
import { CHATBOT_GUIDELINES, collectIngredientCategories } from './chatbotGuidelines.ts'

const CHATBOT_STOPWORDS = new Set([
  'apa', 'itu', 'dan', 'sama', 'boleh', 'tidak', 'gak', 'bisa',
  'bagus', 'buat', 'untuk', 'kulit', 'saya', 'kamu', 'halo',
  'bagaimana', 'kenapa', 'kapan', 'cara', 'pakai', 'apakah',
])

export async function buildChatbotPromptContext(params: {
  supabaseService: any
  supabaseUser: any
  trimmedMessages: IncomingMessage[]
  isPro: boolean
  skinType: string
  skinConcerns: string
  onStage?: StageEmitter
}): Promise<{
  promptAddition: string
  cachedChatbotScanContext: any
  historicalScanContext: any
  requestedDatePeriod: DatePeriod | null
}> {
  const { supabaseService, supabaseUser, trimmedMessages, isPro, skinType, skinConcerns, onStage } =
    params
  let promptAddition = ''
  let cachedChatbotScanContext: any = null
  let historicalScanContext: any = null
  let requestedDatePeriod: DatePeriod | null = null

  const lastContent = trimmedMessages.at(-1)?.content
  const rawMessageText = extractMessageText(lastContent)
  const messageText = rawMessageText.toLowerCase()
  const safeMsg = rawMessageText.slice(0, 500).toLowerCase()

  // 1. Verified skincare ingredient RAG
  if (messageText.trim()) {
    onStage?.({
      step: 'ingredients',
      status: 'running',
      label: 'Mencocokkan database bahan aktif Skincluv...',
    })
    const { data: verifiedIngredients } = await supabaseService
      .from('skincare_ingredients')
      .select('canonical_name, aliases, safety_rating, comedogenic_rating, description, incompatible_with')
      .eq('is_verified', true)
      .order('occurrence_count', { ascending: false })
      .limit(400)

    const mentioned = (verifiedIngredients ?? []).filter((ing: any) => {
      const names = [ing.canonical_name, ...(ing.aliases ?? [])].filter(Boolean)
      return names.some((n: string) => messageText.includes(n.toLowerCase()))
    })

    if (mentioned.length > 0) {
      const topNames = mentioned
        .slice(0, 3)
        .map((ing: any) => String(ing.canonical_name || '').trim())
        .filter(Boolean)
      onStage?.({
        step: 'ingredients',
        status: 'done',
        label: `Mencocokkan ${mentioned.length} bahan aktif Skincluv`,
        ...(topNames.length > 0 ? { detail: topNames.join(', ') } : {}),
      })
      const referenceLines = mentioned
        .slice(0, 8)
        .map((ing: any) => {
          const incompatible = ing.incompatible_with?.length
            ? ` | Tidak cocok dicampur dengan: ${ing.incompatible_with.join(', ')}`
            : ''
          return `- ${ing.canonical_name}: safety=${ing.safety_rating}, comedogenic=${ing.comedogenic_rating}/5. ${ing.description ?? ''}${incompatible}`
        })
        .join('\n')
      promptAddition += `\n\n[REFERENSI BAHAN TERVERIFIKASI SKINCLUV]:\n${referenceLines}\nGunakan data di atas sebagai sumber kebenaran untuk bahan-bahan yang disebut, bukan asumsi dari pengetahuan umum kamu.`
    } else {
      onStage?.({
        step: 'ingredients',
        status: 'done',
        label: 'Database bahan aktif selesai diperiksa',
      })
      const words = messageText
        .replace(/[^a-zA-Z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w: string) => w.length >= 3 && !CHATBOT_STOPWORDS.has(w.toLowerCase()))
      if (words.length > 0) {
        // [BE-E05] Wrap inside EdgeRuntime.waitUntil so Deno does not drop enrichment
        scheduleBackground(
          enrichMissingIngredientsWithGemini(supabaseService, words.slice(0, 2)).catch((err) =>
            console.warn('[invoke-ai] Chatbot auto-enrichment warning:', err)
          )
        )
      }
    }
  }

  // 2. Consented Scan History + Temporal Comparison + Product Handbook
  const rel = detectChatbotRelevance(messageText)
  if (rel.isTemporalRelevant) {
    requestedDatePeriod = parseTemporalDatePeriod(safeMsg)
  }

  if (rel.isFaceRelevant || rel.isProductRelevant || rel.isTemporalRelevant || rel.isAppRelevant) {
    onStage?.({
      step: 'scan_history',
      status: 'running',
      label: 'Memeriksa riwayat pemetaan wajah & produk...',
    })
    try {
      const period = requestedDatePeriod
      const scanContextRes = await supabaseUser.rpc('get_chatbot_user_context')
      const scanContext = scanContextRes.data
      const periodScansRes =
        period && scanContext?.master_consented === true
          ? await supabaseUser.rpc('get_chatbot_scans_by_period', {
              p_start_date: period.start,
              p_end_date: period.end,
              p_tz_offset_minutes: -420,
            })
          : { data: null, error: null }
      const faceAllowed = scanContext?.face_consented !== false
      const productAllowed = scanContext?.product_consented !== false
      onStage?.({
        step: 'scan_history',
        status: 'done',
        label: scanContext?.master_consented
          ? 'Riwayat pemetaan kulit terhubung'
          : 'Riwayat scan tidak disertakan (mode privasi)',
      })
      if (scanContext) {
        cachedChatbotScanContext = scanContext

        if (scanContext.master_consented) {
          let scanDataContent = ''
          const conditionFlags: string[] = []
          const ingredientCategories: string[] = []

          if (faceAllowed && Array.isArray(scanContext.timeline_index) && scanContext.timeline_index.length > 0) {
            scanDataContent += `[LINIMASA REKAM JEJAK SCAN (5 SCAN TERAKHIR)]\n`
            scanContext.timeline_index.forEach((t: any, i: number) => {
              const hourTag = t.capture_hour != null ? ` (Jam ${t.capture_hour}:00 WIB)` : ''
              const repeatTag = t.is_repeat ? ' [FOTO DUPLIKAT]' : ''
              scanDataContent += `${i + 1}. Tanggal: ${t.date} — Skor: ${t.score ?? '-'}/100 (${t.status || 'Normal'})${hourTag}${repeatTag}\n`
            })
            scanDataContent += '\n'
          }

          if (period && periodScansRes.data) {
            historicalScanContext = periodScansRes.data
            if (historicalScanContext.has_matches) {
              scanDataContent += `[DATA OBSERVASI REKAM JEJAK HISTORIS (${period.start} s/d ${period.end})]\n`
              if (faceAllowed && Array.isArray(historicalScanContext.face_scans) && historicalScanContext.face_scans.length > 0) {
                const hfs = historicalScanContext.face_scans[0]
                scanDataContent += `- Face Scan: Tanggal ${hfs.local_date} (Jam ${hfs.capture_hour}:00 WIB)\n`
                scanDataContent += `- Skor: ${hfs.overall_score ?? '-'}/100 | Tipe: ${hfs.skin_type ?? '-'}\n`
                if (hfs.skin_status_title) scanDataContent += `- Kondisi: ${hfs.skin_status_title}\n`
                if (hfs.skin_concerns?.length > 0) scanDataContent += `- Keluhan: ${hfs.skin_concerns.join(', ')}\n`
                if (hfs.is_repeat) scanDataContent += `- Catatan: Foto ini berstatus duplikat identik (is_repeat = true).\n`
              }
              if (productAllowed && Array.isArray(historicalScanContext.ingredient_scans) && historicalScanContext.ingredient_scans.length > 0) {
                const his = historicalScanContext.ingredient_scans[0]
                scanDataContent += `- Produk: ${his.product_name} (${his.brand || '-'}) — Safety: ${his.safety_score}/100 [Tanggal: ${his.local_date}]\n`
              }
              scanDataContent += `Catatan: Karena kamu membahas scan historis ini, sertakan tag [INTENT:SHOW_HISTORICAL_FACE_SCAN] di baris terpisah tepat di akhir jawaban.\n\n`
            } else {
              const tlBackup = Array.isArray(scanContext.timeline_index)
                ? scanContext.timeline_index.find((t: any) => t.date === period.start)
                : null

              if (tlBackup) {
                scanDataContent += `[DATA OBSERVASI REKAM JEJAK HISTORIS (${period.start})]\n`
                scanDataContent += `- Face Scan: Tanggal ${tlBackup.date} (Jam ${tlBackup.capture_hour ?? 12}:00 WIB)\n`
                scanDataContent += `- Skor: ${tlBackup.score ?? '-'}/100 | Status: ${tlBackup.status || 'Normal'}\n`
                if (tlBackup.is_repeat) scanDataContent += `- Catatan: Foto ini berstatus duplikat identik (is_repeat = true).\n`
                scanDataContent += `Catatan: Karena kamu membahas scan historis ini, sertakan tag [INTENT:SHOW_HISTORICAL_FACE_SCAN] di baris terpisah tepat di akhir jawaban.\n\n`
              } else {
                const nearBefore = historicalScanContext.nearest_before
                  ? `Tanggal ${historicalScanContext.nearest_before.local_date} (Skor ${historicalScanContext.nearest_before.overall_score})`
                  : 'Belum ada'
                const nearAfter = historicalScanContext.nearest_after
                  ? `Tanggal ${historicalScanContext.nearest_after.local_date} (Skor ${historicalScanContext.nearest_after.overall_score})`
                  : 'Belum ada'
                scanDataContent += `[STATUS REKAM JEJAK HISTORIS: TIDAK DITEMUKAN SCAN PADA ${period.start}]\n`
                scanDataContent += `- Pengguna tidak memiliki data scan pada tanggal ini.\n`
                scanDataContent += `- Scan Terdekat Sebelum: ${nearBefore}\n- Scan Terdekat Sesudah: ${nearAfter}\n`
                scanDataContent += `Instruksi Keras: Sampaikan secara ramah bahwa tidak ada scan pada tanggal tersebut, dan tawarkan informasi tanggal terdekat. JANGAN sertakan tag [INTENT:SHOW_HISTORICAL_FACE_SCAN].\n\n`
              }
            }
          }

          if (faceAllowed && rel.isFaceRelevant && scanContext.face_scan) {
            const fs = scanContext.face_scan
            const ageDays = Math.floor((fs.age_hours ?? 0) / 24)
            const ageText = ageDays > 0 ? `${ageDays} hari lalu` : `${fs.age_hours ?? 0} jam lalu`
            const staleWarning = fs.is_stale_14d ? ' [STATUS: OBSERVASI HISTORIS > 14 HARI - SARANKAN RE-SCAN]' : ''

            const heroActivesStr = Array.isArray(fs.hero_actives) && fs.hero_actives.length > 0
              ? fs.hero_actives.slice(0, 3).map((ha: any) => `${ha.name || ha.ingredient || ha.title || 'Bahan aktif'}`).join(', ')
              : 'Belum ada rekomendasi khusus'

            const areasSummary = Array.isArray(fs.area_evaluations) && fs.area_evaluations.length > 0
              ? fs.area_evaluations.slice(0, 3).map((a: any) => `${a.area || 'Area'}: ${a.status || a.condition || 'normal'}`).join(' | ')
              : ''

            scanDataContent += `[DATA OBSERVASI REKAM JEJAK WAJAH TERAKHIR]${staleWarning}\n`
            scanDataContent += `- Waktu Scan: ${fs.scanned_at ? String(fs.scanned_at).split('T')[0] : 'Terbaru'} (${ageText})\n`
            scanDataContent += `- Skor Kondisi Kulit: ${fs.overall_score ?? '-'}/100 | Tipe: ${fs.skin_type ?? '-'}\n`
            if (fs.skin_concerns?.length > 0) scanDataContent += `- Keluhan Utama: ${fs.skin_concerns.join(', ')}\n`
            if (areasSummary) scanDataContent += `- Kondisi Area Wajah: ${areasSummary}\n`
            scanDataContent += `- Hero Actives Terdaftar: ${heroActivesStr}\n\n`

            const combinedFaceText = `${fs.skin_concerns?.join(' ') || ''} ${fs.skin_status_title || ''} ${areasSummary}`.toLowerCase()
            if (combinedFaceText.includes('barrier') || combinedFaceText.includes('rusak') || combinedFaceText.includes('kemerahan')) conditionFlags.push('barrier_compromised')
            if (combinedFaceText.includes('jerawat') || combinedFaceText.includes('acne') || combinedFaceText.includes('meradang')) conditionFlags.push('active_acne_inflamed')
            if (combinedFaceText.includes('rosacea')) conditionFlags.push('rosacea_suspected')
            if (combinedFaceText.includes('sensitif') || combinedFaceText.includes('reactive')) conditionFlags.push('sensitive_reactive')
            if (combinedFaceText.includes('flek') || combinedFaceText.includes('melasma') || combinedFaceText.includes('pih')) conditionFlags.push('hyperpigmentation_active')
          }

          if (productAllowed && rel.isProductRelevant && Array.isArray(scanContext.ingredient_scans) && scanContext.ingredient_scans.length > 0) {
            scanDataContent += `[DATA REKAM JEJAK SCAN PRODUK TERAKHIR]\n`
            scanContext.ingredient_scans.slice(0, 3).forEach((prod: any, idx: number) => {
              const prodName = String(prod.product_name || 'Produk').slice(0, 35)
              const brand = prod.brand ? ` (${prod.brand.slice(0, 20)})` : ''
              const safety = prod.safety_score != null ? `${prod.safety_score}/100` : (prod.is_safe ? 'Baik' : 'Perlu perhatian')
              const keyIngs = Array.isArray(prod.key_ingredients) && prod.key_ingredients.length > 0
                ? ` | Bahan utama: ${prod.key_ingredients.slice(0, 3).join(', ')}`
                : ''
              const dateTag = prod.scanned_at ? ` [Tanggal: ${String(prod.scanned_at).split('T')[0]}]` : ''
              const orderLabel = idx === 0 ? ' [STATUS: PRODUK TERAKHIR DI-SCAN]' : ''
              scanDataContent += `${idx + 1}. ${prodName}${brand}${dateTag}${orderLabel} — Skor Formula: ${safety}${keyIngs}\n`
              collectIngredientCategories(`${prodName} ${prod.key_ingredients?.join(' ') || ''}`.toLowerCase(), ingredientCategories)
            })
            scanDataContent += '\n'
          }

          collectIngredientCategories(messageText, ingredientCategories)

          let clinicalWarningBlock = ''
          if (conditionFlags.length > 0 && ingredientCategories.length > 0) {
            onStage?.({
              step: 'clinical_rules',
              status: 'running',
              label: 'Memvalidasi aturan interaksi bahan & kondisi kulit...',
            })
            const { data: matchedRules } = await supabaseService.rpc('match_clinical_condition_rules', {
              p_condition_flags: conditionFlags,
              p_ingredient_categories: [...new Set(ingredientCategories)],
            })
            if (Array.isArray(matchedRules) && matchedRules.length > 0) {
              const ruleLines = matchedRules.slice(0, 3).map((r: any) =>
                `- [${String(r.severity).toUpperCase()}] ${r.risk_title}: ${r.clinical_rationale} Alternatif Lebih Lembut: ${r.safe_alternative || '-'}`
              ).join('\n')
              clinicalWarningBlock = `\n\n[CEK RISIKO OTOMATIS DETERMINISTIK — SKINCLUV]:\nSistem mendeteksi potensi ketidakcocokan berikut dari profil kulit user vs bahan terkait:\n${ruleLines}\nKamu WAJIB mengedukasi peringatan ini secara ramah, tenang, dan berikan alternatif lembut di atas.`
            }
          }

          if (scanDataContent.trim()) {
            promptAddition += `\n\n<USER_SCAN_DATA>\n${scanDataContent.trim()}\n</USER_SCAN_DATA>${clinicalWarningBlock}\n\n${CHATBOT_GUIDELINES}`
          }
        }

        if (Array.isArray(scanContext.handbook_knowledge) && scanContext.handbook_knowledge.length > 0) {
          let hbContent = '[BUKU PANDUAN RESMI FITUR SKINCLUV (INTERNAL PRODUCT HANDBOOK)]:\n'
          scanContext.handbook_knowledge.forEach((hb: any, idx: number) => {
            hbContent += `${idx + 1}. ${hb.name} (Kategori: ${hb.category}):\n   - Deskripsi: ${hb.description}\n   - APA ITU BUKAN (PENTING): ${hb.what_it_is_not}\n`
          })
          hbContent += `\n[HIERARKI OTORITAS PRODUK (INVARIAN 15)]: Database/Transaksi > Buku Panduan > LLM. Dilarang mengarang kuota/kredit atau mengubah scope fitur di luar panduan ini.\n`
          promptAddition += `\n\n${hbContent}`
        }
      }
    } catch (scanErr) {
      console.warn('[invoke-ai] Chatbot scan context retrieval non-fatal error:', scanErr)
    }
  }

  // 3. Tone enhancement (Invariant 19 compliant)
  if (isPro) {
    promptAddition += `\n\nKapabilitas tambahan (khusus pelanggan PRO, gunakan HANYA jika relevan dengan pertanyaan user):
- Jika user meminta rekomendasi rutinitas, urutan pemakaian produk, atau analisis kompatibilitas bahan aktif (layering), berikan evaluasi mendalam: kompatibilitas AM/PM, potensi iritasi/over-eksfoliasi, urutan berdasarkan pH & konsistensi, dikaitkan dengan tipe kulit (${skinType}) dan keluhan (${skinConcerns}).
- ATURAN PENTING: sapaan, basa-basi, atau pertanyaan simpel tetap dijawab singkat (1-3 kalimat).
- JANGAN PERNAH menyebut nama mode atau label sistem internal apa pun ke dalam jawaban ke user.`
  } else {
    promptAddition += `\n\nMode Respon Konsultasi Standar:
- Berikan panduan yang ramah, ringkas, padat, dan langsung menjawab inti pertanyaan pengguna.
- Hindari pembahasan teknis yang bertele-tele agar pengguna mendapatkan rekomendasi yang praktis dan mudah dipahami.`
  }

  return { promptAddition, cachedChatbotScanContext, historicalScanContext, requestedDatePeriod }
}
