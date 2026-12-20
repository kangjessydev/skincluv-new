// src/lib/privacyActions.ts
// Operasi UU PDP No. 27/2022: Ekspor JSON lengkap (Blob), Memory Consent (Invarian 4), Hapus Scan & Akun.

import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { clearAllChatAttachmentCaches, invalidateFaceScanCache } from '@/lib/chatAttachmentCache'
import { updateMemoryConsentDb, wipeAllMemoriesAndSummaries } from '@/lib/chatbotPersistence'
import { clearClientSessionArtifacts } from '@/store/authStore'
import type { CoinBalance, Profile, SkinProfile, Subscription } from '@/types/database'
import { PUBLIC_INVOICE_SELECT } from '@/utils/tripayHelpers'

function isRpcSuccess(data: unknown): boolean {
  return (
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    (data as Record<string, unknown>).success === true
  )
}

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
        return { ok: false, error: 'Gagal membaca daftar foto biometrik di penyimpanan.' }
      }
      if (!data || data.length === 0) return { ok: true }

      const paths = data
        .map((file) => file.name)
        .filter((name) => Boolean(name) && name !== '.emptyFolderPlaceholder')
        .map((name) => `${userId}/${name}`)
      if (paths.length === 0) return { ok: true }

      const { error: removeError } = await supabase.storage.from('face-images').remove(paths)
      if (removeError) {
        return { ok: false, error: 'Gagal menghapus foto biometrik dari penyimpanan.' }
      }
      if (data.length < 100) return { ok: true }
      page += 1
    }
    return { ok: false, error: 'Batas penghapusan foto biometrik terlampaui. Hubungi dukungan.' }
  } catch {
    return { ok: false, error: 'Terjadi gangguan saat membersihkan foto biometrik.' }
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
  activeSkinProfile: SkinProfile | null
  subscription: Subscription | null
  coinBalance: CoinBalance | null
}): Promise<{ ok: boolean; partialWarnings: string[]; error?: string }> {
  const { user, profile, activeSkinProfile, subscription, coinBalance } = params
  if (!user?.id) {
    return { ok: false, partialWarnings: [], error: 'Sesi akun tidak ditemukan.' }
  }

  const userId = user.id
  const partialWarnings: string[] = []

  const results = await Promise.allSettled([
    supabase
      .from('face_scans')
      .select('id, overall_score, skin_status_title, skin_type, skin_concerns, analysis_notes, is_repeat, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('ingredient_scans')
      .select('id, product_name, brand, safety_score, is_safe, matched_concerns, key_ingredients, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('chat_sessions')
      .select('id, title, created_at, last_activity')
      .eq('user_id', userId)
      .order('last_activity', { ascending: false })
      .limit(100),
    supabase
      .from('user_clinical_memories')
      .select('id, memory_type, entity, clinical_fact, source_feature, is_active, created_at')
      .eq('user_id', userId)
      .limit(100),
    supabase
      .from('coin_transactions')
      .select('id, amount, type, notes, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('tripay_invoices')
      .select(PUBLIC_INVOICE_SELECT)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  const tableNames = [
    'face_scans',
    'ingredient_scans',
    'chat_sessions',
    'user_clinical_memories',
    'coin_transactions',
    'tripay_invoices',
  ] as const

  const tableData: Record<string, unknown[]> = {}
  results.forEach((res, idx) => {
    const key = tableNames[idx]
    if (res.status === 'fulfilled' && !res.value.error) {
      tableData[key] = res.value.data || []
    } else {
      tableData[key] = []
      partialWarnings.push(key)
    }
  })

  const safeSkinProfile = activeSkinProfile ? { ...activeSkinProfile, raw_ai_response: null } : null
  const payload = {
    user_id: userId,
    email: user.email || null,
    profile,
    skin_profile: safeSkinProfile,
    subscription,
    ai_credits_balance: coinBalance?.balance ?? 0,
    face_scans: tableData.face_scans,
    ingredient_scans: tableData.ingredient_scans,
    chat_sessions: tableData.chat_sessions,
    ai_memories: tableData.user_clinical_memories,
    coin_transactions: tableData.coin_transactions,
    tripay_invoices: tableData.tripay_invoices,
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
    return { ok: false, partialWarnings, error: 'Gagal membuat berkas unduhan JSON.' }
  }
}

export async function toggleAiMemoryConsent(
  userId: string,
  enable: boolean
): Promise<{ ok: boolean; error?: string }> {
  if (!enable) {
    const [wiped, updated] = await Promise.all([
      wipeAllMemoriesAndSummaries(userId),
      updateMemoryConsentDb(userId, false),
    ])
    if (!wiped || !updated) {
      return { ok: false, error: 'Gagal menonaktifkan atau membersihkan memori AI secara penuh.' }
    }
    return { ok: true }
  }

  const updated = await updateMemoryConsentDb(userId, true)
  return updated
    ? { ok: true }
    : { ok: false, error: 'Gagal mengaktifkan izin memori Skinsistant AI.' }
}

export async function deleteFaceScansOnly(
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  const storageRes = await cleanupUserFaceStorage(userId)
  if (!storageRes.ok) return storageRes
  const { data, error } = await supabase.rpc('delete_user_face_scans_only', { p_user_id: userId })
  if (error || !isRpcSuccess(data)) {
    return { ok: false, error: 'Terjadi kesalahan saat menghapus data scan wajah.' }
  }
  invalidateFaceScanCache()
  return { ok: true }
}

export async function deleteIngredientScansOnly(
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('ingredient_scans').delete().eq('user_id', userId)
  if (error) {
    return { ok: false, error: 'Gagal menghapus riwayat analisis komposisi.' }
  }
  clearAllChatAttachmentCaches()
  return { ok: true }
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

  clearAllChatAttachmentCaches()
  await clearClientSessionArtifacts()
  try {
    await supabase.auth.signOut()
  } catch {
    // Diabaikan: auth.users sudah dihapus oleh RPC sehingga signOut bisa mengembalikan 401
  }
  return { ok: true }
}
