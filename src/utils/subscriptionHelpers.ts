// src/utils/subscriptionHelpers.ts
// Centralized helper for subscription tier status checks, Stage 2 entitlements & feature costs.

export interface SubscriptionTierMeta {
  slug?: string | null
  name?: string | null
}

export interface SubscriptionLike {
  status?: string | null
  expires_at?: string | null
  tier_slug?: string | null
  tier_name?: string | null
  subscription_tiers?: SubscriptionTierMeta | SubscriptionTierMeta[] | null
}

function extractTierMeta(subscription?: SubscriptionLike | null): { slug: string; name: string } {
  const rel = Array.isArray(subscription?.subscription_tiers)
    ? subscription?.subscription_tiers[0]
    : subscription?.subscription_tiers

  const slug = String(subscription?.tier_slug || rel?.slug || '').toLowerCase().trim()
  const name = String(subscription?.tier_name || rel?.name || '').toLowerCase().trim()
  return { slug, name }
}

export function isSubscriptionExpired(subscription?: SubscriptionLike | null): boolean {
  if (!subscription) return true
  if (subscription.status !== 'active') return true
  if (subscription.expires_at) {
    const expMs = new Date(subscription.expires_at).getTime()
    if (!Number.isFinite(expMs)) return true
    return expMs <= Date.now()
  }
  return false
}

export function getDaysRemaining(subscription?: SubscriptionLike | null): number {
  if (isSubscriptionExpired(subscription) || !subscription?.expires_at) return 0
  const expMs = new Date(subscription.expires_at).getTime()
  if (!Number.isFinite(expMs)) return 0
  const diffMs = expMs - Date.now()
  if (diffMs <= 0) return 0
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

export function isActiveBrandSuite(subscription?: SubscriptionLike | null): boolean {
  if (isSubscriptionExpired(subscription)) return false
  const { slug, name } = extractTierMeta(subscription)
  return slug === 'brand_suite_monthly' || name === 'skincluv brand suite'
}

export function isActiveComply(subscription?: SubscriptionLike | null): boolean {
  if (isSubscriptionExpired(subscription)) return false
  const { slug, name } = extractTierMeta(subscription)
  return slug === 'comply_monthly' || name === 'skincluv comply'
}

export function isActivePremium(subscription?: SubscriptionLike | null): boolean {
  if (isSubscriptionExpired(subscription)) return false
  const { slug, name } = extractTierMeta(subscription)
  return (
    slug === 'premium' ||
    slug === 'pro' ||
    name === 'premium' ||
    name === 'pro' ||
    name === 'skincluv pro'
  )
}

export function isActiveGlow(subscription?: SubscriptionLike | null): boolean {
  if (isSubscriptionExpired(subscription)) return false
  const { slug, name } = extractTierMeta(subscription)
  return slug === 'glow' || name === 'glow' || name === 'skincluv glow'
}

export function getSubscriptionTier(
  subscription?: SubscriptionLike | null
): 'brand_suite' | 'comply' | 'pro' | 'glow' | 'free' {
  if (isActiveBrandSuite(subscription)) return 'brand_suite'
  if (isActiveComply(subscription)) return 'comply'
  if (isActivePremium(subscription)) return 'pro'
  if (isActiveGlow(subscription)) return 'glow'
  return 'free'
}

export function hasPaidAiQuota(subscription?: SubscriptionLike | null): boolean {
  return (
    isActiveBrandSuite(subscription) ||
    isActiveComply(subscription) ||
    isActivePremium(subscription) ||
    isActiveGlow(subscription)
  )
}

export function canManageBrandWidget(
  subscription?: SubscriptionLike | null,
  isAdmin = false
): boolean {
  return isAdmin || isActiveBrandSuite(subscription)
}

export interface SubscriptionBadgeMeta {
  tier: 'brand_suite' | 'comply' | 'pro' | 'glow' | 'free'
  shortLabel: 'Brand Suite' | 'Comply' | 'PRO' | 'GLOW' | 'Free'
  fullLabel: string
  statusLabel: 'Aktif' | 'Standar'
  isPaid: boolean
  isHighlight: boolean
  defaultRewriteLimit: number
  maxWidgetSkus: number
}

export function getSubscriptionBadgeMeta(
  subscription?: SubscriptionLike | null
): SubscriptionBadgeMeta {
  const tier = getSubscriptionTier(subscription)
  switch (tier) {
    case 'brand_suite':
      return {
        tier,
        shortLabel: 'Brand Suite',
        fullLabel: 'Skincluv Brand Suite',
        statusLabel: 'Aktif',
        isPaid: true,
        isHighlight: true,
        defaultRewriteLimit: 300,
        maxWidgetSkus: 30,
      }
    case 'comply':
      return {
        tier,
        shortLabel: 'Comply',
        fullLabel: 'Skincluv Comply',
        statusLabel: 'Aktif',
        isPaid: true,
        isHighlight: false,
        defaultRewriteLimit: 100,
        maxWidgetSkus: 0,
      }
    case 'pro':
      return {
        tier,
        shortLabel: 'PRO',
        fullLabel: 'Skincluv PRO',
        statusLabel: 'Aktif',
        isPaid: true,
        isHighlight: true,
        defaultRewriteLimit: 100,
        maxWidgetSkus: 0,
      }
    case 'glow':
      return {
        tier,
        shortLabel: 'GLOW',
        fullLabel: 'Skincluv GLOW',
        statusLabel: 'Aktif',
        isPaid: true,
        isHighlight: false,
        defaultRewriteLimit: 100,
        maxWidgetSkus: 0,
      }
    default:
      return {
        tier: 'free',
        shortLabel: 'Free',
        fullLabel: 'Paket Gratis',
        statusLabel: 'Standar',
        isPaid: false,
        isHighlight: false,
        defaultRewriteLimit: 3,
        maxWidgetSkus: 0,
      }
  }
}

export const DEFAULT_FEATURE_CREDIT_COSTS: Record<string, number> = {
  chatbot: 1,
  ingredient_scan: 3,
  face_analysis: 5,
  face_validation: 0,
}

let dynamicFeatureCreditCosts: Record<string, number> = { ...DEFAULT_FEATURE_CREDIT_COSTS }

export function setDynamicCreditCosts(costs: Record<string, number>): void {
  dynamicFeatureCreditCosts = { ...dynamicFeatureCreditCosts, ...costs }
}

export function getFeatureCreditCost(featureSlug: string): number {
  return dynamicFeatureCreditCosts[featureSlug] ?? DEFAULT_FEATURE_CREDIT_COSTS[featureSlug] ?? 1
}
