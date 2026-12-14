import type { Json } from '@/types/database'

export type FormulaVerifiedFilter = 'all' | 'verified' | 'unverified'

export interface ProductFormulaItem {
  id: string
  product_name: string
  brand: string | null
  category: string | null
  formula_hash: string
  ingredients_list: string[]
  ingredients_breakdown: Json
  overall_safety_score: number | null
  scan_hit_count: number
  estimated_tokens_saved: number
  is_verified: boolean
  created_at: string
  updated_at: string
}

export interface FormulaEditFormState {
  id: string
  product_name: string
  brand: string
  category: string
  overall_safety_score: string
  is_verified: boolean
}

export interface FormulaFeedback {
  type: 'success' | 'error'
  message: string
}

export const FORMULA_CATEGORIES = [
  'Cleanser',
  'Toner',
  'Serum',
  'Moisturizer',
  'Sunscreen',
  'Exfoliant',
  'Mask',
  'Essence',
  'Other',
] as const

export const EMPTY_FORMULA_EDIT_FORM: FormulaEditFormState = {
  id: '',
  product_name: '',
  brand: '',
  category: '',
  overall_safety_score: '',
  is_verified: false,
}

export function formulaToEditForm(item: ProductFormulaItem): FormulaEditFormState {
  return {
    id: item.id,
    product_name: item.product_name,
    brand: item.brand ?? '',
    category: item.category ?? '',
    overall_safety_score:
      item.overall_safety_score !== null ? String(item.overall_safety_score) : '',
    is_verified: item.is_verified,
  }
}
