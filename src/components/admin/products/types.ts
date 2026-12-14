import { SKIN_TYPES } from '@/utils/skinProfileOptions'

export type ListingType = 'organic' | 'affiliate' | 'endorse'
export type ProductStatusFilter = 'all' | 'active' | 'inactive'
export type ProductListingFilter = 'all' | ListingType

export interface AdminProduct {
  id: string
  name: string
  brand: string | null
  category: string
  key_ingredients: string[]
  skin_type_fit: string[]
  price_estimate: string | null
  marketplace_url: string | null
  image_url: string | null
  listing_type: ListingType
  sponsor_weight: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductFormState {
  id: string
  name: string
  brand: string
  category: string
  key_ingredients: string
  skin_type_fit: string[]
  price_estimate: string
  marketplace_url: string
  image_url: string
  listing_type: ListingType
  sponsor_weight: string
  is_active: boolean
}

export interface ProductFeedback {
  type: 'success' | 'error'
  message: string
}

export interface ProductMetrics {
  total: number
  active: number
  inactive: number
  sponsored: number
}

export const PRODUCT_CATEGORIES = [
  'Cleanser',
  'Toner',
  'Serum',
  'Moisturizer',
  'Sunscreen',
  'Treatment',
  'Exfoliant',
  'Mask',
  'Other',
] as const

export const SKIN_TYPE_FIT_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: 'Semua Tipe Kulit' },
  ...SKIN_TYPES.map((item) => ({ id: item.id, label: item.label })),
]

export const CANONICAL_SKIN_FIT_IDS = new Set(SKIN_TYPE_FIT_OPTIONS.map((item) => item.id))

export const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: '',
  name: '',
  brand: '',
  category: 'Serum',
  key_ingredients: '',
  skin_type_fit: ['all'],
  price_estimate: '',
  marketplace_url: '',
  image_url: '',
  listing_type: 'organic',
  sponsor_weight: '0',
  is_active: true,
}

export function getSafeHttpUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  return getSafeHttpUrl(raw) !== null
}

export function normalizeListingType(raw: string | null | undefined): ListingType {
  if (raw === 'affiliate' || raw === 'endorse') return raw
  return 'organic'
}

export function parseCommaList(raw: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of raw.split(',')) {
    const clean = part.trim()
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.add(key)
      result.push(clean)
    }
  }
  return result
}

export function uniqueStringList(raw: string[] | null | undefined): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of raw) {
    const clean = typeof item === 'string' ? item.trim() : ''
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.add(key)
      result.push(clean)
    }
  }
  return result
}

export function productToForm(product: AdminProduct): ProductFormState {
  const fits = uniqueStringList(product.skin_type_fit)
  return {
    id: product.id,
    name: product.name,
    brand: product.brand ?? '',
    category: product.category,
    key_ingredients: uniqueStringList(product.key_ingredients).join(', '),
    skin_type_fit: fits.length > 0 ? fits : ['all'],
    price_estimate: product.price_estimate ?? '',
    marketplace_url: product.marketplace_url ?? '',
    image_url: product.image_url ?? '',
    listing_type: normalizeListingType(product.listing_type),
    sponsor_weight: String(product.sponsor_weight ?? 0),
    is_active: product.is_active,
  }
}

export function getListingTypeMeta(listingType: ListingType): { label: string; badgeClass: string } {
  switch (listingType) {
    case 'endorse':
      return { label: 'Endorse', badgeClass: 'is-purple' }
    case 'affiliate':
      return { label: 'Affiliate', badgeClass: 'is-gold' }
    default:
      return { label: 'Organic', badgeClass: 'is-neutral' }
  }
}
