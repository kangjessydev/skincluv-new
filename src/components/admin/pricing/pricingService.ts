import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database.types'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  MAX_SAFE_REWRITE_LIMIT,
  MAX_WIDGET_SKU_LIMIT,
  MIN_SAFE_REWRITE_LIMIT,
  SINTESIS_TIER_SLUGS,
  extractTierQuotas,
  isFreeTier,
  isSintesisTier,
  type AdminTier,
  type TierQuotaUpdate,
} from './types'

function toPlainFeatureObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return { ...(raw as Record<string, unknown>) }
  }
  return {}
}

export async function fetchPricingMatrixData(): Promise<{ tiers: AdminTier[] }> {
  const { data, error } = await supabase
    .from('subscription_tiers')
    .select(
      'id, slug, name, price_idr, original_price_idr, promo_ends_at, features, features_list, promo_badge, is_popular, is_active'
    )
    .in('slug', [...SINTESIS_TIER_SLUGS])
    .limit(20)

  if (error) throw error

  const orderMap = new Map<string, number>(SINTESIS_TIER_SLUGS.map((slug, idx) => [slug, idx]))

  const tiers: AdminTier[] = (data ?? [])
    .filter((t) => isSintesisTier(t.slug))
    .map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      price_idr: t.price_idr,
      original_price_idr: t.original_price_idr,
      promo_ends_at: (t as { promo_ends_at?: string | null }).promo_ends_at ?? null,
      features: toPlainFeatureObject(t.features),
      features_list: t.features_list,
      promo_badge: t.promo_badge,
      is_popular: t.is_popular,
      is_active: t.is_active,
    }))
    .sort((a, b) => (orderMap.get(a.slug) ?? 99) - (orderMap.get(b.slug) ?? 99))

  return { tiers }
}

export async function updateSubscriptionTier(
  tier: AdminTier,
  updates: Partial<AdminTier>
): Promise<{ ok: boolean; errorMessage?: string }> {
  const freeTier = isFreeTier(tier.slug)
  const { features: _ignoredFeatures, ...scalarUpdates } = updates
  const cleanUpdates: Partial<Omit<AdminTier, 'features'>> = { ...scalarUpdates }

  if (freeTier && updates.is_active === false) {
    return {
      ok: false,
      errorMessage: 'Paket Free wajib selalu aktif dan tidak dapat dinonaktifkan.',
    }
  }

  if (freeTier && updates.price_idr !== undefined && updates.price_idr !== 0) {
    return {
      ok: false,
      errorMessage: 'Harga tagih paket Free harus tetap Rp 0.',
    }
  }

  if (!freeTier && updates.price_idr !== undefined) {
    if (!Number.isInteger(updates.price_idr) || updates.price_idr <= 0) {
      return {
        ok: false,
        errorMessage: 'Harga tagih paket berbayar harus bilangan bulat lebih dari Rp 0.',
      }
    }
  }

  if (updates.original_price_idr !== undefined && updates.original_price_idr !== null) {
    if (!Number.isInteger(updates.original_price_idr) || updates.original_price_idr < 0) {
      return {
        ok: false,
        errorMessage: 'Harga normal coret tidak boleh bernilai negatif.',
      }
    }
  }

  const effectivePrice = updates.price_idr !== undefined ? updates.price_idr : tier.price_idr
  const effectiveOrig =
    updates.original_price_idr !== undefined ? updates.original_price_idr : tier.original_price_idr
  const effectiveEnd =
    updates.promo_ends_at !== undefined ? updates.promo_ends_at : tier.promo_ends_at

  if (effectiveOrig !== null && effectiveOrig !== undefined && effectiveOrig > 0) {
    if (!effectiveEnd) {
      return {
        ok: false,
        errorMessage: 'Promo dengan harga coret wajib mencantumkan tanggal berakhir.',
      }
    }
    if (effectiveOrig <= effectivePrice) {
      return {
        ok: false,
        errorMessage: 'Harga normal coret wajib lebih besar dari Harga Tagih aktual.',
      }
    }
  }

  if (updates.original_price_idr === 0) {
    cleanUpdates.original_price_idr = null
    cleanUpdates.promo_ends_at = null
  }

  if (updates.name !== undefined) {
    const trimmedName = updates.name.trim()
    if (trimmedName.length < 2) {
      return { ok: false, errorMessage: 'Nama Paket Akses minimal 2 karakter.' }
    }
    cleanUpdates.name = trimmedName
  }

  try {
    const { error } = await supabase
      .from('subscription_tiers')
      .update(cleanUpdates)
      .eq('id', tier.id)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[pricingService] updateSubscriptionTier error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal memperbarui konfigurasi Paket Akses.'),
    }
  }
}

export async function updateTierFeatureQuotas(
  tier: AdminTier,
  updates: TierQuotaUpdate
): Promise<{ ok: boolean; errorMessage?: string }> {
  const current = extractTierQuotas(tier)
  const nextRewrite =
    updates.safe_rewrite_monthly_limit !== undefined
      ? updates.safe_rewrite_monthly_limit
      : current.safeRewriteMonthlyLimit
  const nextMaxSkus =
    updates.max_widget_skus !== undefined ? updates.max_widget_skus : current.maxWidgetSkus

  if (
    !Number.isInteger(nextRewrite) ||
    nextRewrite < MIN_SAFE_REWRITE_LIMIT ||
    nextRewrite > MAX_SAFE_REWRITE_LIMIT
  ) {
    return {
      ok: false,
      errorMessage: `Kuota Tulis Ulang AI bulanan harus bilangan bulat ${MIN_SAFE_REWRITE_LIMIT}–${MAX_SAFE_REWRITE_LIMIT}.`,
    }
  }

  if (
    !Number.isInteger(nextMaxSkus) ||
    nextMaxSkus < 0 ||
    nextMaxSkus > MAX_WIDGET_SKU_LIMIT
  ) {
    return {
      ok: false,
      errorMessage: `Batas SKU Widget Brand harus bilangan bulat 0–${MAX_WIDGET_SKU_LIMIT}.`,
    }
  }

  const mergedFeatures: Record<string, unknown> = {
    ...tier.features,
    safe_rewrite_monthly_limit: nextRewrite,
    max_widget_skus: nextMaxSkus,
    hosted_widget: nextMaxSkus > 0,
  }

  try {
    const { error } = await supabase
      .from('subscription_tiers')
      .update({ features: mergedFeatures as Json })
      .eq('id', tier.id)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[pricingService] updateTierFeatureQuotas error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menyimpan kuota fitur paket Sintesis.'),
    }
  }
}

export async function saveTierBulletPoints(
  tierId: string,
  bullets: string[]
): Promise<{ ok: boolean; errorMessage?: string }> {
  const cleaned = bullets.map((item) => item.trim()).filter(Boolean)
  try {
    const { error } = await supabase
      .from('subscription_tiers')
      .update({ features_list: cleaned })
      .eq('id', tierId)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[pricingService] saveTierBulletPoints error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menyimpan daftar keunggulan paket.'),
    }
  }
}
