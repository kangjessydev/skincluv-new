// src/utils/ledgerFormatters.ts
// Utilitas pemformatan tanggal WIB (Asia/Jakarta), pengelompokan bulan & kurs IDR yang NaN-safe.

import { getWibDateParts } from '@/utils/wibTime'

const SHORT_WIB_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

const BRIEF_WIB_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const MONTH_WIB_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  month: 'long',
  year: 'numeric',
})

function parseValidDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null
  const parsed = new Date(dateStr)
  return Number.isFinite(parsed.getTime()) ? parsed : null
}

export function formatWibShortDate(dateStr?: string | null): string {
  const date = parseValidDate(dateStr)
  return date ? SHORT_WIB_FMT.format(date) : '-'
}

export function formatWibBriefDate(dateStr?: string | null): string {
  const date = parseValidDate(dateStr)
  return date ? `${BRIEF_WIB_FMT.format(date)} WIB` : '-'
}

export function formatIdrCurrency(amount?: number | null): string {
  const safe = typeof amount === 'number' && Number.isFinite(amount) && amount !== 0 ? amount : 0
  if (safe < 0) return `-Rp ${Math.abs(safe).toLocaleString('id-ID')}`
  return `Rp ${safe.toLocaleString('id-ID')}`
}

export interface MonthGroup<T> {
  key: string
  label: string
  items: T[]
}

export function groupByWibMonth<T extends { created_at?: string | null }>(
  items: T[]
): MonthGroup<T>[] {
  const groups: Record<string, MonthGroup<T>> = {}

  for (const item of items) {
    const date = parseValidDate(item.created_at)
    let key = '0000-00'
    let label = 'Lainnya'

    if (date) {
      const { year, month } = getWibDateParts(date)
      key = `${year}-${String(month).padStart(2, '0')}`
      label = MONTH_WIB_FMT.format(date)
    }

    if (!groups[key]) {
      groups[key] = { key, label, items: [] }
    }
    groups[key].items.push(item)
  }

  return Object.values(groups).sort((a, b) => b.key.localeCompare(a.key))
}
