import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  isFreeTier,
  isLockedInvariantFeature,
  type AdminFeature,
  type AdminTier,
  type QuotaConfigRecord,
} from './types'

export async function fetchPricingMatrixData(): Promise<{
  tiers: AdminTier[]
  features: AdminFeature[]
  quotaMap: Record<string, QuotaConfigRecord>
}> {
  const [tiersRes, featuresRes, quotaRes] = await Promise.all([
    supabase
      .from('subscription_tiers')
      .select(
        'id, slug, name, price_idr, original_price_idr, promo_ends_at, features_list, promo_badge, is_popular, is_active'
      )
      .order('price_idr', { ascending: true })
      .limit(50),
    supabase
      .from('ai_features')
      .select('id, slug, name, credit_cost, is_active')
      .order('slug', { ascending: true })
      .limit(100),
    supabase
      .from('quota_configs')
      .select('id, tier_id, feature_id, monthly_limit')
      .limit(500),
  ])

  if (tiersRes.error) throw tiersRes.error
  if (featuresRes.error) throw featuresRes.error
  if (quotaRes.error) throw quotaRes.error

  const tiers: AdminTier[] = (tiersRes.data ?? []).map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    price_idr: t.price_idr,
    original_price_idr: t.original_price_idr,
    promo_ends_at: (t as { promo_ends_at?: string | null }).promo_ends_at ?? null,
    features_list: t.features_list,
    promo_badge: t.promo_badge,
    is_popular: t.is_popular,
    is_active: t.is_active,
  }))

  const features: AdminFeature[] = (featuresRes.data ?? []).map((f) => ({
    id: f.id,
    slug: f.slug,
    name: f.name,
    credit_cost: f.credit_cost,
    is_active: f.is_active,
  }))

  const quotaMap: Record<string, QuotaConfigRecord> = {}
  for (const q of quotaRes.data ?? []) {
    quotaMap[`${q.tier_id}_${q.feature_id}`] = {
      id: q.id,
      tier_id: q.tier_id,
      feature_id: q.feature_id,
      monthly_limit: q.monthly_limit,
    }
  }

  return { tiers, features, quotaMap }
}

export async function updateSubscriptionTier(
  tier: AdminTier,
  updates: Partial<AdminTier>
): Promise<{ ok: boolean; errorMessage?: string }> {
  const freeTier = isFreeTier(tier.slug)
  const cleanUpdates: Partial<AdminTier> = { ...updates }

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
        errorMessage:
          'Promo dengan harga coret wajib mencantumkan tanggal berakhir.',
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

export async function updateFeatureCreditCost(
  feature: AdminFeature,
  newCost: number
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (isLockedInvariantFeature(feature.slug)) {
    return {
      ok: false,
      errorMessage: `Fitur ${feature.name} (${feature.slug}) dikunci oleh sistem dan tidak dapat diubah.`,
    }
  }

  if (!Number.isInteger(newCost) || newCost < 1 || newCost > 100) {
    return {
      ok: false,
      errorMessage:
        'Biaya AI Credits fitur berbayar harus bilangan bulat 1–100 (nilai 0 akan melewati sistem kuota/billing).',
    }
  }

  try {
    const { error } = await supabase
      .from('ai_features')
      .update({ credit_cost: newCost })
      .eq('id', feature.id)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[pricingService] updateFeatureCreditCost error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal memperbarui biaya AI Credits fitur.'),
    }
  }
}

export async function upsertQuotaLimit(
  tierId: string,
  featureId: string,
  newLimit: number
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!Number.isInteger(newLimit) || newLimit < -1) {
    return {
      ok: false,
      errorMessage: 'Batas kuota bulanan harus -1 (Unlimited) atau bilangan bulat >= 0.',
    }
  }

  try {
    const { error } = await supabase
      .from('quota_configs')
      .upsert(
        {
          tier_id: tierId,
          feature_id: featureId,
          monthly_limit: newLimit,
        },
        { onConflict: 'tier_id,feature_id' }
      )

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[pricingService] upsertQuotaLimit error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menyimpan batas kuota bulanan.'),
    }
  }
}
