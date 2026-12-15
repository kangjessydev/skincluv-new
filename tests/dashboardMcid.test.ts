import { describe, it, expect } from 'vitest'
import {
  cleanStatusLabel,
  evaluateComparisonSummary,
  getEnvironmentalWeather,
  getScoreVariant,
  getStatusVariant,
  getTimeOfDayGreeting,
  isNightHour,
  resolveMissionRoute,
} from '@/utils/dashboardHelpers'
import type { DashboardSkinAssessment } from '@/hooks/useDashboardData'

function makeAssessment(
  overrides: Partial<DashboardSkinAssessment> = {}
): DashboardSkinAssessment {
  return {
    has_face_scan: true,
    latest_score: 80,
    latest_status: 'Optimal',
    skin_type: 'combination',
    analysis_notes: null,
    latest_scanned_at: '2026-06-15T10:00:00.000Z',
    can_show_delta: true,
    delta_score: 6,
    trend_direction: 'improving',
    trend_label: 'Membaik',
    ...overrides,
  }
}

describe('evaluateComparisonSummary — Invarian 14 MCID 5 Poin & Batas 7 Hari', () => {
  const BASELINE_ISO = '2026-06-01T00:00:00.000Z'

  it('menandai rentang < 7 hari sebagai terlalu dini (BVA 6 hari vs 7 hari)', () => {
    const day6 = evaluateComparisonSummary(
      { id: 'b', score: 65, created_at: BASELINE_ISO },
      { id: 'l', score: 85, created_at: '2026-06-07T23:59:59.000Z' }
    )
    expect(day6.spanDays).toBe(6)
    expect(day6.isTooEarly).toBe(true)
    expect(day6.deltaScore).toBe(20)
    expect(day6.pillVariant).toBe('neutral')
    expect(day6.pillIcon).toBe('minus')
    expect(day6.badgeNote).toBe('Rentang < 7 Hari')
    expect(day6.pillLabel).toBe('+20 Poin')

    const day6Zero = evaluateComparisonSummary(
      { id: 'b', score: 70, created_at: BASELINE_ISO },
      { id: 'l', score: 70, created_at: '2026-06-04T00:00:00.000Z' }
    )
    expect(day6Zero.pillLabel).toBe('Stabil (0 Poin)')

    const day7 = evaluateComparisonSummary(
      { id: 'b', score: 65, created_at: BASELINE_ISO },
      { id: 'l', score: 70, created_at: '2026-06-08T00:00:00.000Z' }
    )
    expect(day7.spanDays).toBe(7)
    expect(day7.isTooEarly).toBe(false)
    expect(day7.pillVariant).toBe('positive')
  })

  it('menerapkan ambang MCID +/- 5 poin secara presisi (-5, -4, 0, +4, +5)', () => {
    const day10Iso = '2026-06-11T00:00:00.000Z'

    const minus5 = evaluateComparisonSummary(
      { id: 'b', score: 80, created_at: BASELINE_ISO },
      { id: 'l', score: 75, created_at: day10Iso }
    )
    expect(minus5.pillVariant).toBe('attention')
    expect(minus5.pillIcon).toBe('down')
    expect(minus5.pillLabel).toBe('-5 Poin')
    expect(minus5.badgeNote).toBe('Perlu Perhatian Barrier')

    const minus4 = evaluateComparisonSummary(
      { id: 'b', score: 80, created_at: BASELINE_ISO },
      { id: 'l', score: 76, created_at: day10Iso }
    )
    expect(minus4.pillVariant).toBe('neutral')
    expect(minus4.pillIcon).toBe('minus')
    expect(minus4.badgeNote).toBe('Stabil (Noise < 5 Poin)')

    const zero = evaluateComparisonSummary(
      { id: 'b', score: 80, created_at: BASELINE_ISO },
      { id: 'l', score: 80, created_at: day10Iso }
    )
    expect(zero.pillLabel).toBe('Stabil (0 Poin)')
    expect(zero.badgeNote).toBe('Stabil (Noise < 5 Poin)')

    const plus4 = evaluateComparisonSummary(
      { id: 'b', score: 80, created_at: BASELINE_ISO },
      { id: 'l', score: 84, created_at: day10Iso }
    )
    expect(plus4.pillVariant).toBe('neutral')
    expect(plus4.pillLabel).toBe('+4 Poin')
    expect(plus4.badgeNote).toBe('Stabil (Noise < 5 Poin)')

    const plus5 = evaluateComparisonSummary(
      { id: 'b', score: 80, created_at: BASELINE_ISO },
      { id: 'l', score: 85, created_at: day10Iso }
    )
    expect(plus5.pillVariant).toBe('positive')
    expect(plus5.pillIcon).toBe('up')
    expect(plus5.pillLabel).toBe('+5 Poin')
    expect(plus5.badgeNote).toBe('Kemajuan Bermakna (≥ 5 Poin)')
  })

  it('menyertakan referensi median 28 hari hanya bila can_show_delta=true & menjaga timestamp terbalik', () => {
    const withHint = evaluateComparisonSummary(
      { id: 'b', score: 70, created_at: BASELINE_ISO },
      { id: 'l', score: 78, created_at: '2026-06-15T00:00:00.000Z' },
      makeAssessment({ can_show_delta: true, delta_score: 6, trend_label: 'Membaik' })
    )
    expect(withHint.narrative).toContain('Referensi median 28 hari: Membaik (+6 poin).')

    const withoutHint = evaluateComparisonSummary(
      { id: 'b', score: 70, created_at: BASELINE_ISO },
      { id: 'l', score: 78, created_at: '2026-06-15T00:00:00.000Z' },
      makeAssessment({ can_show_delta: false, delta_score: null })
    )
    expect(withoutHint.narrative).not.toContain('Referensi median 28 hari')

    const reversed = evaluateComparisonSummary(
      { id: 'b', score: 70, created_at: '2026-06-20T00:00:00.000Z' },
      { id: 'l', score: 85, created_at: '2026-06-01T00:00:00.000Z' }
    )
    expect(reversed.spanDays).toBe(0)
    expect(reversed.isTooEarly).toBe(true)
  })
})

