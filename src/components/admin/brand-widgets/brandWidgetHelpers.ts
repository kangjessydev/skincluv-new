// src/components/admin/brand-widgets/brandWidgetHelpers.ts
// Pure, Supabase-free helpers for resolving Brand Widget owner plan status & safe URLs.

export type OwnerBrandSuiteStatus = 'demo' | 'staff' | 'active' | 'expired' | 'inactive'

export const MAX_WIDGET_SKUS = 30

const PUBLISH_STAFF_ROLES = new Set(['admin', 'super_admin', 'tech_lead', 'business_lead'])

export interface OwnerSubCandidate {
  status: string
  expires_at: string | null
  tier_slug: string
}

export function resolveOwnerBrandSuiteStatus(params: {
  isSystemDemo: boolean
  isPublished: boolean
  roles: string[]
  subscriptions: OwnerSubCandidate[]
  nowMs?: number
}): {
  brand_suite_status: OwnerBrandSuiteStatus
  brand_suite_expires_at: string | null
  is_rls_blocked: boolean
} {
  if (params.isSystemDemo) {
    return { brand_suite_status: 'demo', brand_suite_expires_at: null, is_rls_blocked: false }
  }

  if (params.roles.some((r) => PUBLISH_STAFF_ROLES.has(r))) {
    return { brand_suite_status: 'staff', brand_suite_expires_at: null, is_rls_blocked: false }
  }

  const nowMs = params.nowMs ?? Date.now()
  const brandSuiteSubs = params.subscriptions.filter((s) => s.tier_slug === 'brand_suite_monthly')

  const activeSub = brandSuiteSubs.find((s) => {
    if (s.status !== 'active') return false
    if (!s.expires_at) return true
    const expMs = Date.parse(s.expires_at)
    return Number.isFinite(expMs) && expMs > nowMs
  })

  if (activeSub) {
    return {
      brand_suite_status: 'active',
      brand_suite_expires_at: activeSub.expires_at,
      is_rls_blocked: false,
    }
  }

  const expiredSub = brandSuiteSubs[0]
  if (expiredSub) {
    return {
      brand_suite_status: 'expired',
      brand_suite_expires_at: expiredSub.expires_at,
      is_rls_blocked: params.isPublished,
    }
  }

  return {
    brand_suite_status: 'inactive',
    brand_suite_expires_at: null,
    is_rls_blocked: params.isPublished,
  }
}

export function getSafeHttpsUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}
