import type { Json } from '@/types/database'

export type MissionType = 'daily' | 'weekly' | 'one_time' | 'streak' | 'social'
export type MissionAction =
  | ''
  | 'face_scan'
  | 'ingredient_scan'
  | 'chatbot'
  | 'login'
  | 'complete_profile'
  | 'referral'
  | (string & {})

export type MissionTypeFilter = 'all' | MissionType
export type MissionStatusFilter = 'all' | 'active' | 'inactive'

export interface AdminMission {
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

export interface MissionFormState {
  id: string
  slug: string
  name: string
  description: string
  type: MissionType
  action: MissionAction
  streak_days: string
  coin_reward: string
  target_count: string
  cooldown_hours: string
  is_active: boolean
}

export interface MissionFeedback {
  type: 'success' | 'error'
  message: string
}

export interface MissionMetrics {
  total: number
  active: number
  triggered: number
  activeRewardPool: number
}

export const MISSION_TYPE_OPTIONS: ReadonlyArray<{ value: MissionType; label: string }> = [
  { value: 'daily', label: 'Harian (Daily)' },
  { value: 'weekly', label: 'Mingguan (Weekly)' },
  { value: 'one_time', label: 'Sekali (One-Time)' },
  { value: 'streak', label: 'Streak (Beruntun)' },
  { value: 'social', label: 'Sosial (Social)' },
]

export const MISSION_ACTION_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'Manual / Tanpa Trigger Otomatis' },
  { value: 'face_scan', label: 'Skin Assessment (/face-scan)' },
  { value: 'ingredient_scan', label: 'Analisis Komposisi (/ingredient-scan)' },
  { value: 'chatbot', label: 'Konsultasi Skinsistant AI (/chatbot)' },
  { value: 'login', label: 'Check-in / Login Harian (/missions)' },
  { value: 'complete_profile', label: 'Lengkapi Profil (/profile)' },
  { value: 'referral', label: 'Referral / Ajak Teman (/missions)' },
]

export const MISSION_SLUG_REGEX = /^[a-z0-9][a-z0-9_-]{1,63}$/

export const EMPTY_MISSION_FORM: MissionFormState = {
  id: '',
  slug: '',
  name: '',
  description: '',
  type: 'daily',
  action: '',
  streak_days: '',
  coin_reward: '10',
  target_count: '1',
  cooldown_hours: '',
  is_active: true,
}

export function normalizeMissionType(raw: string | null | undefined): MissionType {
  switch (raw) {
    case 'weekly':
    case 'one_time':
    case 'streak':
    case 'social':
      return raw
    default:
      return 'daily'
  }
}

export function normalizeMissionSlug(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '_')
}

function isPlainJsonRecord(value: Json | unknown): value is Record<string, Json | undefined> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function extractMissionMeta(metadata: Json): {
  action: string
  streakDays: string
  baseRecord: Record<string, Json>
} {
  if (!isPlainJsonRecord(metadata)) {
    return { action: '', streakDays: '', baseRecord: {} }
  }

  const baseRecord: Record<string, Json> = {}
  for (const [k, v] of Object.entries(metadata)) {
    if (v !== undefined) {
      baseRecord[k] = v
    }
  }

  const rawAction = typeof baseRecord.action === 'string' ? baseRecord.action.trim() : ''
  const rawStreak = baseRecord.streak_days
  const streakDays =
    typeof rawStreak === 'number' && Number.isFinite(rawStreak) && rawStreak > 0
      ? String(Math.floor(rawStreak))
      : ''

  return { action: rawAction, streakDays, baseRecord }
}

export function buildMissionMetadata(
  existingMetadata: Json,
  action: string,
  type: MissionType,
  streakDays: string
): Json {
  const { baseRecord } = extractMissionMeta(existingMetadata)
  const nextRecord: Record<string, Json> = { ...baseRecord }

  const cleanAction = action.trim()
  if (cleanAction) {
    nextRecord.action = cleanAction
  } else {
    delete nextRecord.action
  }

  const parsedStreak = Number(streakDays.trim())
  if (type === 'streak' && streakDays.trim() && Number.isInteger(parsedStreak) && parsedStreak >= 1) {
    nextRecord.streak_days = parsedStreak
  } else {
    delete nextRecord.streak_days
  }

  return nextRecord
}

export function missionToForm(mission: AdminMission): MissionFormState {
  const { action, streakDays } = extractMissionMeta(mission.metadata)
  return {
    id: mission.id,
    slug: mission.slug,
    name: mission.name,
    description: mission.description ?? '',
    type: normalizeMissionType(mission.type),
    action,
    streak_days: streakDays,
    coin_reward: String(mission.coin_reward),
    target_count: String(mission.target_count),
    cooldown_hours: mission.cooldown_hours !== null ? String(mission.cooldown_hours) : '',
    is_active: mission.is_active,
  }
}

export function getMissionTypeMeta(type: MissionType): { label: string; badgeClass: string } {
  switch (type) {
    case 'daily':
      return { label: 'Harian', badgeClass: 'is-teal' }
    case 'weekly':
      return { label: 'Mingguan', badgeClass: 'is-gold' }
    case 'streak':
      return { label: 'Streak', badgeClass: 'is-purple' }
    case 'social':
      return { label: 'Sosial', badgeClass: 'is-blue' }
    default:
      return { label: 'Sekali', badgeClass: 'is-neutral' }
  }
}

export function getMissionActionLabel(action: string): string {
  if (!action) return 'Manual'
  const match = MISSION_ACTION_OPTIONS.find((item) => item.value === action)
  return match ? match.label.split(' (/')[0] : action
}
