import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { normalizeHandbookSlug } from './handbookHelpers'
import type { HandbookEntry, HandbookFormState } from './types'

function mapHandbookWriteError(error: { code?: string; message?: string }, fallback: string): string {
  if (error.code === '23505') {
    return 'Slug panduan tersebut sudah digunakan oleh entri lain. Gunakan slug unik berbeda.'
  }
  return sanitizeAdminError(error, fallback)
}

export async function fetchHandbookEntries(): Promise<HandbookEntry[]> {
  const { data, error } = await supabase
    .from('skincluv_handbook')
    .select('*')
    .order('category', { ascending: true })
    .order('canonical_name', { ascending: true })
    .limit(200)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat buku panduan Skincluv.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    canonical_name: row.canonical_name,
    aliases: row.aliases ?? [],
    category: row.category,
    description: row.description,
    what_it_is_not: row.what_it_is_not,
    workflow: row.workflow,
    is_published: row.is_published,
    last_reviewed: row.last_reviewed,
    created_at: row.created_at,
  }))
}

export async function toggleHandbookEntryPublish(
  id: string,
  nextStatus: boolean
): Promise<string> {
  const reviewedAt = new Date().toISOString()
  const { error } = await supabase
    .from('skincluv_handbook')
    .update({ is_published: nextStatus, last_reviewed: reviewedAt })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status publikasi entri panduan.'))
  }
  return reviewedAt
}

export async function saveHandbookEntry(form: HandbookFormState): Promise<{ created: boolean; name: string }> {
  const aliases = form.aliases
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const commonFields = {
    canonical_name: form.canonical_name.trim(),
    aliases,
    category: form.category,
    description: form.description.trim(),
    what_it_is_not: form.what_it_is_not.trim(),
    workflow: form.workflow.trim() || null,
    is_published: form.is_published,
    last_reviewed: new Date().toISOString(),
  }

  if (form.id) {
    // Slug dipertahankan immutable saat edit agar rujukan konteks Skinsistant AI tidak putus
    const { error } = await supabase
      .from('skincluv_handbook')
      .update(commonFields)
      .eq('id', form.id)
    if (error) {
      throw new Error(mapHandbookWriteError(error, 'Gagal memperbarui entri panduan.'))
    }
    return { created: false, name: commonFields.canonical_name }
  }

  const slug = normalizeHandbookSlug(form.slug)
  const { error } = await supabase
    .from('skincluv_handbook')
    .insert({ ...commonFields, slug })
  if (error) {
    throw new Error(mapHandbookWriteError(error, 'Gagal menambahkan entri panduan baru.'))
  }
  return { created: true, name: commonFields.canonical_name }
}

export async function deleteHandbookEntry(id: string): Promise<void> {
  const { error } = await supabase.from('skincluv_handbook').delete().eq('id', id)
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menghapus entri buku panduan.'))
  }
}
