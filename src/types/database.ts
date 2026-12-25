// ============================================================
// Skincluv — Database Types
// Generated manually from schema design. Update after running
// `supabase gen types typescript` once project is connected.
// ============================================================

import type { Database as GeneratedDatabase } from './database.types'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// ----------------------------------------------------------------
// Enums & Literals
// ----------------------------------------------------------------
export type SkinType = 'normal' | 'oily' | 'dry' | 'combination' | 'sensitive' | (string & {})
export type SkinConcern =
  | 'acne'
  | 'hyperpigmentation'
  | 'wrinkles'
  | 'dryness'
  | 'oiliness'
  | 'sensitivity'
  | 'redness'
  | 'dark_circles'
  | 'pores'
  | (string & {})

export type AiProvider =
  | 'google'
  | 'anthropic'
  | 'openai'
  | 'groq'
  | 'deepseek'
  | 'tavily'
  | (string & {})
export type FeatureSlug =
  | 'face_validation'
  | 'face_analysis'
  | 'ingredient_scan'
  | 'chatbot'
  | 'universal_ai'
  | (string & {})

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | (string & {})
export type CoinTransactionType = 'mission_reward' | 'ai_usage' | 'admin_adjustment' | (string & {})
export type MissionType = 'daily' | 'weekly' | 'one_time' | 'streak' | 'social'
export type AiRequestStatus = 'success' | 'error' | 'rejected_no_face' | 'rejected_no_quota'
export type ListingType = 'organic' | 'affiliate' | 'endorse'

// ----------------------------------------------------------------
// Table Row Types
// ----------------------------------------------------------------

export interface Profile {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  age_verified_at?: string | null
  chatbot_memory_consent?: boolean | null
  chatbot_scan_master_consent?: boolean | null
  chatbot_face_scan_consent?: boolean | null
  chatbot_product_scan_consent?: boolean | null
  chatbot_consent_updated_at?: string | null
  created_at: string
  updated_at: string
}

export interface SkinProfile {
  id: string
  user_id: string
  scan_image_url: string | null
  skin_type: SkinType
  skin_concerns: SkinConcern[]
  analysis_notes: string
  raw_ai_response: Json
  is_active: boolean
  created_at: string
}

export interface FaceScan {
  id: string
  user_id: string
  overall_score: number
  skin_status_title: string | null
  skin_type: string
  skin_concerns: string[]
  analysis_notes: string | null
  area_evaluations: Json
  product_recommendations: Json
  raw_ai_response: Json
  image_content_hash?: string | null
  analysis_version?: string
  is_repeat?: boolean
  created_at: string
}

export interface IngredientScan {
  id: string
  user_id: string
  product_name: string
  brand: string | null
  safety_score: number | null
  is_safe: boolean
  matched_concerns: string[]
  key_ingredients: string[]
  ingredients_breakdown: Json
  raw_ai_response: Json
  created_at: string
}

export interface AiFeature {
  id: string
  slug: FeatureSlug
  name: string
  description: string | null
  credit_cost: number
  is_active: boolean
  created_at: string
}

export interface PromptVersion {
  id: string
  feature_id: string
  version: number
  system_prompt: string
  user_prompt: string | null
  notes: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
}

export interface ModelConfig {
  id: string
  feature_id: string
  provider: AiProvider
  model_name: string
  api_key_secret: string
  parameters: Json
  is_active: boolean
  notes: string | null
  created_by: string | null
  created_at: string
}

export type BrandWidgetAccentToken = 'brand' | 'gold' | 'info' | 'purple' | 'success'

export interface BrandWidget {
  id: string
  owner_user_id?: string | null
  is_system_demo: boolean
  brand_slug: string
  brand_name: string
  logo_url: string | null
  wa_cs_url: string | null
  accent_token: BrandWidgetAccentToken
  is_published: boolean
  created_at?: string
  updated_at: string
}

