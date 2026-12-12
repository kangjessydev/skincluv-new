// invoke-ai/temporalParser.ts
// Keyword relevance gating and ReDoS-safe Indonesian temporal period parser (RFC 006 & RFC 013).

import type { DatePeriod } from './types.ts'

export interface ChatbotRelevance {
  isFaceRelevant: boolean
  isProductRelevant: boolean
  isTemporalRelevant: boolean
  isAppRelevant: boolean
}

const FACE_KEYWORDS = [
  'kulit', 'wajah', 'muka', 'pipi', 'dahi', 'hidung', 'dagu', 't-zone', 'tzone',
  'jerawat', 'bruntusan', 'kemerahan', 'pori', 'kusam', 'minyak', 'kering',
  'kombinasi', 'scan wajah', 'hasil scan', 'skor wajah', 'skin journey', 'skin type',
  'barrier', 'tekstur', 'kerutan', 'mata panda', 'komedo', 'flek', 'melasma',
  'sensitif', 'iritasi', 'gatal', 'mengelupas',
]

const PRODUCT_KEYWORDS = [
  'produk', 'skincare', 'serum', 'toner', 'moisturizer', 'pelembap', 'sunscreen',
  'krim', 'cream', 'facial wash', 'sabun', 'cleanser', 'micellar', 'essence',
  'ampoule', 'masker', 'ingredient', 'komposisi', 'kandungan', 'bahan', 'scan produk',
  'scan bahan', 'aman', 'cocok', 'pakai', 'layering', 'gabung', 'campur', 'retinol',
  'niacinamide', 'salicylic', 'aha', 'bha', 'pha', 'vit c', 'ceramide', 'hyaluronic',
  'centella', 'mugwort', 'bpo', 'benzoyl', 'glycolic', 'lactic',
]

const TEMPORAL_KEYWORDS = [
  'tanggal', 'tgl', 'kemarin', 'lusa', 'minggu lalu', 'bulan lalu', 'hari lalu',
  'januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus',
  'september', 'oktober', 'november', 'desember', 'jan', 'feb', 'mar', 'apr',
  'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des', 'riwayat', 'bandingkan', 'bandingin', 'dulu',
]

const APP_KEYWORDS = [
  'skincluv', 'fitur', 'handbook', 'panduan', 'buku panduan', 'paket', 'langganan', 'glow club', 'pro club',
  'kredit', 'credit', 'koin', 'misi', 'misi glow', 'riwayat', 'kebijakan', 'privasi', 'uu pdp', 'gratis', 'free tier', 'harga', 'biaya',
]

const MONTH_MAP: Record<string, string> = {
  jan: '01', januari: '01',
  feb: '02', februari: '02',
  mar: '03', maret: '03',
  apr: '04', april: '04',
  mei: '05',
  jun: '06', juni: '06',
  jul: '07', juli: '07',
  agu: '08', agustus: '08',
  sep: '09', september: '09',
  okt: '10', oktober: '10',
  nov: '11', november: '11',
  des: '12', desember: '12',
}

export function detectChatbotRelevance(messageText: string): ChatbotRelevance {
  return {
    isFaceRelevant: FACE_KEYWORDS.some((kw) => messageText.includes(kw)),
    isProductRelevant: PRODUCT_KEYWORDS.some((kw) => messageText.includes(kw)),
    isTemporalRelevant: TEMPORAL_KEYWORDS.some((kw) => messageText.includes(kw)),
    isAppRelevant: APP_KEYWORDS.some((kw) => messageText.includes(kw)),
  }
}

export function parseTemporalDatePeriod(safeMsg: string): DatePeriod | null {
  const formatDateStr = (d: Date) => d.toISOString().split('T')[0]
  const nowWib = new Date(Date.now() + 7 * 3600 * 1000)

  if (safeMsg.includes('kemarin lusa')) {
    const ds = formatDateStr(new Date(nowWib.getTime() - 2 * 24 * 3600 * 1000))
    return { start: ds, end: ds }
  }
  if (safeMsg.includes('kemarin')) {
    const ds = formatDateStr(new Date(nowWib.getTime() - 24 * 3600 * 1000))
    return { start: ds, end: ds }
  }
  if (safeMsg.includes('minggu lalu')) {
    const start = formatDateStr(new Date(nowWib.getTime() - 14 * 24 * 3600 * 1000))
    const end = formatDateStr(new Date(nowWib.getTime() - 7 * 24 * 3600 * 1000))
    return { start, end }
  }

  const daysAgoMatch = safeMsg.match(/(\d{1,2})\s*hari\s*lalu/)
  if (daysAgoMatch) {
    const days = parseInt(daysAgoMatch[1], 10)
    if (days > 0 && days <= 90) {
      const ds = formatDateStr(new Date(nowWib.getTime() - days * 24 * 3600 * 1000))
      return { start: ds, end: ds }
    }
  }

  const isoMatch = safeMsg.match(/\b(202\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/)
  if (isoMatch) {
    return { start: isoMatch[0], end: isoMatch[0] }
  }

  const dayMonthMatch = safeMsg.match(
    /\b([1-9]|[12]\d|3[01])\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)\b/
  )
  if (dayMonthMatch) {
    const day = dayMonthMatch[1].padStart(2, '0')
    const month = MONTH_MAP[dayMonthMatch[2]] || '01'
    const ds = `${nowWib.getUTCFullYear()}-${month}-${day}`
    return { start: ds, end: ds }
  }

  const tglMatch = safeMsg.match(/(?:tanggal|tgl)\s*([1-9]|[12]\d|3[01])\b/)
  if (tglMatch) {
    const day = tglMatch[1].padStart(2, '0')
    const currentMonth = String(nowWib.getUTCMonth() + 1).padStart(2, '0')
    const ds = `${nowWib.getUTCFullYear()}-${currentMonth}-${day}`
    return { start: ds, end: ds }
  }

  return null
}
