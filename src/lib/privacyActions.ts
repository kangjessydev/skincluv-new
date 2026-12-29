// src/lib/privacyActions.ts
// Operasi UU PDP No. 27/2022: Ekspor JSON lengkap (Data Portability) & Pemusnahan Akun Dual-Track (Invarian 20).

import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { clearClientSessionArtifacts } from '@/store/authStore'
import type { Profile, Subscription } from '@/types/database'
import { PUBLIC_INVOICE_SELECT } from '@/utils/tripayHelpers'

function isRpcSuccess(data: unknown): boolean {
  return (
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    (data as Record<string, unknown>).success === true
  )
}

/**
 * Silent UU PDP cleanup for any historical biometric files stored in `face-images` bucket.
 * Always called during `permanentlyDeleteAccount` so legacy B2C records are completely erased.
 */
export async function cleanupUserFaceStorage(
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    let page = 0
    while (page < 50) {
      const { data, error: listError } = await supabase.storage
        .from('face-images')
        .list(userId, { limit: 100, offset: 0 })
      if (listError) {
        return { ok: false, error: 'Gagal membaca daftar berkas tersimpan di penyimpanan.' }
      }
      if (!data || data.length === 0) return { ok: true }

      const paths = data
        .map((file) => file.name)
        .filter((name) => Boolean(name) && name !== '.emptyFolderPlaceholder')
        .map((name) => `${userId}/${name}`)
      if (paths.length === 0) return { ok: true }

      const { error: removeError } = await supabase.storage.from('face-images').remove(paths)
      if (removeError) {
        return { ok: false, error: 'Gagal menghapus berkas historis dari penyimpanan.' }
      }
      if (data.length < 100) return { ok: true }
      page += 1
    }
    return { ok: false, error: 'Batas pembersihan berkas terlampaui. Hubungi dukungan.' }
  } catch {
    return { ok: false, error: 'Terjadi gangguan saat membersihkan berkas penyimpanan.' }
  }
}

export function getDeleteConfirmationTarget(email?: string | null): {
  expected: string
  displayLabel: string
  isEmailMode: boolean
} {
  const clean = (email || '').trim()
  if (clean) {
    return { expected: clean.toLowerCase(), displayLabel: clean, isEmailMode: true }
  }
  return { expected: 'hapus akun', displayLabel: 'HAPUS AKUN', isEmailMode: false }
}

export async function exportUserPrivacyArchive(params: {
  user: User | null
  profile: Profile | null
  subscription: Subscription | null
}): Promise<{ ok: boolean; partialWarnings: string[]; error?: string }> {
  const { user, profile, subscription } = params
  if (!user?.id) {
    return { ok: false, partialWarnings: [], error: 'Sesi akun tidak ditemukan.' }
  }

  const userId = user.id
  const partialWarnings: string[] = []

  const results = await Promise.allSettled([
    supabase
      .from('brand_widgets')
      .select('id, brand_slug, brand_name, wa_cs_url, accent_token, is_published, created_at, updated_at')
      .eq('owner_user_id', userId)
      .eq('is_system_demo', false)
      .limit(20),
    supabase
      .from('tripay_invoices')
      .select(PUBLIC_INVOICE_SELECT)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('ai_request_logs')
      .select('id, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  const tableNames = ['brand_widgets', 'tripay_invoices', 'ai_request_logs'] as const
  const tableLabels: Record<(typeof tableNames)[number], string> = {
    brand_widgets: 'Link Toko',
    tripay_invoices: 'Riwayat Tagihan',
    ai_request_logs: 'Riwayat Tulis Ulang',
  }

  const tableData: Record<string, unknown[]> = {}
  results.forEach((res, idx) => {
    const key = tableNames[idx]
    if (res.status === 'fulfilled' && !res.value.error) {
      tableData[key] = res.value.data || []
    } else {
      tableData[key] = []
      partialWarnings.push(tableLabels[key])
    }
  })

  const payload = {
    user_id: userId,
    email: user.email || null,
    profile,
    subscription,
    brand_widgets: tableData.brand_widgets,
    tripay_invoices: tableData.tripay_invoices,
    ai_request_logs: tableData.ai_request_logs,
    partial_warnings: partialWarnings.length > 0 ? partialWarnings : undefined,
    exported_at: new Date().toISOString(),
    compliance: 'UU Pelindungan Data Pribadi No. 27/2022',
  }

  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `skincluv-data-${userId.slice(0, 8)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return { ok: true, partialWarnings }
  } catch {
    return { ok: false, partialWarnings, error: 'Belum berhasil membuat berkas unduhan. Coba lagi ya.' }
  }
}

export async function permanentlyDeleteAccount(
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  const storageRes = await cleanupUserFaceStorage(userId)
  if (!storageRes.ok) return storageRes
  const { data, error } = await supabase.rpc('delete_user_account', {
    p_user_id: userId,
    p_confirmation: 'DELETE MY ACCOUNT',
  })
  if (error || !isRpcSuccess(data)) {
    return { ok: false, error: 'Gagal memproses penghapusan akun permanen. Silakan coba lagi.' }
  }

  await clearClientSessionArtifacts()
  try {
    await supabase.auth.signOut()
  } catch {
    // Diabaikan: auth.users sudah dihapus oleh RPC sehingga signOut bisa mengembalikan 401
  }
  return { ok: true }
}
