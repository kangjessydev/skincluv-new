import type { Json } from '@/types/database'

export type QualityTier = 'gold' | 'silver' | 'candidate'
export type FeatureFilterValue = 'all' | 'face_analysis' | 'ingredient_scan' | 'chatbot'
export type TierFilterValue = 'all' | QualityTier

export interface TrainingDatasetItem {
  id: string
  feature_slug: string
  system_prompt: string
  user_input: string
  ideal_response: Json
  quality_tier: QualityTier
  quality_score: number
  is_few_shot_exemplar: boolean
  domain_tags: string[]
  source_log_id: string | null
  created_at: string
}

export interface DatasetFeedback {
  type: 'success' | 'error'
  message: string
}

export interface DatasetMetrics {
  total: number
  gold: number
  silver: number
  exemplars: number
}

export interface DatasetExportPreview {
  lines: string[]
  exportedCount: number
  skippedCandidateCount: number
  redactionCount: number
}

export const FEATURE_FILTER_OPTIONS: ReadonlyArray<{ value: FeatureFilterValue; label: string }> = [
  { value: 'all', label: 'Semua Fitur' },
  { value: 'face_analysis', label: 'Skin Assessment' },
  { value: 'ingredient_scan', label: 'Analisis Komposisi' },
  { value: 'chatbot', label: 'Skinsistant AI' },
]

export const TIER_FILTER_OPTIONS: ReadonlyArray<{ value: TierFilterValue; label: string }> = [
  { value: 'all', label: 'Semua Tier Kualitas' },
  { value: 'gold', label: 'Gold Standard' },
  { value: 'silver', label: 'Silver' },
  { value: 'candidate', label: 'Candidate (Terblokir Ekspor)' },
]

export function normalizeQualityTier(raw: string | null | undefined): QualityTier {
  if (raw === 'gold' || raw === 'silver') return raw
  return 'candidate'
}

export function getFeatureLabel(slug: string): string {
  switch (slug) {
    case 'face_analysis':
      return 'Skin Assessment'
    case 'ingredient_scan':
      return 'Analisis Komposisi'
    case 'chatbot':
      return 'Skinsistant AI'
    default:
      return slug
  }
}

export function getTierBadgeMeta(tier: QualityTier): { label: string; badgeClass: string } {
  switch (tier) {
    case 'gold':
      return { label: 'Gold', badgeClass: 'is-gold' }
    case 'silver':
      return { label: 'Silver', badgeClass: 'is-blue' }
    default:
      return { label: 'Candidate', badgeClass: 'is-neutral' }
  }
}
