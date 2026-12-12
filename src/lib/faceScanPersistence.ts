// src/lib/faceScanPersistence.ts
// DB persistence for face_scans & skin_profiles (Invariant 9 is_repeat, UU PDP safe state & real errors).

import { supabase } from '@/lib/supabase'
import type { CoinBalance, Json, SkinConcern, SkinProfile, SkinType } from '@/types/database'
import type { AnalysisResult } from '@/utils/faceScanHelpers'

export async function fetchLatestCoinBalance(userId: string): Promise<CoinBalance | null> {
  const { data } = await supabase
    .from('coin_balances')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  return data ?? null
}

export async function resolveEffectiveUserId(fallbackUserId?: string): Promise<string | undefined> {
  if (fallbackUserId) return fallbackUserId
  const { data: authUser } = await supabase.auth.getUser()
  return authUser?.user?.id
}

export async function persistFaceScanAndProfile(params: {
  userId: string
  normalized: AnalysisResult
  forceReanalysis: boolean
}): Promise<{ scanId: string | null; syncedProfile: SkinProfile | null; warning: string | null }> {
  const { userId, normalized, forceReanalysis } = params
  if (!userId || !normalized.skin_type) {
    return { scanId: null, syncedProfile: null, warning: null }
  }

  let scanId: string | null = null
  const warnings: string[] = []

  if (normalized.cached && normalized.scan_id) {
    return { scanId: normalized.scan_id, syncedProfile: null, warning: null }
  }

  if (typeof normalized.overall_score === 'number') {
    const { data: insertedScan, error: insertErr } = await supabase
      .from('face_scans')
      .insert({
        user_id: userId,
        overall_score: normalized.overall_score,
        skin_status_title: normalized.skin_status_title || 'Kondisi Kulit Terpantau',
        skin_type: String(normalized.skin_type).toLowerCase(),
        skin_concerns: normalized.skin_concerns || [],
        analysis_notes: normalized.analysis_notes || '',
        area_evaluations: (normalized.area_evaluations || []) as unknown as Json,
        product_recommendations: (normalized.product_recommendations || []) as unknown as Json,
        raw_ai_response: normalized as unknown as Json,
        image_content_hash: normalized.image_content_hash || null,
        analysis_version: normalized.analysis_version || 'face-v4',
        is_repeat: forceReanalysis,
      })
      .select('id')
      .maybeSingle()

    if (insertErr) {
      console.error('[faceScanPersistence] Insert face_scans error:', insertErr)
      warnings.push('Hasil scan ditampilkan, namun gagal menyimpan ke riwayat akun.')
    } else if (insertedScan?.id) {
      scanId = insertedScan.id
    }
  } else {
    warnings.push('Skor tidak lengkap dari AI; hasil tidak ditambahkan ke riwayat numerik.')
  }

  const profilePayload = {
    skin_type: String(normalized.skin_type).toLowerCase(),
    skin_concerns: normalized.skin_concerns || [],
    analysis_notes: normalized.analysis_notes || '',
    raw_ai_response: normalized as unknown as Json,
  }

  const { data: existing, error: existingErr } = await supabase
    .from('skin_profiles')
    .select('id, created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  let syncedMeta: { id: string; created_at: string } | null = existing ?? null
  if (existingErr) {
    warnings.push('Gagal memperbarui profil kulit tersimpan.')
  } else if (existing?.id) {
    const { error: updErr } = await supabase
      .from('skin_profiles')
      .update(profilePayload)
      .eq('id', existing.id)
    if (updErr) warnings.push('Gagal memperbarui profil kulit tersimpan.')
  } else {
    const { data: createdProf, error: insProfErr } = await supabase
      .from('skin_profiles')
      .insert({ ...profilePayload, user_id: userId, is_active: true })
      .select('id, created_at')
      .maybeSingle()
    if (insProfErr || !createdProf) {
      warnings.push('Gagal menyimpan profil kulit baru.')
    } else {
      syncedMeta = createdProf
    }
  }

  const syncedProfile: SkinProfile | null = syncedMeta
    ? {
        id: syncedMeta.id,
        user_id: userId,
        scan_image_url: null,
        skin_type: profilePayload.skin_type as SkinType,
        skin_concerns: profilePayload.skin_concerns as SkinConcern[],
        analysis_notes: profilePayload.analysis_notes,
        raw_ai_response: null,
        is_active: true,
        created_at: syncedMeta.created_at,
      }
    : null

  return { scanId, syncedProfile, warning: warnings[0] ?? null }
}
