// src/constants/skinTypes.ts
// Shared clinical skin type constants for Hosted Brand Widget & Knowledge Base consumers.

export const VALID_SKIN_TYPES = ['normal', 'dry', 'oily', 'combination', 'sensitive'] as const
export type CanonicalSkinType = (typeof VALID_SKIN_TYPES)[number]

export const SKIN_TYPES: ReadonlyArray<{ id: CanonicalSkinType; label: string; shortLabel: string }> = [
  { id: 'normal', label: 'Normal', shortLabel: 'Normal' },
  { id: 'dry', label: 'Kering (Dry)', shortLabel: 'Kering' },
  { id: 'oily', label: 'Berminyak (Oily)', shortLabel: 'Berminyak' },
  { id: 'combination', label: 'Kombinasi', shortLabel: 'Kombinasi' },
  { id: 'sensitive', label: 'Sensitif', shortLabel: 'Sensitif' },
]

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
