// invoke-ai/types.ts
// Strict TypeScript contracts for all invoke-ai pipelines and internal records.

export type FeatureSlug = 'face_validation' | 'face_analysis' | 'ingredient_scan' | 'chatbot'

export const ALLOWED_FEATURE_SLUGS = new Set<FeatureSlug>([
  'face_validation',
  'face_analysis',
  'ingredient_scan',
  'chatbot',
])

export type AIErrorCode =
  | 'AI_TEMPORARILY_UNAVAILABLE'
  | 'AI_RATE_LIMITED'
  | 'AI_INVALID_REQUEST'
  | 'AI_CONFIGURATION_ERROR'
  | 'AI_CONTENT_UNAVAILABLE'
  | 'AI_REQUEST_TIMEOUT'
  | 'AI_SERVICE_ERROR'
  | 'AI_OPERATION_UNKNOWN'
  | 'AI_OPERATION_DUPLICATE'

export interface AIErrorDTO {
  ok: false
  success: false
  error: {
    error_code: AIErrorCode
    is_transient: boolean
    retry_after_seconds: number | null
    credit_status: 'NOT_CHARGED' | 'RELEASED' | 'COMMITTED' | 'PENDING'
    message: string
    operation_id: string
  }
}

export interface IncomingMessage {
  role: 'user' | 'assistant'
  content: string | Array<{ text?: string; [key: string]: unknown }>
}

export interface SanitizedInputContext {
  image_base64?: string
  image_mime_type?: 'image/jpeg' | 'image/png' | 'image/webp'
  ingredient_text?: string
}

export interface ValidatedInvokeRequest {
  feature_slug: FeatureSlug
  messages: IncomingMessage[]
  input_context: SanitizedInputContext
  use_coins: boolean
  session_id?: string
  message_count: number
  operationRef: string
  force_reanalysis: boolean
  stream: boolean
}

export type ChatStageStep =
  | 'context'
  | 'ingredients'
  | 'scan_history'
  | 'clinical_rules'
  | 'web_search'
  | 'generating'

export interface ChatStageEvent {
  step: ChatStageStep
  status: 'running' | 'done' | 'skipped'
  label: string
  detail?: string
}

export type StageEmitter = (event: ChatStageEvent) => void

export interface FeatureRecord {
  id: string
  slug: string
  is_active: boolean
  credit_cost: number | null
}

export interface SubscriptionRecord {
  id: string
  tier_id: string | null
  quota_reset_at: string | null
  tier_slug: string | null
  tier_name: string | null
}

export interface PromptRecord {
  id: string
  system_prompt: string
  user_prompt: string | null
}

export interface ModelConfigRecord {
  id: string
  provider: 'google' | 'anthropic' | 'openai' | 'groq' | string
  model_name: string
  api_key_secret: string
  parameters: Record<string, unknown> | null
}

export interface ClinicalMemoryRow {
  memory_type: string
  entity: string
  clinical_fact: string
}

export interface RecommendedIngredientItem {
  name?: string
  ingredient?: string
  purpose?: string
  why_recommended?: string
  reason?: string
  priority?: 'essential' | 'recommended' | 'optional' | string
}

export interface ProductRecommendationItem {
  product_name: string
  brand?: string
  category: string
  priority_label?: string
  match_score: number | null
  key_ingredients?: string[]
  why_recommended: string
  price_estimate?: string
  priority?: string
  is_ingredient_recommendation?: boolean
}

export interface FaceAnalysisParsed {
  is_valid_face?: boolean
  overall_score?: number
  skin_status_title?: string
  skin_type?: string
  skin_concerns?: string[]
  analysis_notes?: string
  area_evaluations?: unknown[]
  recommended_ingredients?: Array<string | RecommendedIngredientItem>
  product_recommendations?: ProductRecommendationItem[]
  [key: string]: unknown
}

export interface IngredientBreakdownItem {
  name?: string
  badge?: string
  badgeLabel?: string
  comedogenic_score?: number
  is_drug_or_banned?: boolean
  is_hero_active?: boolean
  category?: string
  verified_by_skincluv?: boolean
  [key: string]: unknown
}

export interface DangerComboItem {
  pair?: string
  warning?: string
  clinical_action?: string
  [key: string]: unknown
}

export interface PersonalContraindicationItem {
  ingredient: string
  user_condition: string
  warning: string
  clinical_advice: string
}

export interface IngredientScanParsed {
  is_valid_skincare?: boolean
  product_name?: string
  brand?: string | null
  safety_score?: number
  total_ingredients?: number
  safe_count?: number
  caution_count?: number
  avoid_count?: number
  ingredients_breakdown?: IngredientBreakdownItem[]
  layering_guide?: {
    danger_combos?: DangerComboItem[]
    [key: string]: unknown
  }
  personal_contraindications?: PersonalContraindicationItem[]
  [key: string]: unknown
}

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

export type ChatAttachment =
  | {
      type: 'face_scan_summary' | 'ingredient_scan_summary'
      resource_id: string
      resource_version: number
    }
  | {
      type: 'conflict_matrix'
      resource_id: string
      resource_version: number
      payload: ConflictMatrixPayload
    }
  | {
      type: 'routine_plan'
      resource_id: string
      resource_version: number
      payload: RoutinePlanPayload
    }
  | {
      type: 'product_comparison'
      resource_id: string
      resource_version: number
      payload: ProductComparisonPayload
    }

export interface DatePeriod {
  start: string
  end: string
}

export interface VerifiedInteractionRow {
  ingredient_a: string
  ingredient_b: string
  severity: string
  risk_title: string
  risk_description?: string | null
  clinical_action: string
  bpom_warning?: string | null
}
