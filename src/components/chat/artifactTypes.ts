// src/components/chat/artifactTypes.ts
// Strict frontend contracts and narrow type guards for Skinsistant 2.0 interactive skincare artifacts.

export interface ConflictMatrixPair {
  ingredient_a: string
  ingredient_b: string
  severity: 'hindari' | 'pisahkan' | 'hati'
  risk_title: string
  clinical_action: string
  bpom_warning?: string | null
}

export interface ConflictMatrixPayload {
  pairs: ConflictMatrixPair[]
  source_label: string
}

export interface RoutineStepItem {
  order: number
  step: string
  product_type: string
  key_active?: string
  note?: string
}

export interface RoutinePlanPayload {
  title: string
  skin_type?: string
  am: RoutineStepItem[]
  pm: RoutineStepItem[]
  note?: string
}

export interface ProductComparisonItem {
  id: string
  name: string
  brand: string | null
  category: string
  key_ingredients: string[]
  skin_type_fit: string[]
  price_estimate: string | null
  marketplace_url: string | null
  listing_type: 'organic' | 'affiliate' | 'endorse'
}

export interface ProductComparisonPayload {
  title: string
  skin_type?: string
  products: ProductComparisonItem[]
}

export interface ChatAttachmentDescriptor {
  type:
    | 'face_scan_summary'
    | 'ingredient_scan_summary'
    | 'conflict_matrix'
    | 'routine_plan'
    | 'product_comparison'
    | string
  resource_id: string
  resource_version?: number
  payload?: ConflictMatrixPayload | RoutinePlanPayload | ProductComparisonPayload
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isConflictMatrixPayload(raw: unknown): raw is ConflictMatrixPayload {
  return isPlainObject(raw) && Array.isArray(raw.pairs) && raw.pairs.length > 0
}

export function isRoutinePlanPayload(raw: unknown): raw is RoutinePlanPayload {
  if (!isPlainObject(raw)) return false
  const amLen = Array.isArray(raw.am) ? raw.am.length : 0
  const pmLen = Array.isArray(raw.pm) ? raw.pm.length : 0
  return amLen > 0 || pmLen > 0
}

export function isProductComparisonPayload(raw: unknown): raw is ProductComparisonPayload {
  return isPlainObject(raw) && Array.isArray(raw.products) && raw.products.length > 0
}
