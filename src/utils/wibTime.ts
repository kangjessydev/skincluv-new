// src/utils/wibTime.ts
// Timezone-safe Asia/Jakarta (WIB, UTC+7) helpers synchronized with PostgreSQL Migration 093/095.

export interface WibDateParts {
  year: number
  month: number
  day: number
  hour: number
}

const WIB_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

function toValidDate(input?: Date | string | number): Date | null {
  if (input === undefined) return new Date()
  const d = input instanceof Date ? input : new Date(input)
  return Number.isFinite(d.getTime()) ? d : null
}

export function getWibDateParts(input?: Date | string | number): WibDateParts {
  const date = toValidDate(input) ?? new Date()
  const parts = WIB_PARTS_FORMATTER.formatToParts(date)
  const map: Record<string, number> = {}
  for (const part of parts) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day' || part.type === 'hour') {
      map[part.type] = Number.parseInt(part.value, 10)
    }
  }
  return {
    year: map.year || 1970,
    month: map.month || 1,
    day: map.day || 1,
    hour: (map.hour || 0) % 24,
  }
}

export function getWibDateKey(input?: Date | string | number): string {
  const { year, month, day } = getWibDateParts(input)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getWibMonthKey(input?: Date | string | number): string {
  const { year, month } = getWibDateParts(input)
  return `${year}-${String(month).padStart(2, '0')}`
}

export function getWibMonthStartIso(input?: Date | string | number): string {
  return `${getWibMonthKey(input)}-01T00:00:00+07:00`
}

export function getWibHour(input?: Date | string | number): number {
  return getWibDateParts(input).hour
}

export function shiftWibDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10))
  const utc = new Date(Date.UTC(y || 1970, (m || 1) - 1, (d || 1) + deltaDays))
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`
}

export function getWibIsoWeekKey(input?: Date | string | number): string {
  const { year, month, day } = getWibDateParts(input)
  const utc = new Date(Date.UTC(year, month - 1, day))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const isoYear = utc.getUTCFullYear()
  const yearStart = new Date(Date.UTC(isoYear, 0, 1))
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `${isoYear}_${String(weekNo).padStart(2, '0')}`
}

export function isSameWibDay(dateStr?: string | null, now: Date = new Date()): boolean {
  if (!dateStr || !toValidDate(dateStr)) return false
  return getWibDateKey(dateStr) === getWibDateKey(now)
}

export function isSameWibWeek(dateStr?: string | null, now: Date = new Date()): boolean {
  if (!dateStr || !toValidDate(dateStr)) return false
  return getWibIsoWeekKey(dateStr) === getWibIsoWeekKey(now)
}

export function evaluateMissionExpiry(
  type: string,
  lastActivity?: string | null,
  completedAt?: string | null,
  cooldownHours?: number | null,
  now: Date = new Date()
): { progressExpired: boolean; claimExpired: boolean } {
  if (type === 'daily') {
    const todayKey = getWibDateKey(now)
    const lastActKey = lastActivity && toValidDate(lastActivity) ? getWibDateKey(lastActivity) : null
    const completedKey = completedAt && toValidDate(completedAt) ? getWibDateKey(completedAt) : null
    const expiredByDay =
      !lastActKey || lastActKey < todayKey || (completedKey !== null && completedKey < todayKey)
    return {
      progressExpired: expiredByDay,
      claimExpired: !completedKey || completedKey < todayKey || expiredByDay,
    }
  }

  if (type === 'weekly') {
    const thisWeek = getWibIsoWeekKey(now)
    const refTimestamp = completedAt || lastActivity
    const refWeek = refTimestamp && toValidDate(refTimestamp) ? getWibIsoWeekKey(refTimestamp) : null
    const lastActWeek = lastActivity && toValidDate(lastActivity) ? getWibIsoWeekKey(lastActivity) : null
    const cooldownMs = (cooldownHours ?? 144) * 3_600_000
    const completedDate = completedAt ? toValidDate(completedAt) : null
    const cooldownElapsed = completedDate ? now.getTime() >= completedDate.getTime() + cooldownMs : false
    const expiredByWeek = !refWeek || refWeek !== thisWeek || cooldownElapsed
    return {
      progressExpired: expiredByWeek || !lastActWeek || lastActWeek !== thisWeek,
      claimExpired: !completedDate || expiredByWeek,
    }
  }

  return { progressExpired: false, claimExpired: false }
}
