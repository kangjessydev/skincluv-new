// _shared/searchQuery.ts
// PII-safe skincare query formulation and relevance filtering (Invariant 5).

export interface SearchSource {
  title: string
  url: string
  snippet: string
  score?: number
}

const SEARCH_TRIGGER_PATTERNS = [
  /s+u+m+b+[ern]+/i,
  /r+e+f+[er]*n+s+/i,
  /b+u+k+t+i+/i,
  /j+u+r+n+a+l+/i,
  /s+t+u+d+[iy]+/i,
  /p+e+n+e+l+i+t+i+a+n+/i,
  /r+i+s+e+t+/i,
  /k+l+i+n+i+s+/i,
  /e+v+i+d+e+n+c+e+/i,
  /b+e+n+a+r+k+a+h+/i,
  /t+e+r+b+u+k+t+i+/i,
  /v+a+l+i+d+/i,
  /a+p+a(\s*k+a+h)?\s+b+[en]*a*r+/i,
  /d+a+r+i+\s+m+a+n+a+(\s+i+n+f+o+)?/i,
  /c+a+r+i+(k+a+n)?\s+(d+i+\s+)?(web|internet|google)/i,
  /c+e+k+\s+(d+i+\s+)?(web|internet|google)/i,
]

const SEARCH_TRIGGER_KEYWORDS = [
  'terbaru', 'update terbaru', 'baru rilis', 'baru keluar', 'sekarang ini',
  'best seller', 'produk terbaik', 'produk terpopuler', 'produk baru',
  'berapa persen', 'dosis', 'konsentrasi', 'kandungan berapa',
  'research', 'study', 'source', 'reference', 'evidence based',
  'clinical', 'proven', 'latest', 'recent study',
]

export function needsWebSearch(message: string): boolean {
  const lower = message.toLowerCase().trim()
  if (SEARCH_TRIGGER_PATTERNS.some((p) => p.test(lower))) {
    return true
  }
  return SEARCH_TRIGGER_KEYWORDS.some((kw) => lower.includes(kw))
}

// Curated whitelist only — prevents personal names, doctors, or cities in chat history from leaking externally.
const KNOWN_SKINCARE_ENTITIES = [
  'sodium lauryl sulfate', 'sodium laureth sulfate', 'sls', 'sles',
  'niacinamide', 'retinol', 'retinoid', 'tretinoin', 'adapalene',
  'salicylic acid', 'hyaluronic acid', 'ceramide', 'glycolic acid',
  'azelaic acid', 'tranexamic acid', 'benzoyl peroxide', 'centella asiatica',
  'cica', 'peptides', 'peptida', 'panthenol', 'allantoin', 'ectoin', 'madecassoside',
  'zinc pca', 'zinc', 'squalane', 'tea tree', 'bakuchiol', 'alpha arbutin',
  'vitamin c', 'ascorbic acid', 'lactic acid', 'kolagen', 'paraben', 'alcohol',
  'fragrance', 'sulfate', 'mineral oil',
  'facial wash', 'cleanser', 'pencuci muka', 'sabun cuci muka',
  'sunscreen', 'sunblock', 'moisturizer', 'pelembap', 'serum',
  'toner', 'micellar water', 'exfoliator', 'scrub',
  'skin barrier', 'gatal', 'iritasi', 'kemerahan', 'redness',
  'jerawat', 'breakout', 'purging', 'komedo', 'kulit kering',
  'kulit berminyak', 'kulit sensitif', 'kulit kombinasi', 'flek hitam',
  'hiperpigmentasi', 'pori-pori', 'dermatitis', 'eczema',
  'biore', 'kahf', 'wardah', 'somethinc', 'skintific', 'cerave',
  'cetaphil', 'cosrx', 'the ordinary', 'avoskin', 'scarlett',
  'garnier', 'nivea', 'ponds', 'azarine', 'glad2glow', 'originote',
  'la roche posay', 'bioderma', 'hada labo', 'senka', 'emina', 'npure', 'whitelab',
]

/**
 * Extract only known skincare ingredients, concerns, or curated brands (no free-form capitalized words).
 */
export function extractSkincareEntities(text: string): string[] {
  const lower = text.toLowerCase()
  const found: string[] = []

  for (const entity of KNOWN_SKINCARE_ENTITIES) {
    const escaped = entity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`\\b${escaped}\\b`, 'i')
    if (regex.test(lower)) {
      found.push(entity)
    }
  }

  return Array.from(new Set(found))
}

