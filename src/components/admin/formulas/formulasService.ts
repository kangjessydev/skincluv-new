import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import type { FormulaEditFormState, ProductFormulaItem } from './types'

export async function fetchProductFormulas(): Promise<ProductFormulaItem[]> {
  const { data, error } = await supabase
    .from('skincare_product_formulas')
    .select('*')
    .order('scan_hit_count', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat database formula produk.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    product_name: row.product_name,
    brand: row.brand,
    category: row.category,
    formula_hash: row.formula_hash,
    ingredients_list: row.ingredients_list ?? [],
    ingredients_breakdown: row.ingredients_breakdown,
    overall_safety_score:
      typeof row.overall_safety_score === 'number' && Number.isFinite(row.overall_safety_score)
        ? row.overall_safety_score
        : null,
    scan_hit_count:
      typeof row.scan_hit_count === 'number' && Number.isFinite(row.scan_hit_count)
        ? row.scan_hit_count
        : 0,
    estimated_tokens_saved:
      typeof row.estimated_tokens_saved === 'number' && Number.isFinite(row.estimated_tokens_saved)
        ? row.estimated_tokens_saved
        : 0,
    is_verified: Boolean(row.is_verified),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }))
}

export async function toggleFormulaVerified(
  id: string,
  nextVerified: boolean
): Promise<string> {
  const updatedAt = new Date().toISOString()
  const { error } = await supabase
    .from('skincare_product_formulas')
    .update({ is_verified: nextVerified, updated_at: updatedAt })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memperbarui status verifikasi formula.'))
  }
  return updatedAt
}

export async function updateFormulaMetadata(form: FormulaEditFormState): Promise<{
  productName: string
  score: number | null
}> {
  let parsedScore: number | null = null
  const rawScore = form.overall_safety_score.trim()
  if (rawScore !== '') {
    const num = Number(rawScore)
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      throw new Error('Skor Keamanan Formula harus berupa angka antara 0 hingga 100.')
    }
    parsedScore = Math.round(num)
  }

  const productName = form.product_name.trim()
  if (!productName) {
    throw new Error('Nama produk formula wajib diisi.')
  }

  const { error } = await supabase
    .from('skincare_product_formulas')
    .update({
      product_name: productName,
      brand: form.brand.trim() || null,
      category: form.category.trim() || null,
      overall_safety_score: parsedScore,
      is_verified: form.is_verified,
      updated_at: new Date().toISOString(),
    })
    .eq('id', form.id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menyimpan perubahan metadata formula.'))
  }

  return { productName, score: parsedScore }
}

export async function deleteFormulaRecord(id: string): Promise<void> {
  const { error } = await supabase.from('skincare_product_formulas').delete().eq('id', id)
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menghapus entri formula produk.'))
  }
}
