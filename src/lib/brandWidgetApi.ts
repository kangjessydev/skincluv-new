// src/lib/brandWidgetApi.ts
// Supabase RPC & owner CRUD helpers for Hosted Widget `/w/:brandSlug` (Rp 0 AI public reads).

import { supabase } from '@/lib/supabase'
import type { BrandWidget, BrandWidgetAccentToken, BrandWidgetProduct } from '@/types/database'
import type {
  ClinicalConditionRuleRow,
  IngredientInteractionRule,
  IngredientSafetyRow,
  WidgetReferenceData,
} from '@/utils/brandWidgetEngine'
import type { ValidatedSkuInput } from '@/utils/brandWidgetValidation'

export interface PublicBrandWidgetBundle {
  widget: BrandWidget
  products: BrandWidgetProduct[]
  referenceData: WidgetReferenceData
  rulesVerifiedFromDb: boolean
}

interface PublicBrandWidgetRpcPayload {
  widget?: BrandWidget
  products?: BrandWidgetProduct[]
  interactions?: IngredientInteractionRule[]
  condition_rules?: ClinicalConditionRuleRow[]
  ingredients?: IngredientSafetyRow[]
}

export async function fetchPublicBrandWidget(
  brandSlug: string
): Promise<PublicBrandWidgetBundle | null> {
  const { data, error } = await supabase.rpc('get_public_brand_widget', {
    p_brand_slug: brandSlug.trim().toLowerCase(),
  })
  if (error) throw error
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const record = data as PublicBrandWidgetRpcPayload
  if (!record.widget?.brand_slug) return null

  const interactions = Array.isArray(record.interactions) ? record.interactions : []
  const conditionRules = Array.isArray(record.condition_rules) ? record.condition_rules : []
  const ingredients = Array.isArray(record.ingredients) ? record.ingredients : []

  return {
    widget: record.widget,
    products: Array.isArray(record.products) ? record.products : [],
    referenceData: {
      interactions,
      conditionRules,
      ingredients,
    },
    rulesVerifiedFromDb: interactions.length > 0 && conditionRules.length > 0,
  }
}

export async function fetchOwnerBrandWidget(
  userId: string
): Promise<{ widget: BrandWidget | null; products: BrandWidgetProduct[] }> {
  const { data: widget, error: widgetErr } = await supabase
    .from('brand_widgets')
    .select(
      'id, owner_user_id, is_system_demo, brand_slug, brand_name, logo_url, wa_cs_url, accent_token, is_published, created_at, updated_at'
    )
    .eq('owner_user_id', userId)
    .eq('is_system_demo', false)
    .maybeSingle()

  if (widgetErr) throw widgetErr
  if (!widget) return { widget: null, products: [] }

  const { data: products, error: prodErr } = await supabase
    .from('brand_widget_products')
    .select(
      'id, widget_id, product_name, bpom_nie, category, inci_list, skin_types, buy_url, price_idr, is_active, sort_order, created_at, updated_at'
    )
    .eq('widget_id', widget.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (prodErr) throw prodErr
  return {
    widget: widget as BrandWidget,
    products: (products ?? []) as BrandWidgetProduct[],
  }
}

export interface SaveBrandWidgetInput {
  id?: string
  owner_user_id: string
  brand_slug: string
  brand_name: string
  logo_url: string | null
  wa_cs_url: string | null
  accent_token: BrandWidgetAccentToken
  is_published: boolean
}

export async function saveOwnerBrandWidget(input: SaveBrandWidgetInput): Promise<BrandWidget> {
  const payload = {
    owner_user_id: input.owner_user_id,
    is_system_demo: false,
    brand_slug: input.brand_slug,
    brand_name: input.brand_name,
    logo_url: input.logo_url,
    wa_cs_url: input.wa_cs_url,
    accent_token: input.accent_token,
    is_published: input.is_published,
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('brand_widgets')
      .update(payload)
      .eq('id', input.id)
      .select(
        'id, owner_user_id, is_system_demo, brand_slug, brand_name, logo_url, wa_cs_url, accent_token, is_published, created_at, updated_at'
      )
      .single()
    if (error) throw error
    return data as BrandWidget
  }

  const { data, error } = await supabase
    .from('brand_widgets')
    .insert(payload)
    .select(
      'id, owner_user_id, is_system_demo, brand_slug, brand_name, logo_url, wa_cs_url, accent_token, is_published, created_at, updated_at'
    )
    .single()
  if (error) throw error
  return data as BrandWidget
}

export async function saveBrandWidgetProduct(
  widgetId: string,
  sku: ValidatedSkuInput,
  productId?: string
): Promise<BrandWidgetProduct> {
  const payload = {
    widget_id: widgetId,
    product_name: sku.product_name,
    bpom_nie: sku.bpom_nie,
    category: sku.category,
    inci_list: sku.inci_list,
    skin_types: sku.skin_types,
    buy_url: sku.buy_url,
    price_idr: sku.price_idr,
    is_active: sku.is_active,
    sort_order: sku.sort_order,
  }

  if (productId) {
    const { data, error } = await supabase
      .from('brand_widget_products')
      .update(payload)
      .eq('id', productId)
      .select(
        'id, widget_id, product_name, bpom_nie, category, inci_list, skin_types, buy_url, price_idr, is_active, sort_order, created_at, updated_at'
      )
      .single()
    if (error) throw error
    return data as BrandWidgetProduct
  }

  const { data, error } = await supabase
    .from('brand_widget_products')
    .insert(payload)
    .select(
      'id, widget_id, product_name, bpom_nie, category, inci_list, skin_types, buy_url, price_idr, is_active, sort_order, created_at, updated_at'
    )
    .single()
  if (error) throw error
  return data as BrandWidgetProduct
}

export async function deleteBrandWidgetProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('brand_widget_products').delete().eq('id', productId)
  if (error) throw error
}

export function formatWidgetDbError(err: unknown, fallback: string): string {
  const pgErr = err as { code?: string; message?: string } | null
  const msg = String(pgErr?.message ?? '')
  if (pgErr?.code === '23505') {
    if (msg.includes('brand_slug')) return 'Slug URL ini sudah dipakai brand lain. Pilih slug unik.'
    return 'Data sudah terdaftar di sistem.'
  }
  if (pgErr?.code === '42501') {
    return msg || 'Paket aktif Skincluv Brand Suite atau role admin diperlukan untuk mempublikasikan widget.'
  }
  if (pgErr?.code === '23514') {
    return msg || 'Data tidak memenuhi batas validasi (maks 30 SKU, 80 bahan INCI, atau format URL https://).'
  }
  return msg || fallback
}
