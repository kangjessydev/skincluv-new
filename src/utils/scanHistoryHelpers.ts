// src/utils/scanHistoryHelpers.ts
// Pure helpers for Scan History: zero/null-safe metrics, PerBPOM copy & search/filter rules.

import type { FaceScan, IngredientScan, Json, SkinProfile } from '@/types/database'
import {
  deriveIngredientCounts,
  getFormulaSafetyAssessment,
  normalizeIngredientBreakdown,
  type IngredientItem,
} from '@/utils/ingredientScanHelpers'

export type ScanHistoryTab = 'face' | 'ingredient'
export type FaceHistoryFilter = 'all' | 'optimal' | 'attention'
export type IngredientHistoryFilter = 'all' | 'safe' | 'attention'

export function formatCompactScanDate(isoString?: string | null): string {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
}

export function getFaceScanCardMeta(scan: FaceScan): {
  numericScore: number | null
  isOptimal: boolean
  isCaution: boolean
  badgeClass: 'is-optimal' | 'is-caution' | 'is-alert'
} {
  const hasScore = typeof scan.overall_score === 'number' && Number.isFinite(scan.overall_score)
  const numericScore = hasScore ? Math.min(100, Math.max(0, Math.round(scan.overall_score))) : null
  const isOptimal = numericScore !== null && numericScore >= 80
  const isCaution = numericScore !== null && numericScore >= 65 && numericScore < 80
  const badgeClass = isOptimal ? 'is-optimal' : isCaution ? 'is-caution' : 'is-alert'
  return { numericScore, isOptimal, isCaution, badgeClass }
}

function extractIngredientBreakdownFromScan(ing: IngredientScan): IngredientItem[] {
  if (Array.isArray(ing.ingredients_breakdown)) {
    return ing.ingredients_breakdown as unknown as IngredientItem[]
  }
  if (typeof ing.raw_ai_response === 'string') {
    try {
      const parsed = JSON.parse(ing.raw_ai_response) as { ingredients_breakdown?: IngredientItem[] }
      return Array.isArray(parsed?.ingredients_breakdown) ? parsed.ingredients_breakdown : []
    } catch {
      return []
    }
  }
  if (ing.raw_ai_response && typeof ing.raw_ai_response === 'object') {
    const rawObj = ing.raw_ai_response as { ingredients_breakdown?: IngredientItem[] }
    return Array.isArray(rawObj.ingredients_breakdown) ? rawObj.ingredients_breakdown : []
  }
  return []
}

export function getIngredientScanCardMeta(ing: IngredientScan): {
  numericScore: number | null
  isSafe: boolean
  isVerySafe: boolean
  badgeClass: 'is-optimal' | 'is-alert'
  summaryCopy: string
} {
  const normalized = normalizeIngredientBreakdown(extractIngredientBreakdownFromScan(ing))
  const counts = deriveIngredientCounts(normalized)
  const assessment = getFormulaSafetyAssessment(
    ing.safety_score,
    counts.avoid,
    counts.hasBannedOrFatal,
    ing.is_safe
  )
  return {
    numericScore: assessment.numericScore,
    isSafe: assessment.isSafe,
    isVerySafe: assessment.isVerySafe,
    badgeClass: assessment.isSafe ? 'is-optimal' : 'is-alert',
    summaryCopy: assessment.isSafe
      ? 'Profil formula sesuai dengan risiko rendah.'
      : 'Formula memiliki bahan yang perlu diperhatikan.',
  }
}

export function buildFallbackFaceScanFromProfile(profileScan: SkinProfile): FaceScan | null {
  if (!profileScan.raw_ai_response || typeof profileScan.raw_ai_response !== 'object') {
    return null
  }
  const raw = profileScan.raw_ai_response as Record<string, unknown>
  if (typeof raw.overall_score !== 'number' || !Number.isFinite(raw.overall_score)) {
    return null
  }

  return {
    id: profileScan.id,
    user_id: profileScan.user_id,
    overall_score: Math.min(100, Math.max(0, Math.round(raw.overall_score))),
    skin_status_title:
      typeof raw.skin_status_title === 'string' && raw.skin_status_title.trim()
        ? raw.skin_status_title
        : 'Analisis Kondisi Kulit Terpantau',
    skin_type:
      profileScan.skin_type ||
      (typeof raw.skin_type === 'string' ? raw.skin_type : 'normal'),
    skin_concerns:
      profileScan.skin_concerns ||
      (Array.isArray(raw.skin_concerns) ? (raw.skin_concerns as string[]) : []),
    analysis_notes:
      profileScan.analysis_notes ||
      (typeof raw.analysis_notes === 'string' ? raw.analysis_notes : ''),
    area_evaluations: (Array.isArray(raw.area_evaluations) ? raw.area_evaluations : []) as Json,
    product_recommendations: (Array.isArray(raw.product_recommendations)
      ? raw.product_recommendations
      : []) as Json,
    raw_ai_response: profileScan.raw_ai_response,
    is_repeat: false,
    created_at: profileScan.created_at || new Date().toISOString(),
  }
}

export function getFaceHistoryCounts(scans: FaceScan[]) {
  const optimal = scans.filter((s) => getFaceScanCardMeta(s).isOptimal).length
  return { total: scans.length, optimal, attention: scans.length - optimal }
}

export function getIngredientHistoryCounts(ingredientScans: IngredientScan[]) {
  const safe = ingredientScans.filter((ing) => getIngredientScanCardMeta(ing).isSafe).length
  return { total: ingredientScans.length, safe, attention: ingredientScans.length - safe }
}

export function filterFaceScans(
  scans: FaceScan[],
  faceFilter: FaceHistoryFilter,
  searchQuery: string
): FaceScan[] {
  const query = searchQuery.trim().toLowerCase()
  return scans.filter((scan) => {
    const { isOptimal } = getFaceScanCardMeta(scan)
    if (faceFilter === 'optimal' && !isOptimal) return false
    if (faceFilter === 'attention' && isOptimal) return false
    if (!query) return true

    const title = (scan.skin_status_title || '').toLowerCase()
    const notes = (scan.analysis_notes || '').toLowerCase()
    const type = (scan.skin_type || '').toLowerCase()
    const concerns = Array.isArray(scan.skin_concerns)
      ? scan.skin_concerns.join(' ').toLowerCase()
      : ''
    return (
      title.includes(query) ||
      notes.includes(query) ||
      type.includes(query) ||
      concerns.includes(query)
    )
  })
}

export function filterIngredientScans(
  ingredientScans: IngredientScan[],
  ingFilter: IngredientHistoryFilter,
  searchQuery: string
): IngredientScan[] {
  const query = searchQuery.trim().toLowerCase()
  return ingredientScans.filter((ing) => {
    const { isSafe } = getIngredientScanCardMeta(ing)
    if (ingFilter === 'safe' && !isSafe) return false
    if (ingFilter === 'attention' && isSafe) return false
    if (!query) return true

    const name = (ing.product_name || '').toLowerCase()
    const brand = (ing.brand || '').toLowerCase()
    return name.includes(query) || brand.includes(query)
  })
}
