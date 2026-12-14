import { getWibDateKey, getWibDateParts, shiftWibDateKey } from '@/utils/wibTime'
import type { FinancialPeriod, PeriodRange } from './types'

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const WIB_DATETIME_LOCAL_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function wibBoundaryIso(year: number, month: number, day: number, endOfDay: boolean): string {
  const timePart = endOfDay ? '23:59:59.999' : '00:00:00.000'
  return `${year}-${pad2(month)}-${pad2(day)}T${timePart}+07:00`
}

function wibKeyBoundaryIso(dateKey: string, endOfDay: boolean): string {
  const timePart = endOfDay ? '23:59:59.999' : '00:00:00.000'
  return `${dateKey}T${timePart}+07:00`
}

function daysInCalendarMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function prevCalendarMonth(year: number, month: number, offsetMonths: number): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 - offsetMonths, 1))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

function diffDaysInclusive(startKey: string, endKey: string): number {
  const startMs = new Date(`${startKey}T00:00:00Z`).getTime()
  const endMs = new Date(`${endKey}T00:00:00Z`).getTime()
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return 1
  return Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1)
}

export function getDefaultCustomDates(now: Date = new Date()): { start: string; end: string } {
  const { year, month } = getWibDateParts(now)
  return {
    start: `${year}-${pad2(month)}-01`,
    end: getWibDateKey(now),
  }
}

export function buildWibPeriodRange(
  period: FinancialPeriod,
  customStartDate: string,
  customEndDate: string,
  now: Date = new Date()
): PeriodRange {
  const { year, month, day } = getWibDateParts(now)
  const todayKey = getWibDateKey(now)

  if (period === 'MTD') {
    const prev = prevCalendarMonth(year, month, 1)
    const prevTargetDay = Math.min(day, daysInCalendarMonth(prev.year, prev.month))
    return {
      startIso: wibBoundaryIso(year, month, 1, false),
      endIso: now.toISOString(),
      prevStartIso: wibBoundaryIso(prev.year, prev.month, 1, false),
      prevEndIso: wibBoundaryIso(prev.year, prev.month, prevTargetDay, true),
      daysInPeriod: Math.max(1, day),
      label: `Bulan Berjalan (${MONTH_NAMES_ID[month - 1]} ${year})`,
      comparisonLabel: `Bulan Lalu (${MONTH_NAMES_ID[prev.month - 1]} ${prev.year}) s/d Tgl ${prevTargetDay}`,
      isValidCustomRange: true,
    }
  }

  if (period === 'LAST_MONTH') {
    const curr = prevCalendarMonth(year, month, 1)
    const prev = prevCalendarMonth(year, month, 2)
    return {
      startIso: wibBoundaryIso(curr.year, curr.month, 1, false),
      endIso: wibBoundaryIso(curr.year, curr.month, daysInCalendarMonth(curr.year, curr.month), true),
      prevStartIso: wibBoundaryIso(prev.year, prev.month, 1, false),
      prevEndIso: wibBoundaryIso(prev.year, prev.month, daysInCalendarMonth(prev.year, prev.month), true),
      daysInPeriod: daysInCalendarMonth(curr.year, curr.month),
      label: `Bulan Kemarin Penuh (${MONTH_NAMES_ID[curr.month - 1]} ${curr.year})`,
      comparisonLabel: `2 Bulan Lalu (${MONTH_NAMES_ID[prev.month - 1]} ${prev.year})`,
      isValidCustomRange: true,
    }
  }

  if (period === 'LAST_30_DAYS') {
    const startKey = shiftWibDateKey(todayKey, -29)
    const prevEndKey = shiftWibDateKey(startKey, -1)
    const prevStartKey = shiftWibDateKey(prevEndKey, -29)
    return {
      startIso: wibKeyBoundaryIso(startKey, false),
      endIso: now.toISOString(),
      prevStartIso: wibKeyBoundaryIso(prevStartKey, false),
      prevEndIso: wibKeyBoundaryIso(prevEndKey, true),
      daysInPeriod: 30,
      label: '30 Hari Terakhir (WIB)',
      comparisonLabel: '30 Hari Sebelumnya (WIB)',
      isValidCustomRange: true,
    }
  }

  if (period === 'CUSTOM') {
    const isValidFormat = /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) && /^\d{4}-\d{2}-\d{2}$/.test(customEndDate)
    if (!isValidFormat || customStartDate > customEndDate) {
      return {
        startIso: wibKeyBoundaryIso(todayKey, false),
        endIso: wibKeyBoundaryIso(todayKey, true),
        prevStartIso: null,
        prevEndIso: null,
        daysInPeriod: 1,
        label: 'Rentang Kustom Tidak Valid',
        comparisonLabel: '',
        isValidCustomRange: false,
      }
    }

    const durationDays = diffDaysInclusive(customStartDate, customEndDate)
    const prevEndKey = shiftWibDateKey(customStartDate, -1)
    const prevStartKey = shiftWibDateKey(prevEndKey, -(durationDays - 1))

    return {
      startIso: wibKeyBoundaryIso(customStartDate, false),
      endIso: wibKeyBoundaryIso(customEndDate, true),
      prevStartIso: wibKeyBoundaryIso(prevStartKey, false),
      prevEndIso: wibKeyBoundaryIso(prevEndKey, true),
      daysInPeriod: durationDays,
      label: `${customStartDate} s/d ${customEndDate} (WIB)`,
      comparisonLabel: `Periode Sebelumnya (${durationDays} hari)`,
      isValidCustomRange: true,
    }
  }

  return {
    startIso: null,
    endIso: null,
    prevStartIso: null,
    prevEndIso: null,
    daysInPeriod: 30,
    label: 'Sepanjang Waktu (Semua Data)',
    comparisonLabel: '',
    isValidCustomRange: true,
  }
}

export function toWibDateTimeLocalInput(input?: string | Date | null): string {
  const date = input ? (input instanceof Date ? input : new Date(input)) : new Date()
  const safe = Number.isFinite(date.getTime()) ? date : new Date()
  const parts = WIB_DATETIME_LOCAL_FMT.formatToParts(safe)
  const map: Record<string, string> = {}
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value
  }
  const hour = map.hour === '24' ? '00' : map.hour || '00'
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`
}

export function fromWibDateTimeLocalInput(localVal: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(localVal.trim())
  if (!match) return null
  const isoWithWibOffset = `${match[1]}:00+07:00`
  const parsed = new Date(isoWithWibOffset)
  return Number.isFinite(parsed.getTime()) ? isoWithWibOffset : null
}
