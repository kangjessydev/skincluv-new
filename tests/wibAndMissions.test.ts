import { describe, it, expect } from 'vitest'
import {
  evaluateMissionExpiry,
  getWibDateKey,
  getWibDateParts,
  getWibHour,
  getWibIsoWeekKey,
  getWibMonthKey,
  getWibMonthStartIso,
  isSameWibDay,
  isSameWibWeek,
  shiftWibDateKey,
} from '@/utils/wibTime'

describe('wibTime — Konversi Zona Waktu WIB (UTC+7), Bulan & ISO Week', () => {
  it('menangani batas pergantian hari tepat di tengah malam WIB (16:59:59Z vs 17:00:00Z)', () => {
    const beforeMidnightWib = '2026-06-15T16:59:59.000Z'
    const exactMidnightWib = '2026-06-15T17:00:00.000Z'

    expect(getWibDateParts(beforeMidnightWib)).toEqual({
      year: 2026,
      month: 6,
      day: 15,
      hour: 23,
    })
    expect(getWibDateKey(beforeMidnightWib)).toBe('2026-06-15')
    expect(getWibHour(beforeMidnightWib)).toBe(23)

    expect(getWibDateParts(exactMidnightWib)).toEqual({
      year: 2026,
      month: 6,
      day: 16,
      hour: 0,
    })
    expect(getWibDateKey(exactMidnightWib)).toBe('2026-06-16')
    expect(getWibHour(exactMidnightWib)).toBe(0)
  })

  it('menghitung kunci bulan WIB & awal bulan ISO secara akurat lintas batas tahun', () => {
    expect(getWibMonthKey('2026-12-31T16:59:59.000Z')).toBe('2026-12')
    expect(getWibMonthKey('2026-12-31T17:00:00.000Z')).toBe('2027-01')
    expect(getWibMonthStartIso('2026-12-31T17:00:00.000Z')).toBe('2027-01-01T00:00:00+07:00')
  })

  it('menggeser tanggal WIB melintasi bulan, tahun kabisat, non-kabisat, dan pergantian tahun', () => {
    expect(shiftWibDateKey('2024-03-01', -1)).toBe('2024-02-29')
    expect(shiftWibDateKey('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftWibDateKey('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftWibDateKey('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('mendeteksi hari WIB & pergantian minggu ISO tepat antara Minggu 23:59 WIB dan Senin 00:00 WIB', () => {
    const sundayEndWib = '2026-06-14T16:59:59.000Z' // Minggu 14 Jun 2026 23:59:59 WIB
    const mondayStartWib = '2026-06-14T17:00:00.000Z' // Senin 15 Jun 2026 00:00:00 WIB

    expect(getWibIsoWeekKey(sundayEndWib)).toBe('2026_24')
    expect(getWibIsoWeekKey(mondayStartWib)).toBe('2026_25')
    expect(isSameWibWeek(sundayEndWib, new Date('2026-06-08T00:00:00.000Z'))).toBe(true)
    expect(isSameWibWeek(sundayEndWib, new Date(mondayStartWib))).toBe(false)

    expect(isSameWibDay('2026-06-15T17:00:00.000Z', new Date('2026-06-16T16:59:59.000Z'))).toBe(true)
    expect(isSameWibDay(null, new Date(mondayStartWib))).toBe(false)
    expect(isSameWibDay('not-a-date', new Date(mondayStartWib))).toBe(false)
    expect(isSameWibWeek(undefined, new Date(mondayStartWib))).toBe(false)
    expect(isSameWibWeek('invalid', new Date(mondayStartWib))).toBe(false)
  })
})

describe('evaluateMissionExpiry — BVA Harian, Mingguan & One-Time', () => {
  it('mengevaluasi jendela harian berdasarkan hari kalender WIB', () => {
    const now = new Date('2026-06-15T17:30:00.000Z') // 2026-06-16 00:30 WIB

    expect(evaluateMissionExpiry('daily', '2026-06-15T17:05:00.000Z', null, null, now)).toEqual({
      progressExpired: false,
      claimExpired: true,
    })
    expect(
      evaluateMissionExpiry('daily', '2026-06-15T17:05:00.000Z', '2026-06-15T17:10:00.000Z', null, now)
    ).toEqual({
      progressExpired: false,
      claimExpired: false,
    })
    expect(
      evaluateMissionExpiry('daily', '2026-06-15T16:59:59.000Z', '2026-06-15T16:59:59.000Z', null, now)
    ).toEqual({
      progressExpired: true,
      claimExpired: true,
    })
    expect(evaluateMissionExpiry('daily', null, null, null, now)).toEqual({
      progressExpired: true,
      claimExpired: true,
    })
  })

  it('menerapkan BVA N-1 / N / N+1 pada cooldown mingguan 144 jam dan pergantian minggu ISO', () => {
    const completed = '2026-06-08T00:00:00.000Z' // Senin minggu 24

    expect(
      evaluateMissionExpiry('weekly', completed, completed, null, new Date('2026-06-13T23:59:59.999Z'))
    ).toEqual({
      progressExpired: false,
      claimExpired: false,
    })
    expect(
      evaluateMissionExpiry('weekly', completed, completed, null, new Date('2026-06-14T00:00:00.000Z'))
    ).toEqual({
      progressExpired: true,
      claimExpired: true,
    })
    expect(
      evaluateMissionExpiry('weekly', completed, completed, null, new Date('2026-06-14T00:00:00.001Z'))
    ).toEqual({
      progressExpired: true,
      claimExpired: true,
    })

    expect(
      evaluateMissionExpiry('weekly', completed, completed, 2, new Date('2026-06-08T01:59:59.999Z'))
    ).toEqual({
      progressExpired: false,
      claimExpired: false,
    })
    expect(
      evaluateMissionExpiry('weekly', completed, completed, 2, new Date('2026-06-08T02:00:00.000Z'))
    ).toEqual({
      progressExpired: true,
      claimExpired: true,
    })

    expect(
      evaluateMissionExpiry(
        'weekly',
        '2026-06-14T10:00:00.000Z',
        '2026-06-14T10:00:00.000Z',
        144,
        new Date('2026-06-14T17:00:00.000Z')
      )
    ).toEqual({
      progressExpired: true,
      claimExpired: true,
    })
  })

  it('membiarkan tipe one_time tidak pernah kedaluwarsa', () => {
    expect(evaluateMissionExpiry('one_time', null, null, 24, new Date('2026-06-15T00:00:00.000Z'))).toEqual({
      progressExpired: false,
      claimExpired: false,
    })
  })
})
