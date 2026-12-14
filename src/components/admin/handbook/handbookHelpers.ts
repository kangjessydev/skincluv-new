import { HANDBOOK_CATEGORIES, type HandbookEntry, type HandbookFormState } from './types'

const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{1,63}$/

const HARDCODED_RUPIAH_RE = /\bRp\.?\s?\d[\d.,]*/i
const HARDCODED_CREDITS_RE = /\b\d+\s*[- ]?\s*(kredit|credits?|koin|coins?)\b/i
const HARDCODED_QUOTA_RE = /\b\d+\s*(x|kali)\s*(scan|kuota|chat|bulan|\/bulan)/i

export function normalizeHandbookSlug(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '_')
}

export function detectInvariant15Violations(
  fields: Array<string | null | undefined>
): string[] {
  const combined = fields
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join('\n')

  if (!combined) return []

  const hits: string[] = []
  const rupiahMatch = combined.match(HARDCODED_RUPIAH_RE)
  if (rupiahMatch) {
    hits.push(`nominal harga "${rupiahMatch[0]}"`)
  }
  const creditsMatch = combined.match(HARDCODED_CREDITS_RE)
  if (creditsMatch) {
    hits.push(`angka credits/kuota "${creditsMatch[0]}"`)
  }
  const quotaMatch = combined.match(HARDCODED_QUOTA_RE)
  if (quotaMatch) {
    hits.push(`batas penggunaan "${quotaMatch[0]}"`)
  }
  return hits
}

export function validateHandbookForm(form: HandbookFormState): string | null {
  if (
    !form.canonical_name.trim() ||
    !form.slug.trim() ||
    !form.description.trim() ||
    !form.what_it_is_not.trim()
  ) {
    return 'Nama fitur, slug, deskripsi resmi, dan batasan "Apa itu BUKAN" wajib diisi.'
  }

  if (!form.id) {
    const normalizedSlug = normalizeHandbookSlug(form.slug)
    if (!SLUG_PATTERN.test(normalizedSlug)) {
      return 'Slug harus 2–64 karakter huruf kecil, angka, garis bawah (_), atau strip (-).'
    }
  }

  const violations = detectInvariant15Violations([
    form.description,
    form.what_it_is_not,
    form.workflow,
  ])

  if (violations.length > 0) {
    return `Melanggar Invarian 15 (Database > Handbook > LLM): ditemukan angka hardcoded (${violations.join(', ')}). Nilai harga, AI Credits, dan kuota wajib bersumber dari database.`
  }

  return null
}

export function buildHandbookFormFromEntry(entry: HandbookEntry): HandbookFormState {
  return {
    id: entry.id,
    slug: entry.slug,
    canonical_name: entry.canonical_name,
    aliases: (entry.aliases ?? []).join(', '),
    category: entry.category,
    description: entry.description,
    what_it_is_not: entry.what_it_is_not,
    workflow: entry.workflow ?? '',
    is_published: entry.is_published,
  }
}

export function getHandbookCategoryConfig(category: string) {
  return (
    HANDBOOK_CATEGORIES[category] ?? {
      label: category,
      badgeModifier: 'is-neutral',
    }
  )
}

export function buildHandbookPromptPreview(entries: HandbookEntry[]): string {
  const publishedList = entries.filter((e) => e.is_published)
  if (publishedList.length === 0) {
    return 'Tidak ada entri panduan aktif.'
  }

  const lines: string[] = ['[BUKU PANDUAN RESMI FITUR SKINCLUV (INTERNAL PRODUCT HANDBOOK)]:']
  publishedList.forEach((hb, idx) => {
    lines.push(`${idx + 1}. ${hb.canonical_name} (Kategori: ${hb.category}):`)
    lines.push(`   - Deskripsi: ${hb.description}`)
    lines.push(`   - APA ITU BUKAN (PENTING): ${hb.what_it_is_not}`)
  })
  lines.push('')
  lines.push(
    '[HIERARKI OTORITAS PRODUK (INVARIAN 15)]: Database/Transaksi > Buku Panduan > LLM. Dilarang mengarang kuota/kredit atau mengubah scope fitur di luar panduan ini.'
  )
  return lines.join('\n')
}
