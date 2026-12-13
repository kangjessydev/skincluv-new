// src/utils/skinProfileOptions.ts
// Single source of truth untuk opsi tipe kulit, target perawatan & bahan sensitivitas.

export const VALID_SKIN_TYPES = ['normal', 'dry', 'oily', 'combination', 'sensitive'] as const
export type CanonicalSkinType = (typeof VALID_SKIN_TYPES)[number]

export const SKIN_TYPES: { id: CanonicalSkinType; label: string; shortLabel: string }[] = [
  { id: 'normal', label: 'Normal', shortLabel: 'Normal' },
  { id: 'dry', label: 'Kering (Dry)', shortLabel: 'Kering' },
  { id: 'oily', label: 'Berminyak (Oily)', shortLabel: 'Berminyak' },
  { id: 'combination', label: 'Kombinasi', shortLabel: 'Kombinasi' },
  { id: 'sensitive', label: 'Sensitif', shortLabel: 'Sensitif' },
]

export const SKIN_TYPE_DESCRIPTIONS: Record<CanonicalSkinType, string> = {
  normal: 'Keseimbangan kelembapan alami, pori-pori halus, minim masalah.',
  dry: 'Cenderung kaku atau bersisik, membutuhkan hidrasi & lipid pelindung.',
  oily: 'Produksi sebum berlebih terutama di T-zone, rentan kilap & komedo.',
  combination: 'Berminyak di area T (dahi, hidung, dagu) dan normal/kering di pipi.',
  sensitive: 'Reaktif terhadap faktor lingkungan atau bahan keras, rentan kemerahan.',
}

export const CONCERNS_LIST: readonly string[] = [
  'Jerawat & Beruntusan',
  'Flek Hitam & Noda Bekas Jerawat',
  'Garis Halus & Penuaan Dini',
  'Komedo & Pori Tersumbat',
  'Kulit Kusam & Warna Tidak Rata',
  'Kemerahan & Skin Barrier Rusak',
  'Tekstur Kasar',
]

export const SENSITIVITIES_LIST: readonly string[] = [
  'Fragrance / Parfum Buatan',
  'Simple Alcohol (Alcohol Denat, Ethanol)',
  'Essential Oils (Minyak Atsiri)',
  'Sulfat Kuat (SLS / SLES)',
  'Paraben Preservatives',
]

export function isValidSkinType(value: unknown): value is CanonicalSkinType {
  return typeof value === 'string' && VALID_SKIN_TYPES.includes(value as CanonicalSkinType)
}

export function normalizeSkinType(value: unknown): CanonicalSkinType {
  if (typeof value !== 'string') return 'normal'
  const lower = value.toLowerCase().trim()
  return isValidSkinType(lower) ? lower : 'normal'
}

export function getSkinTypeLabel(
  value: string | null | undefined,
  options?: { short?: boolean; fallback?: string }
): string {
  const fallback = options?.fallback ?? 'Belum diatur'
  if (!value || !value.trim()) return fallback
  const lower = value.toLowerCase().trim()
  const match = SKIN_TYPES.find((item) => item.id === lower)
  if (match) {
    return options?.short ? match.shortLabel : match.label
  }
  const clean = value.trim()
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

export function splitSkinConcerns(raw: string[] | null | undefined): {
  regularConcerns: string[]
  customConcerns: string[]
  sensitivities: string[]
} {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { regularConcerns: [], customConcerns: [], sensitivities: [] }
  }

  const seen = new Set<string>()
  const regularConcerns: string[] = []
  const customConcerns: string[] = []
  const sensitivities: string[] = []

  for (const entry of raw) {
    if (typeof entry !== 'string') continue
    const item = entry.trim()
    if (!item || seen.has(item)) continue
    seen.add(item)

    if (SENSITIVITIES_LIST.includes(item)) {
      sensitivities.push(item)
    } else if (CONCERNS_LIST.includes(item)) {
      regularConcerns.push(item)
    } else {
      customConcerns.push(item)
    }
  }

  return { regularConcerns, customConcerns, sensitivities }
}