export function scrubPiiFromSearchText(raw: string): string {
  return raw
    .replace(/\S+@\S+\.\S+/g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/(?:\+?\d[\s\-().]*){7,}/g, ' ')
    .replace(/\b\d{6,}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Formulate a privacy-hygienic search query (Invariant 5).
 */
export function buildSearchQuery(
  userMsg: string,
  history: Array<{ role: string; content: unknown }> = []
): string {
  const cleanMsg = userMsg.trim()
  const scrubbedMsg = scrubPiiFromSearchText(cleanMsg)

  const genericSourceRegex = /^(tolong\s+|bantu\s+carikan\s+|bisa\s+carikan\s+|coba\s+cari(kan)?\s+|berikan\s+|tunjukkan\s+|mana\s+|apa\s+ada\s+|minta\s+|ada\s+)?(sumber(nya)?|sumbenr(ya)?|sumbr(nya)?|referensi(nya)?|bukti(nya)?|jurnal(nya)?|studi(nya)?|penelitian(nya)?|riset(nya)?|tautan(nya)?|link(nya)?)\s*(ga|dong|ya|kah|\?)?$/i

  const strippedMsg = scrubbedMsg
    .replace(/[,.?!;:"'()[\]{}]/g, ' ')
    .replace(/\b(aku|saya|gue|gw|ku|kamu|anda|kulitku|wajahku|badanku|leherku|i|me|my)\b/gi, ' ')
    .replace(/(\b(tolong|bantu|coba|carikan|cari|cek|ada|mana|minta|mohon|berikan)\b|\b(sumber(nya)?|sumbenr(ya)?|sumbr(nya)?|bukti(nya)?|referensi(nya)?|jurnal(nya)?|studi(nya)?|penelitian(nya)?)\b|\b(ga|dong|ya|sih|kan|kah|kok)\b)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const isGeneric = genericSourceRegex.test(scrubbedMsg) || strippedMsg.length < 5
  const hasDeictic = /\b(itu|tersebut|tadi|dimaksud|di\s*atas|sebelumnya)\b/i.test(scrubbedMsg)
  const terms: string[] = []

  if (scrubbedMsg.length < 4) {
    for (const e of extractSkincareEntities(cleanMsg)) {
      if (!terms.includes(e)) terms.push(e)
      if (terms.length >= 3) break
    }
  } else if (isGeneric || hasDeictic || strippedMsg.length < 15) {
    const contextText = history
      .slice(-4)
      .map((m) => (typeof m.content === 'string' ? scrubPiiFromSearchText(m.content) : ''))
      .join(' ')

    for (const e of extractSkincareEntities(contextText)) {
      if (!terms.includes(e)) terms.push(e)
      if (terms.length >= 3) break
    }

    if (strippedMsg.length >= 4 && !isGeneric) {
      terms.push(strippedMsg)
    }
  } else {
    terms.push(strippedMsg)
  }

  const combined = terms.join(' ').trim()
  const hasSkincareAnchor = /skincare|kulit|wajah|dermatolog|skin|facial/i.test(combined)
  const finalQuery = !combined
    ? 'skincare dermatologi'
    : hasSkincareAnchor
      ? combined
      : `${combined} skincare dermatologi`

  return finalQuery.replace(/\s+/g, ' ').slice(0, 150).trim()
}

const RELEVANCE_KEYWORDS = [
  'kulit', 'skin', 'skincare', 'dermatolog', 'dermatology', 'wajah', 'face',
  'cleanser', 'pencuci', 'sabun', 'facial', 'sls', 'sles', 'sulfate',
  'barrier', 'iritasi', 'irritat', 'gatal', 'itch', 'acne', 'jerawat',
  'retinol', 'niacinamide', 'ceramide', 'hyaluronic', 'salicylic',
  'moisturiz', 'sunscreen', 'serum', 'toner', 'produk', 'beauty',
  'kosmetik', 'cosmetic', 'alergi', 'allerg', 'ingredient', 'kandungan',
  'health', 'kesehatan', 'medis', 'medical', 'jurnal', 'penelitian', 'studi',
  'doctor', 'dokter', 'klinik', 'clinic', 'sebum', 'comedogenic', 'pore',
  'pori', 'sensitif', 'sensitive', 'inci', 'treatment', 'perawatan',
  'pom', 'bpom', 'fda', 'cosmetics', 'dermatitis',
]

export function filterSkincareSources(sources: SearchSource[]): SearchSource[] {
  return sources.filter((s) => {
    const text = `${s.title} ${s.snippet} ${s.url}`.toLowerCase()
    return RELEVANCE_KEYWORDS.some((kw) => text.includes(kw))
  })
}

export function formatSourcesForPrompt(sources: SearchSource[]): string {
  return sources
    .map((s, i) => `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet}`)
    .join('\n\n')
}
