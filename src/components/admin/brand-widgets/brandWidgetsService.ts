// src/components/admin/brand-widgets/brandWidgetsService.ts
// Lightweight moderation service for public.brand_widgets & public.brand_widget_products.

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export interface AdminBrandWidgetRow {
  id: string
  brand_slug: string
  brand_name: string
  is_system_demo: boolean
  is_published: boolean
  wa_cs_url: string | null
  accent_token: string
  updated_at: string
  total_skus: number
  active_skus: number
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

export const MAX_WIDGET_SKUS = 30

export async function fetchAdminBrandWidgets(): Promise<AdminBrandWidgetRow[]> {
  const [widgetsRes, skusRes] = await Promise.all([
    supabase
      .from('brand_widgets')
      .select('id, brand_slug, brand_name, is_system_demo, is_published, wa_cs_url, accent_token, updated_at')
      .order('is_system_demo', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(200),
    supabase.from('brand_widget_products').select('widget_id, is_active').limit(2000),
  ])

  if (widgetsRes.error) {
    throw new Error(sanitizeAdminError(widgetsRes.error, 'Gagal memuat daftar widget brand.'))
  }
  if (skusRes.error) {
    throw new Error(sanitizeAdminError(skusRes.error, 'Gagal menghitung jumlah SKU widget.'))
  }

  const counts = new Map<string, { total: number; active: number }>()
  for (const sku of skusRes.data ?? []) {
    const prev = counts.get(sku.widget_id) ?? { total: 0, active: 0 }
    prev.total += 1
    if (sku.is_active) prev.active += 1
    counts.set(sku.widget_id, prev)
  }

  return (widgetsRes.data ?? []).map((w) => {
    const c = counts.get(w.id) ?? { total: 0, active: 0 }
    return {
      id: w.id,
      brand_slug: w.brand_slug,
      brand_name: w.brand_name,
      is_system_demo: w.is_system_demo,
      is_published: w.is_published,
      wa_cs_url: w.wa_cs_url,
      accent_token: w.accent_token,
      updated_at: w.updated_at,
      total_skus: c.total,
      active_skus: c.active,
    }
  })
}

export async function fetchWidgetSkus(widgetId: string): Promise<AdminWidgetSkuRow[]> {
  const { data, error } = await supabase
    .from('brand_widget_products')
    .select('id, widget_id, product_name, bpom_nie, category, inci_list, price_idr, buy_url, is_active, sort_order')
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

export function getSafeHttpsUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}
