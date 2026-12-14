import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  isSafeHttpUrl,
  normalizeListingType,
  parseCommaList,
  uniqueStringList,
  type AdminProduct,
  type ProductFormState,
} from './types'

export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, name, brand, category, key_ingredients, skin_type_fit, price_estimate, marketplace_url, image_url, listing_type, sponsor_weight, is_active, created_at, updated_at'
    )
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat katalog produk rekomendasi.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    key_ingredients: uniqueStringList(row.key_ingredients),
    skin_type_fit: uniqueStringList(row.skin_type_fit),
    price_estimate: row.price_estimate,
    marketplace_url: row.marketplace_url,
    image_url: row.image_url,
    listing_type: normalizeListingType(row.listing_type),
    sponsor_weight: Number.isFinite(row.sponsor_weight) ? row.sponsor_weight : 0,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }))
}

export function validateProductForm(form: ProductFormState): string | null {
  if (!form.name.trim() || !form.category.trim()) {
    return 'Nama produk dan Kategori wajib diisi.'
  }

  if (form.marketplace_url.trim() && !isSafeHttpUrl(form.marketplace_url)) {
    return 'URL Marketplace tidak valid. Hanya protokol https:// atau http:// yang diizinkan.'
  }

  if (form.image_url.trim() && !isSafeHttpUrl(form.image_url)) {
    return 'URL Gambar Produk tidak valid. Hanya protokol https:// atau http:// yang diizinkan.'
  }

  const parsedWeight = Number(form.sponsor_weight.trim() === '' ? '0' : form.sponsor_weight)
  if (!Number.isInteger(parsedWeight) || parsedWeight < 0 || parsedWeight > 100) {
    return 'Sponsor weight harus berupa bilangan bulat antara 0 hingga 100.'
  }

  if (form.skin_type_fit.length === 0) {
    return 'Pilih minimal satu target tipe kulit (atau aktifkan "Semua Tipe Kulit").'
  }

  return null
}

export async function saveAdminProduct(form: ProductFormState): Promise<void> {
  const sponsorWeight =
    form.listing_type === 'organic'
      ? Math.max(0, Math.min(100, Number.parseInt(form.sponsor_weight || '0', 10) || 0))
      : Math.max(0, Math.min(100, Number.parseInt(form.sponsor_weight || '0', 10) || 0))

  const basePayload = {
    name: form.name.trim(),
    brand: form.brand.trim() || null,
    category: form.category.trim(),
    key_ingredients: parseCommaList(form.key_ingredients),
    skin_type_fit: uniqueStringList(form.skin_type_fit),
    price_estimate: form.price_estimate.trim() || null,
    marketplace_url: form.marketplace_url.trim() || null,
    image_url: form.image_url.trim() || null,
    listing_type: form.listing_type,
    sponsor_weight: sponsorWeight,
    is_active: form.is_active,
  }

  if (form.id) {
    const { error } = await supabase
      .from('products')
      .update({
        ...basePayload,
        updated_at: new Date().toISOString(),
      })
      .eq('id', form.id)

    if (error) {
      throw new Error(sanitizeAdminError(error, 'Gagal memperbarui data produk.'))
    }
    return
  }

  const { error } = await supabase.from('products').insert(basePayload)
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menambahkan produk baru ke katalog.'))
  }
}

export async function toggleAdminProductActive(id: string, nextActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      is_active: nextActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status aktif produk.'))
  }
}
