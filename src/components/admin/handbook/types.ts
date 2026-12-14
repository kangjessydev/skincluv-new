export type HandbookStatusFilter = 'all' | 'published' | 'draft'

export interface HandbookEntry {
  id: string
  slug: string
  canonical_name: string
  aliases: string[]
  category: string
  description: string
  what_it_is_not: string
  workflow: string | null
  is_published: boolean
  last_reviewed: string | null
  created_at: string
}

export interface HandbookFormState {
  id: string
  slug: string
  canonical_name: string
  aliases: string
  category: string
  description: string
  what_it_is_not: string
  workflow: string
  is_published: boolean
}

export interface HandbookFeedback {
  type: 'success' | 'error'
  message: string
}

export const EMPTY_HANDBOOK_FORM: HandbookFormState = {
  id: '',
  slug: '',
  canonical_name: '',
  aliases: '',
  category: 'feature',
  description: '',
  what_it_is_not: '',
  workflow: '',
  is_published: true,
}

export interface HandbookCategoryConfig {
  label: string
  badgeModifier: string
}

export const HANDBOOK_CATEGORIES: Record<string, HandbookCategoryConfig> = {
  feature: { label: 'Fitur Inti', badgeModifier: 'is-teal' },
  billing: { label: 'Tagihan & AI Credits', badgeModifier: 'is-gold' },
  subscription: { label: 'Paket Akses', badgeModifier: 'is-gold' },
  gamification: { label: 'Gamifikasi & Misi', badgeModifier: 'is-purple' },
  policy: { label: 'Kebijakan & Privasi', badgeModifier: 'is-purple' },
  profile: { label: 'Profil Pengguna', badgeModifier: 'is-rose' },
  architecture: { label: 'Arsitektur & Akun', badgeModifier: 'is-purple' },
  clinical: { label: 'Panduan Evaluasi Kulit', badgeModifier: 'is-teal' },
}
