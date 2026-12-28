// src/components/admin/brand-widgets/brandWidgetsService.ts
// Moderation service for public.brand_widgets & public.brand_widget_products with owner plan status.

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  resolveOwnerBrandSuiteStatus,
  type OwnerBrandSuiteStatus,
  type OwnerSubCandidate,
} from './brandWidgetHelpers'

export {
  MAX_WIDGET_SKUS,
  getSafeHttpsUrl,
  resolveOwnerBrandSuiteStatus,
  type OwnerBrandSuiteStatus,
} from './brandWidgetHelpers'

export interface AdminBrandWidgetRow {
  id: string
  owner_user_id: string | null
  owner_name: string | null
  owner_username: string | null
  brand_suite_status: OwnerBrandSuiteStatus
  brand_suite_expires_at: string | null
  is_rls_blocked: boolean
  brand_slug: string
  brand_name: string
  is_system_demo: boolean
  is_published: boolean
  wa_cs_url: string | null
  accent_token: string
  updated_at: string
  total_skus: number
  active_skus: number
  missing_bpom_skus: number
}

export interface AdminWidgetSkuRow {
  id: string
  widget_id: string
  product_name: string
  bpom_nie: string | null
  category: string
  inci_count: number
  price_idr: number
  buy_url: string
  is_active: boolean
  sort_order: number
}

function extractTierSlug(raw: unknown): string {
  const item = Array.isArray(raw) ? raw[0] : raw
  if (item && typeof item === 'object' && 'slug' in item) {
    const slug = (item as { slug?: unknown }).slug
    return typeof slug === 'string' ? slug.trim().toLowerCase() : ''
  }
  return ''
}

export async function fetchAdminBrandWidgets(): Promise<AdminBrandWidgetRow[]> {
  const [widgetsRes, skusRes] = await Promise.all([
    supabase
      .from('brand_widgets')
      .select(
        'id, owner_user_id, brand_slug, brand_name, is_system_demo, is_published, wa_cs_url, accent_token, updated_at'
      )
      .order('is_system_demo', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(200),
    supabase.from('brand_widget_products').select('widget_id, is_active, bpom_nie').limit(2000),
  ])

  if (widgetsRes.error) {
    throw new Error(sanitizeAdminError(widgetsRes.error, 'Gagal memuat daftar widget brand.'))
  }
  if (skusRes.error) {
    throw new Error(sanitizeAdminError(skusRes.error, 'Gagal menghitung jumlah SKU widget.'))
  }

  const rawWidgets = widgetsRes.data ?? []
  const ownerIds = Array.from(
    new Set(
      rawWidgets
        .map((w) => w.owner_user_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
  )

  const profileMap = new Map<string, { full_name: string | null; username: string | null }>()
  const subsMap = new Map<string, OwnerSubCandidate[]>()
  const rolesMap = new Map<string, string[]>()

  if (ownerIds.length > 0) {
    const [profilesRes, subsRes, rolesRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, username').in('id', ownerIds),
      supabase
        .from('subscriptions')
        .select('user_id, status, expires_at, created_at, subscription_tiers(slug)')
        .in('user_id', ownerIds)
        .order('created_at', { ascending: false }),
      supabase.from('user_roles').select('user_id, role').in('user_id', ownerIds),
    ])

    for (const p of profilesRes.data ?? []) {
      profileMap.set(p.id, { full_name: p.full_name, username: p.username })
    }
    for (const s of subsRes.data ?? []) {
      const list = subsMap.get(s.user_id) ?? []
      list.push({
        status: s.status,
        expires_at: s.expires_at,
        tier_slug: extractTierSlug(s.subscription_tiers),
      })
      subsMap.set(s.user_id, list)
    }
    for (const r of rolesRes.data ?? []) {
      const list = rolesMap.get(r.user_id) ?? []
      list.push(r.role)
      rolesMap.set(r.user_id, list)
    }
  }

  const counts = new Map<string, { total: number; active: number; missingBpom: number }>()
  for (const sku of skusRes.data ?? []) {
    const prev = counts.get(sku.widget_id) ?? { total: 0, active: 0, missingBpom: 0 }
    prev.total += 1
    if (sku.is_active) prev.active += 1
    if (!sku.bpom_nie || !sku.bpom_nie.trim()) prev.missingBpom += 1
    counts.set(sku.widget_id, prev)
  }

  return rawWidgets.map((w) => {
    const c = counts.get(w.id) ?? { total: 0, active: 0, missingBpom: 0 }
    const ownerProfile = w.owner_user_id ? profileMap.get(w.owner_user_id) : undefined
    const statusInfo = resolveOwnerBrandSuiteStatus({
      isSystemDemo: w.is_system_demo,
      isPublished: w.is_published,
      roles: w.owner_user_id ? (rolesMap.get(w.owner_user_id) ?? []) : [],
      subscriptions: w.owner_user_id ? (subsMap.get(w.owner_user_id) ?? []) : [],
    })

    return {
      id: w.id,
      owner_user_id: w.owner_user_id,
      owner_name: ownerProfile?.full_name ?? null,
      owner_username: ownerProfile?.username ?? null,
      ...statusInfo,
      brand_slug: w.brand_slug,
      brand_name: w.brand_name,
      is_system_demo: w.is_system_demo,
      is_published: w.is_published,
      wa_cs_url: w.wa_cs_url,
      accent_token: w.accent_token,
      updated_at: w.updated_at,
      total_skus: c.total,
      active_skus: c.active,
      missing_bpom_skus: c.missingBpom,
    }
  })
}

export async function fetchWidgetSkus(widgetId: string): Promise<AdminWidgetSkuRow[]> {
  const { data, error } = await supabase
    .from('brand_widget_products')
    .select(
      'id, widget_id, product_name, bpom_nie, category, inci_list, price_idr, buy_url, is_active, sort_order'
    )
    .eq('widget_id', widgetId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(50)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat daftar SKU widget brand.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    widget_id: row.widget_id,
    product_name: row.product_name,
    bpom_nie: row.bpom_nie,
    category: row.category,
    inci_count: Array.isArray(row.inci_list) ? row.inci_list.length : 0,
    price_idr: row.price_idr,
    buy_url: row.buy_url,
    is_active: row.is_active,
    sort_order: row.sort_order,
  }))
}

export async function toggleBrandWidgetPublished(
  widgetId: string,
  nextPublished: boolean
): Promise<void> {
  const { error } = await supabase
    .from('brand_widgets')
    .update({ is_published: nextPublished })
    .eq('id', widgetId)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status tayang widget brand.'))
  }
}

export async function toggleWidgetSkuActive(skuId: string, nextActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('brand_widget_products')
    .update({ is_active: nextActive })
    .eq('id', skuId)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status aktif SKU produk.'))
  }
}
