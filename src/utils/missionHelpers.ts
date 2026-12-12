// src/utils/missionHelpers.ts
// Pure WIB streak, expiry & check-in tile helpers shared with useMissionsData.

import { evaluateMissionExpiry, getWibDateKey, shiftWibDateKey } from '@/utils/wibTime'

export interface MissionView {
  id: string
  slug: string
  title: string
  description: string | null
  reward_coins: number
  progress: number
  target: number
  type: 'daily' | 'weekly' | 'one_time' | 'streak' | 'social'
  action?: string
  is_claimed: boolean
}

export interface CheckinDayItem {
  day: number
  label: string
  reward: string
  isClaimed: boolean
  isToday: boolean
  isLocked: boolean
}

export interface ClaimFeedback {
  type: 'success' | 'error'
  message: string
}

interface RawMissionRow {
  id: string
  slug: string
  name: string
  description: string | null
  coin_reward: number
  target_count: number | null
  type: string
  cooldown_hours: number | null
  metadata: unknown
}

interface RawUserMissionRow {
  mission_id: string
  current_count: number | null
  is_completed: boolean | null
  last_activity: string | null
  completed_at: string | null
}

interface RawCoinTxRow {
  amount: number
  type: string
  notes: string | null
  created_at: string
}

export function computePriorWibLoginStreak(
  coinTx: RawCoinTxRow[],
  dailyLoginName: string | undefined,
  todayWibKey: string
): number {
  const loginNameLower = (dailyLoginName || 'login').toLowerCase()
  const loginClaimDates = new Set(
    coinTx
      .filter((tx) => {
        if (tx.type !== 'mission_reward') return false
        const note = String(tx.notes || '').toLowerCase()
        return note.includes(loginNameLower) || note.includes('login')
      })
      .map((tx) => getWibDateKey(tx.created_at))
      .filter(Boolean)
  )

  let consecutivePriorDays = 0
  for (let i = 1; i <= 365; i++) {
    const prevDayKey = shiftWibDateKey(todayWibKey, -i)
    if (loginClaimDates.has(prevDayKey)) {
      consecutivePriorDays++
    } else {
      break
    }
  }
  return consecutivePriorDays
}

export function mapDbMissionsToView(
  dbMissions: RawMissionRow[],
  userMissions: RawUserMissionRow[],
  nowDate: Date
): MissionView[] {
  return dbMissions.map((m) => {
    const userProg = userMissions.find((um) => um.mission_id === m.id)
    const { progressExpired, claimExpired } = evaluateMissionExpiry(
      m.type,
      userProg?.last_activity,
      userProg?.completed_at,
      m.cooldown_hours,
      nowDate
    )

    return {
      id: m.id,
      slug: m.slug,
      title: m.name,
      description: m.description,
      reward_coins: m.coin_reward,
      progress: progressExpired ? 0 : (userProg?.current_count ?? 0),
      target: m.target_count ?? 1,
      type: m.type as MissionView['type'],
      action: (m.metadata as Record<string, unknown> | null)?.action as string | undefined,
      is_claimed: claimExpired ? false : (userProg?.is_completed ?? false),
    }
  })
}

export function buildCheckinDays(
  pastStreakDays: number,
  isClaimedToday: boolean,
  dailyReward: number
): CheckinDayItem[] {
  const cycleDay = (pastStreakDays % 7) + 1
  const flatReward = `+${dailyReward}`

  return Array.from({ length: 7 }, (_, idx) => {
    const dayNum = idx + 1
    const isPast = dayNum < cycleDay
    const isToday = dayNum === cycleDay
    return {
      day: dayNum,
      label: `H${dayNum}`,
      reward: flatReward,
      isClaimed: isPast || (isToday && isClaimedToday),
      isToday,
      isLocked: dayNum > cycleDay,
    }
  })
}
