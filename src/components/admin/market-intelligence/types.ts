import { getSkinTypeLabel } from '@/utils/skinProfileOptions'

export interface CorrelationItem {
  id: string
  skin_concern: string
  skin_type: string
  product_name: string
  brand: string | null
  category: string | null
  associated_ingredients: string[]
  source_feature: string
  occurrence_count: number
  last_occurred_at: string
}

export interface SkinTypeItem {
  skin_type: string
  count: number
  percentage: number
}

export interface SkinConcernItem {
  concern: string
  count: number
  percentage: number
}

export interface TopProductItem {
  product_name: string
  brand: string
  category: string | null
  scan_hit_count: number
  overall_safety_score: number | null
}

export interface AiTelemetry {
  total_requests: number
  success_count: number
  error_count: number
  rejected_no_face_count: number
  avg_latency_ms: number
  positive_feedback: number
  negative_feedback: number
}

export interface IntelligenceData {
  total_profiles: number
  skin_types: SkinTypeItem[]
  skin_concerns: SkinConcernItem[]
  top_products: TopProductItem[]
  ai_telemetry: AiTelemetry
}

export const DEFAULT_CONCERN_FILTERS: readonly string[] = [
  'Jerawat',
  'Flek Hitam',
  'Kulit Kusam',
  'Pori-pori Besar',
  'Skin Barrier Rusak',
  'Anti-Aging',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of value) {
    const clean = typeof item === 'string' ? item.trim() : ''
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.add(key)
      out.push(clean)
    }
  }
  return out
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, value))
}

export function parseIntelligenceData(raw: unknown): IntelligenceData {
  const root = isRecord(raw) ? raw : {}
  const rawSkinTypes = Array.isArray(root.skin_types) ? root.skin_types : []
  const rawConcerns = Array.isArray(root.skin_concerns) ? root.skin_concerns : []
  const rawProducts = Array.isArray(root.top_products) ? root.top_products : []
  const tel = isRecord(root.ai_telemetry) ? root.ai_telemetry : {}

  return {
    total_profiles: Math.max(0, Math.floor(toFiniteNumber(root.total_profiles))),
    skin_types: rawSkinTypes.filter(isRecord).map((row) => ({
      skin_type: typeof row.skin_type === 'string' ? row.skin_type : 'unknown',
      count: Math.max(0, Math.floor(toFiniteNumber(row.count))),
      percentage: clampPercent(toFiniteNumber(row.percentage)),
    })),
    skin_concerns: rawConcerns.filter(isRecord).map((row) => ({
      concern: typeof row.concern === 'string' ? row.concern : 'Lainnya',
      count: Math.max(0, Math.floor(toFiniteNumber(row.count))),
      percentage: clampPercent(toFiniteNumber(row.percentage)),
    })),
    top_products: rawProducts.filter(isRecord).map((row) => ({
      product_name: typeof row.product_name === 'string' ? row.product_name : 'Produk Tanpa Nama',
      brand: typeof row.brand === 'string' && row.brand.trim() ? row.brand : 'Tanpa Brand',
      category: typeof row.category === 'string' && row.category.trim() ? row.category : null,
      scan_hit_count: Math.max(0, Math.floor(toFiniteNumber(row.scan_hit_count))),
      overall_safety_score: toNullableNumber(row.overall_safety_score),
    })),
    ai_telemetry: {
      total_requests: Math.max(0, Math.floor(toFiniteNumber(tel.total_requests))),
      success_count: Math.max(0, Math.floor(toFiniteNumber(tel.success_count))),
      error_count: Math.max(0, Math.floor(toFiniteNumber(tel.error_count))),
      rejected_no_face_count: Math.max(0, Math.floor(toFiniteNumber(tel.rejected_no_face_count))),
      avg_latency_ms: Math.max(0, toFiniteNumber(tel.avg_latency_ms)),
      positive_feedback: Math.max(0, Math.floor(toFiniteNumber(tel.positive_feedback))),
      negative_feedback: Math.max(0, Math.floor(toFiniteNumber(tel.negative_feedback))),
    },
  }
}

export function parseCorrelations(raw: unknown): CorrelationItem[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isRecord).map((row, fallbackOrder) => ({
    id:
      typeof row.id === 'string' && row.id
        ? row.id
        : `corr-${String(row.product_name ?? 'item')}-${fallbackOrder}`,
    skin_concern: typeof row.skin_concern === 'string' ? row.skin_concern : 'Umum',
    skin_type: typeof row.skin_type === 'string' && row.skin_type.trim() ? row.skin_type : 'Semua',
    product_name: typeof row.product_name === 'string' ? row.product_name : 'Produk Tanpa Nama',
    brand: typeof row.brand === 'string' ? row.brand : null,
    category: typeof row.category === 'string' ? row.category : null,
    associated_ingredients: toStringArray(row.associated_ingredients),
    source_feature: typeof row.source_feature === 'string' ? row.source_feature : 'chatbot',
    occurrence_count: Math.max(0, Math.floor(toFiniteNumber(row.occurrence_count))),
    last_occurred_at: typeof row.last_occurred_at === 'string' ? row.last_occurred_at : '',
  }))
}

export function getSkinTypeMeta(rawSkinType: string): { label: string; toneClass: string } {
  const key = rawSkinType.toLowerCase().trim()
  switch (key) {
    case 'oily':
      return { label: getSkinTypeLabel('oily'), toneClass: 'ami-tone-oily' }
    case 'combination':
      return { label: getSkinTypeLabel('combination'), toneClass: 'ami-tone-combination' }
    case 'dry':
      return { label: getSkinTypeLabel('dry'), toneClass: 'ami-tone-dry' }
    case 'sensitive':
      return { label: getSkinTypeLabel('sensitive'), toneClass: 'ami-tone-sensitive' }
    case 'normal':
      return { label: getSkinTypeLabel('normal'), toneClass: 'ami-tone-normal' }
    default:
      return { label: getSkinTypeLabel(rawSkinType, { fallback: 'Lainnya' }), toneClass: 'ami-tone-default' }
  }
}

export function getSourceFeatureLabel(sourceFeature: string): string {
  switch (sourceFeature) {
    case 'ingredient_scan':
      return 'Analisis Komposisi'
    case 'face_scan':
    case 'face_analysis':
      return 'Skin Assessment'
    case 'chatbot':
      return 'Skinsistant AI'
    default:
      return sourceFeature
  }
}
