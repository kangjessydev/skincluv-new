// src/utils/dashboardHelpers.ts
// Helpers for WIB circadian rhythm, status variants, mission routing & MCID comparison (Invariants 13, 14, 19).

import type {
  DashboardFaceTrendPoint,
  DashboardMissionItem,
  DashboardSkinAssessment,
} from '@/hooks/useDashboardData'
import type { ScoreRingVariant } from '@/components/ui'

const DISMISS_APP_BANNER_KEY = 'skincluv_dismiss_app_banner'

export interface EnvironmentalWeather {
  temp: string
  uvIndex: string
  timeLabel: string
  tip: string
}

export interface ComparisonSummary {
  deltaScore: number
  spanDays: number
  isTooEarly: boolean
  pillVariant: 'positive' | 'neutral' | 'attention'
  pillIcon: 'up' | 'down' | 'minus'
  pillLabel: string
  badgeNote: string
  narrative: string
}

export function isNightHour(hour: number): boolean {
  return hour >= 18 || hour < 4
}

export function getTimeOfDayGreeting(hour: number): string {
  if (hour >= 4 && hour < 11) return 'pagi'
  if (hour >= 11 && hour < 15) return 'siang'
  if (hour >= 15 && hour < 18) return 'sore'
  return 'malam'
}

/**
 * @deprecated Tidak lagi dipanggil di UI `/dashboard` (Fase B — bubble cuaca palsu dihapus).
 * Dipertahankan sementara demi kompatibilitas `tests/dashboardMcid.test.ts`.
 */
export function getEnvironmentalWeather(hour: number): EnvironmentalWeather {
  if (hour >= 4 && hour < 11) {
    return {
      temp: 'Ritme Pagi',
      uvIndex: 'Fokus Proteksi UV',
      timeLabel: 'Pagi Hari',
      tip: 'Pagi yang segar bestie! Sebelum beraktivitas di luar, pastikan aplikasikan sunscreen minimal SPF 30–50 secara merata ya.',
    }
  }
  if (hour >= 11 && hour < 15) {
    return {
      temp: 'Ritme Siang',
      uvIndex: 'Puncak Sinar Tropis',
      timeLabel: 'Siang Hari',
      tip: 'Jam puncak paparan sinar matahari tropis bestie! Jaga hidrasi dan jangan lupa re-apply sunscreen jika beraktivitas di luar ruangan.',
    }
  }
  if (hour >= 15 && hour < 18) {
    return {
      temp: 'Ritme Sore',
      uvIndex: 'Fase Pemulihan',
      timeLabel: 'Sore Hari',
      tip: 'Matahari mulai teduh bestie. Segera bersihkan wajah dari keringat dan polusi setelah selesai beraktivitas seharian!',
    }
  }
  return {
    temp: 'Ritme Malam',
    uvIndex: 'Regenerasi Barrier',
    timeLabel: 'Malam Hari',
    tip: 'Waktunya istirahat bestie. Optimalkan regenerasi skin barrier malam ini dengan double cleansing dan moisturizer yang menenangkan!',
  }
}

export function cleanStatusLabel(status?: string | null): string {
  if (!status) return 'Optimal'
  const s = status.toLowerCase()
  if (s.includes('optimal') || s.includes('sehat')) return 'Optimal'
  if (s.includes('baik')) return 'Baik'
  if (s.includes('perhatian') || s.includes('waspada')) return 'Perhatian'
  if (s.includes('kritis') || s.includes('bahaya') || s.includes('peringatan')) return 'Waspada'
  return 'Normal'
}

export type StatusVariant = 'optimal' | 'attention' | 'alert' | 'neutral'

export function getStatusVariant(status?: string | null): StatusVariant {
  if (!status) return 'neutral'
  const s = status.toLowerCase()
  if (s.includes('optimal') || s.includes('baik') || s.includes('sehat')) return 'optimal'
  if (s.includes('perhatian') || s.includes('waspada')) return 'attention'
  if (s.includes('kritis') || s.includes('bahaya') || s.includes('peringatan')) return 'alert'
  return 'neutral'
}

export function getScoreVariant(score: number | null | undefined): ScoreRingVariant {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'neutral'
  if (score >= 80) return 'optimal'
  if (score >= 65) return 'good'
  if (score >= 45) return 'attention'
  return 'alert'
}