export interface BrandWidgetProduct {
  id: string
  widget_id?: string
  product_name: string
  bpom_nie: string | null
  category: string
  inci_list: string[]
  skin_types: string[]
  buy_url: string
  price_idr: number
  is_active?: boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

export interface SubscriptionTier {
  id: string
  slug: string
  name: string
  price_idr: number
  original_price_idr?: number | null
  promo_ends_at?: string | null
  features: Json
  features_list?: string[] | null
  promo_badge?: string | null
  is_popular?: boolean | null
  is_active: boolean
  created_at: string
}

export interface Subscription {
  id: string
  user_id: string
  tier_id: string
  status: SubscriptionStatus
  started_at: string
  expires_at: string | null
  quota_reset_at: string
  payment_ref: string | null
  created_at: string
}

export interface QuotaConfig {
  id: string
  tier_id: string
  feature_id: string
  monthly_limit: number // -1 = unlimited
  updated_by: string | null
  updated_at: string
}

export interface QuotaUsage {
  id: string
  user_id: string
  feature_id: string
  subscription_id: string
  used_count: number
  period_start: string
  period_end: string
}

export interface CoinBalance {
  id: string
  user_id: string
  balance: number
  updated_at: string
}

export interface CoinTransaction {
  id: string
  user_id: string
  amount: number
  type: CoinTransactionType
  reference_id: string | null
  notes: string | null
  created_at: string
}

export interface Mission {
  id: string
  slug: string
  name: string
  description: string | null
  type: MissionType
  coin_reward: number
  target_count: number
  cooldown_hours: number | null
  is_active: boolean
  metadata: Json
  created_at: string
}

export interface UserMission {
  id: string
  user_id: string
  mission_id: string
  current_count: number
  is_completed: boolean
  completed_at: string | null
  last_activity: string | null
  next_available: string | null
  created_at: string
}

export interface AiRequestLog {
  id: string
  user_id: string
  feature_id: string
  prompt_version_id: string
  model_config_id: string
  provider_id?: string | null
  input_summary: string | null
  output_summary: string | null
  raw_output: Json
  input_tokens?: number | null
  output_tokens?: number | null
  tokens_used: number | null
  latency_ms: number | null
  cost_usd: number | null
  status: AiRequestStatus
  created_at: string
}

export interface ChatSession {
  id: string
  user_id: string
  title: string | null
  created_at: string
  last_activity: string
  updated_at?: string
}

export interface ChatMessage {
  id: string
  session_id: string
  user_id?: string | null
  role: 'user' | 'assistant'
  content: string
  metadata?: Json
  created_at: string
}

export interface XenditWebhook {
  id: string
  xendit_event_id: string
  event_type: string
  payload: Json
  processed: boolean
  processed_at: string | null
  created_at: string
}

export interface RateLimitLog {
  id: string
  user_id: string
  feature_slug: FeatureSlug
  requested_at: string
}

export interface TripayInvoice {
  id: string
  merchant_ref: string
  reference: string | null
  user_id: string | null
  amount_idr: number
  total_amount_idr?: number | null
  plan: string
  status: 'UNPAID' | 'PAID' | 'FAILED' | 'REFUND' | 'EXPIRED'
  checkout_url: string | null
  pay_url: string | null
  qr_url: string | null
  expired_at: string | null
  paid_at?: string | null
  settlement_type?: string | null
  admin_notes?: string | null
  settled_by?: string | null
  created_at: string
  updated_at: string
}

export interface SkincareIngredient {
  id: string
  canonical_name: string
  inci_name: string | null
  aliases: string[]
  category: string
  safety_rating: 'aman' | 'hati' | 'hindari'
  comedogenic_rating: number
  description: string | null
  common_functions: string[]
  incompatible_with: string[]
  occurrence_count: number
  is_verified: boolean
  is_drug_only?: boolean | null
  is_banned_substance?: boolean | null
  photosensitizing?: boolean | null
  pregnancy_safe?: boolean | null
  usage_time?: 'am' | 'pm' | 'both' | (string & {}) | null
  created_at: string
  updated_at: string
}

export interface SkincareProductFormula {
  id: string
  product_name: string
  brand: string | null
  category: string | null
  formula_hash: string
  ingredients_list: string[]
  ingredients_breakdown: Json
  overall_safety_score: number
  scan_hit_count: number
  estimated_tokens_saved: number
  is_verified: boolean
  created_at: string
  updated_at: string
}

export interface UserClinicalMemory {
  id: string
  user_id: string
  memory_type: 'allergy' | 'sensitivity' | 'treatment_reaction' | 'preference' | 'skin_trend'
  entity: string
  clinical_fact: string
  confidence_score: number
  source_feature: 'chatbot' | 'face_analysis' | 'ingredient_scan'
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AiTrainingDataset {
  id: string
  feature_slug: string
  system_prompt: string
  user_input: string
  ideal_response: Json
  quality_tier: 'gold' | 'silver' | 'candidate'
  quality_score: number
  is_few_shot_exemplar: boolean
  domain_tags: string[]
  source_log_id: string | null
  created_at: string
}

export interface AdminAuditLog {
  id: string
  actor_id: string | null
  actor_email: string | null
  actor_role: string | null
  action: string
  target_type: string
  target_id: string | null
  details: Json
  created_at: string
}

export interface ActiveSubscription {
  id: string
  user_id: string
  tier_id: string
  status: string
  started_at: string
  expires_at: string | null
  quota_reset_at: string
  payment_ref: string | null
  created_at: string
  tier_slug: string
  tier_name: string
  price_idr: number
  tier_features: Json
}

export interface ProviderBalance {
  provider_id: string
  provider_name: string
  billing_type: string
  currency: string
  total_paid_idr: number
  total_credited_usd: number
  total_credited_tokens: number
  total_cost_usd: number
  total_tokens_used: number
  remaining_balance: number | null
  average_effective_rate_idr: number | null
}

export interface AiProviderRecord {
  id: string
  name: string
  billing_type: 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier' | (string & {})
  category: 'llm' | 'search' | 'email' | 'infra' | 'marketing' | 'other' | (string & {})
  currency: string
  website_url: string | null
  is_active: boolean
  created_at: string
}

export interface ProviderDeposit {
  id: string
  provider_id: string
  amount_paid_idr: number
  amount_paid_usd: number | null
  credited_amount_usd: number | null
  credited_tokens: number | null
  effective_rate_idr: number | null
  invoice_number: string | null
  payment_method: string | null
  notes: string | null
  deposited_at: string
  created_by: string | null
  created_at: string
}

export interface SkincluvHandbook {
  id: string
  slug: string
  canonical_name: string
  aliases: string[]
  category: string
  description: string
  what_it_is_not: string
  workflow: string | null
  is_published: boolean
  last_reviewed: string
  created_at: string
}

export interface ContactMessage {
  id: string
  user_id: string | null
  name: string
  email: string
  category: string
  message: string
  status: 'open' | 'in_progress' | 'resolved'
  admin_notes?: string | null
  created_at: string
  updated_at?: string
}

export interface AiFeedback {
  id: string
  log_id: string
  user_id: string
  feedback: -1 | 0 | 1
  created_at: string
}

export interface ChatSessionSummary {
  id: string
  session_id: string
  user_id: string
  summary_text: string
  message_count_at_summary: number
  created_at: string
  updated_at: string
}

// ----------------------------------------------------------------
// Supabase Database interface (for typed client)
// ----------------------------------------------------------------
export type Database = GeneratedDatabase
