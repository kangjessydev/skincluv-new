import { describe, it, expect } from 'vitest'
import {
  evaluateMissionExpiry,
  getWibDateKey,
  getWibDateParts,
  getWibHour,
  getWibIsoWeekKey,
  isSameWibDay,
  isSameWibWeek,
  shiftWibDateKey,
} from '@/utils/wibTime'
import {
  buildCheckinDays,
  computePriorWibLoginStreak,
  mapDbMissionsToView,
} from '@/utils/missionHelpers'

describe('wibTime — Konversi Zona Waktu WIB (UTC+7) & ISO Week', () => {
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
  it('mengevaluasi misi harian berdasarkan hari kalender WIB', () => {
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

    // N = completed + 144 jam = 2026-06-14T00:00:00.000Z (masih Minggu minggu 24)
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

    // Custom cooldownHours (2 jam) masih minggu yang sama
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

    // Lintas minggu ISO walau < 144 jam tetap expired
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

  it('membiarkan misi one_time dan tipe lain tidak pernah kedaluwarsa', () => {
    expect(evaluateMissionExpiry('one_time', null, null, 24, new Date('2026-06-15T00:00:00.000Z'))).toEqual({
      progressExpired: false,
      claimExpired: false,
    })
  })
})

describe('missionHelpers — Streak WIB, Check-In 7 Hari & Mapping View', () => {
  it('menghitung prior login streak WIB berurutan dan mengabaikan entri duplikat/jeda/non-login', () => {
    const txs = [
      { amount: 5, type: 'mission_reward', notes: 'Daily Login Check-in', created_at: '2026-06-14T18:00:00.000Z' }, // 2026-06-15 WIB (hari ini, diabaikan untuk prior)
      { amount: 5, type: 'mission_reward', notes: 'Daily Login Check-in', created_at: '2026-06-14T02:00:00.000Z' }, // 2026-06-14 WIB
      { amount: 5, type: 'mission_reward', notes: 'Bonus Login Harian', created_at: '2026-06-14T10:00:00.000Z' }, // duplikat 2026-06-14 WIB
      { amount: 5, type: 'mission_reward', notes: 'Daily Login Check-in', created_at: '2026-06-13T05:00:00.000Z' }, // 2026-06-13 WIB
      { amount: 10, type: 'mission_reward', notes: 'Hadiah Scan Wajah', created_at: '2026-06-12T05:00:00.000Z' }, // bukan login -> memutus streak!
      { amount: 5, type: 'ai_usage', notes: 'Daily Login Check-in', created_at: '2026-06-11T05:00:00.000Z' }, // bukan mission_reward
      { amount: 5, type: 'mission_reward', notes: 'Daily Login Check-in', created_at: '2026-06-10T05:00:00.000Z' }, // tidak terhitung karena jeda 2026-06-12
    ]

    expect(computePriorWibLoginStreak(txs, 'Daily Login', '2026-06-15')).toBe(2)
    expect(computePriorWibLoginStreak([], undefined, '2026-06-15')).toBe(0)
  })

  it('membentuk 7 ubin check-in sesuai siklus pastStreakDays (0, 6, 7) dan status klaim hari ini', () => {
    const day1Unclaimed = buildCheckinDays(0, false, 5)
    expect(day1Unclaimed).toHaveLength(7)
    expect(day1Unclaimed[0]).toEqual({
      day: 1,
      label: 'H1',
      reward: '+5',
      isClaimed: false,
      isToday: true,
      isLocked: false,
    })
    expect(day1Unclaimed[1].isLocked).toBe(true)

    const day7Claimed = buildCheckinDays(6, true, 5)
    expect(day7Claimed.map((d) => d.isClaimed)).toEqual([true, true, true, true, true, true, true])
    expect(day7Claimed[6].isToday).toBe(true)
    expect(day7Claimed[6].isLocked).toBe(false)

    // Streak hari ke-8 berputar kembali ke H1
    const cycleReset = buildCheckinDays(7, false, 5)
    expect(cycleReset[0].isToday).toBe(true)
    expect(cycleReset[0].isClaimed).toBe(false)
    expect(cycleReset[1].isLocked).toBe(true)
  })

  it('memetakan DB missions menjadi MissionView dengan reset progres saat expired', () => {
    const now = new Date('2026-06-15T17:05:00.000Z') // 2026-06-16 00:05 WIB
    const mapped = mapDbMissionsToView(
      [
        {
          id: 'm1',
          slug: 'daily-face',
          name: 'Scan Wajah Harian',
          description: null,
          coin_reward: 10,
          target_count: 1,
          type: 'daily',
          cooldown_hours: 24,
          metadata: { action: 'face_scan' },
        },
        {
          id: 'm2',
          slug: 'profile-done',
          name: 'Lengkapi Profil',
          description: 'Sekali saja',
          coin_reward: 20,
          target_count: null,
          type: 'one_time',
          cooldown_hours: null,
          metadata: null,
        },
      ],
      [
        {
          mission_id: 'm1',
          current_count: 1,
          is_completed: true,
          last_activity: '2026-06-15T10:00:00.000Z', // 17:00 WIB (kemarin)
          completed_at: '2026-06-15T10:00:00.000Z',
        },
        {
          mission_id: 'm2',
          current_count: 1,
          is_completed: true,
          last_activity: '2026-06-01T10:00:00.000Z',
          completed_at: '2026-06-01T10:00:00.000Z',
        },
      ],
      now
    )

    expect(mapped[0]).toMatchObject({
      id: 'm1',
      progress: 0,
      target: 1,
      action: 'face_scan',
      is_claimed: false,
    })
    expect(mapped[1]).toMatchObject({
      id: 'm2',
      progress: 1,
      target: 1,
      is_claimed: true,
    })
  })
})