describe('dashboardHelpers — Batas Jam Sirkadian, Varian Skor & Routing Misi', () => {
  it('memetakan batas jam siang/malam dan sapaan WIB dengan presisi', () => {
    expect(isNightHour(3)).toBe(true)
    expect(isNightHour(4)).toBe(false)
    expect(isNightHour(17)).toBe(false)
    expect(isNightHour(18)).toBe(true)

    expect(getTimeOfDayGreeting(3)).toBe('malam')
    expect(getTimeOfDayGreeting(4)).toBe('pagi')
    expect(getTimeOfDayGreeting(10)).toBe('pagi')
    expect(getTimeOfDayGreeting(11)).toBe('siang')
    expect(getTimeOfDayGreeting(14)).toBe('siang')
    expect(getTimeOfDayGreeting(15)).toBe('sore')
    expect(getTimeOfDayGreeting(17)).toBe('sore')
    expect(getTimeOfDayGreeting(18)).toBe('malam')

    expect(getEnvironmentalWeather(4).timeLabel).toBe('Pagi Hari')
    expect(getEnvironmentalWeather(11).timeLabel).toBe('Siang Hari')
    expect(getEnvironmentalWeather(15).timeLabel).toBe('Sore Hari')
    expect(getEnvironmentalWeather(18).timeLabel).toBe('Malam Hari')
  })

  it('memetakan batas BVA skor 45 / 65 / 80 serta label status non-terapeutik', () => {
    expect(getScoreVariant(null)).toBe('neutral')
    expect(getScoreVariant(undefined)).toBe('neutral')
    expect(getScoreVariant(Number.NaN)).toBe('neutral')
    expect(getScoreVariant(44)).toBe('alert')
    expect(getScoreVariant(45)).toBe('attention')
    expect(getScoreVariant(64)).toBe('attention')
    expect(getScoreVariant(65)).toBe('good')
    expect(getScoreVariant(79)).toBe('good')
    expect(getScoreVariant(80)).toBe('optimal')

    expect(cleanStatusLabel(null)).toBe('Optimal')
    expect(cleanStatusLabel('Kondisi Optimal')).toBe('Optimal')
    expect(cleanStatusLabel('Cukup Baik')).toBe('Baik')
    expect(cleanStatusLabel('Perlu Perhatian')).toBe('Perhatian')
    expect(cleanStatusLabel('Peringatan Barrier')).toBe('Waspada')
    expect(cleanStatusLabel('Lainnya')).toBe('Normal')

    expect(getStatusVariant(null)).toBe('neutral')
    expect(getStatusVariant('Optimal')).toBe('optimal')
    expect(getStatusVariant('Waspada')).toBe('attention')
    expect(getStatusVariant('Kritis')).toBe('alert')
  })

  it('mengarahkan rute misi berdasarkan action lalu slug fallback', () => {
    const base = { id: '1', name: 'Misi', coin_reward: 5, current_count: 0, target_count: 1, is_completed: false }
    expect(resolveMissionRoute({ ...base, action: 'face_scan' })).toBe('/face-scan')
    expect(resolveMissionRoute({ ...base, slug: 'daily-ingredient-check' })).toBe('/ingredient-scan')
    expect(resolveMissionRoute({ ...base, action: 'chatbot' })).toBe('/chatbot')
    expect(resolveMissionRoute({ ...base, slug: 'complete-skin-profile' })).toBe('/profile')
    expect(resolveMissionRoute({ ...base, action: 'daily_login', slug: 'login' })).toBe('/missions')
  })
})
