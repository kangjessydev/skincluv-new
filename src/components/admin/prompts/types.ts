export interface PromptFeatureItem {
  id: string
  slug: string
  name: string
  description: string | null
  is_active: boolean
}

export interface PromptVersionRecord {
  id: string
  feature_id: string
  version: number
  system_prompt: string
  notes: string | null
  is_active: boolean
  created_at: string
}

export interface PromptsFeedback {
  type: 'success' | 'error'
  message: string
}