export function resolveMissionRoute(mission: DashboardMissionItem): string {
  const action = (mission.action || '').toLowerCase()
  const slug = (mission.slug || '').toLowerCase()

  if (action === 'face_scan' || slug.includes('face')) return '/face-scan'
  if (action === 'ingredient_scan' || slug.includes('ingredient')) return '/ingredient-scan'
  if (action === 'chatbot' || slug.includes('chat')) return '/chatbot'
  if (action === 'complete_profile' || slug.includes('profile')) return '/profile'
  return '/missions'
}

export function evaluateComparisonSummary(
  baseline: DashboardFaceTrendPoint,
  latest: DashboardFaceTrendPoint,
  skinAssessment?: DashboardSkinAssessment | null
): ComparisonSummary {
  const baselineMs = new Date(baseline.created_at).getTime()
  const latestMs = new Date(latest.created_at).getTime()
  const spanDays =
    Number.isFinite(baselineMs) && Number.isFinite(latestMs) && latestMs >= baselineMs
      ? Math.floor((latestMs - baselineMs) / 86_400_000)
      : 0

  const deltaScore = Math.round((latest.score ?? 0) - (baseline.score ?? 0))
  const isTooEarly = spanDays < 7
  const signedDelta = deltaScore > 0 ? `+${deltaScore} Poin` : `${deltaScore} Poin`

  const baselineHint =
    skinAssessment?.can_show_delta && skinAssessment.delta_score !== null
      ? ` Referensi median 28 hari: ${skinAssessment.trend_label} (${skinAssessment.delta_score > 0 ? `+${skinAssessment.delta_score}` : skinAssessment.delta_score} poin).`
      : ''

  if (isTooEarly) {
    return {
      deltaScore,
      spanDays,
      isTooEarly: true,
      pillVariant: 'neutral',
      pillIcon: 'minus',
      pillLabel: deltaScore === 0 ? 'Stabil (0 Poin)' : signedDelta,
      badgeNote: 'Rentang < 7 Hari',
      narrative:
        `Jarak dua pemindaian baru ${spanDays} hari (< 7 hari). Perubahan kondisi kulit membutuhkan minimal 7 hari (siklus regenerasi ~28 hari) sebelum dievaluasi sebagai tren nyata.${baselineHint}`,
    }
  }

  if (Math.abs(deltaScore) < 5) {
    return {
      deltaScore,
      spanDays,
      isTooEarly: false,
      pillVariant: 'neutral',
      pillIcon: 'minus',
      pillLabel: deltaScore === 0 ? 'Stabil (0 Poin)' : signedDelta,
      badgeNote: 'Stabil (Noise < 5 Poin)',
      narrative:
        `Selisih ${Math.abs(deltaScore)} poin dalam ${spanDays} hari berada di bawah ambang bermakna (5 poin) dan masih dapat dipengaruhi variasi pencahayaan atau sudut foto.${baselineHint}`,
    }
  }

  if (deltaScore >= 5) {
    return {
      deltaScore,
      spanDays,
      isTooEarly: false,
      pillVariant: 'positive',
      pillIcon: 'up',
      pillLabel: signedDelta,
      badgeNote: 'Kemajuan Bermakna (≥ 5 Poin)',
      narrative:
        `Skor observasi naik ${deltaScore} poin dalam ${spanDays} hari dibanding pemindaian pembanding. Terus jaga konsistensi hidrasi dan perlindungan UV harian.${baselineHint}`,
    }
  }

  return {
    deltaScore,
    spanDays,
    isTooEarly: false,
    pillVariant: 'attention',
    pillIcon: 'down',
    pillLabel: signedDelta,
    badgeNote: 'Perlu Perhatian Barrier',
    narrative:
      `Terdapat penurunan ${deltaScore} poin dalam ${spanDays} hari dibanding pemindaian pembanding. Evaluasi ulang intensitas eksfoliasi serta perkuat hidrasi dan sunscreen harian.${baselineHint}`,
  }
}

export function readDismissedAppBanner(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_APP_BANNER_KEY) === 'true'
  } catch {
    return false
  }
}

export function writeDismissedAppBanner(): void {
  try {
    window.localStorage.setItem(DISMISS_APP_BANNER_KEY, 'true')
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}
