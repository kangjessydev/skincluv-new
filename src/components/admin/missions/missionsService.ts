import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  buildMissionMetadata,
  MISSION_SLUG_REGEX,
  normalizeMissionSlug,
  normalizeMissionType,
  type AdminMission,
  type MissionFormState,
} from './types'

export async function fetchAdminMissions(): Promise<AdminMission[]> {
  const { data, error } = await supabase
    .from('missions')
    .select(
      'id, slug, name, description, type, coin_reward, target_count, cooldown_hours, is_active, metadata, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat daftar Misi Glow.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    type: normalizeMissionType(row.type),
    coin_reward: Number.isFinite(row.coin_reward) ? row.coin_reward : 1,
    target_count: Number.isFinite(row.target_count) ? row.target_count : 1,
    cooldown_hours: row.cooldown_hours,
    is_active: Boolean(row.is_active),
    metadata: row.metadata,
    created_at: row.created_at,
  }))
}

export function validateMissionForm(form: MissionFormState): string | null {
  if (!form.name.trim()) {
    return 'Nama misi wajib diisi.'
  }

  if (!form.id) {
    const cleanSlug = normalizeMissionSlug(form.slug)
    if (!MISSION_SLUG_REGEX.test(cleanSlug)) {
      return 'Slug harus 2–64 karakter huruf kecil, angka, garis bawah (_), atau strip (-).'
    }
  }

  const reward = Number(form.coin_reward.trim())
  if (!Number.isInteger(reward) || reward < 1) {
    return 'Reward AI Credits minimal 1 (sesuai aturan database > 0).'
  }

  const target = Number(form.target_count.trim())
  if (!Number.isInteger(target) || target < 1) {
    return 'Target penyelesaian minimal 1 kali (sesuai aturan database > 0).'
  }

  if (form.cooldown_hours.trim()) {
    const cooldown = Number(form.cooldown_hours.trim())
    if (!Number.isInteger(cooldown) || cooldown < 1) {
      return 'Cooldown (jam) harus berupa bilangan bulat minimal 1 jam atau dikosongkan.'
    }
  }

  if (form.type === 'streak' && form.streak_days.trim()) {
    const streakDays = Number(form.streak_days.trim())
    if (!Number.isInteger(streakDays) || streakDays < 1) {
      return 'Target hari streak harus berupa bilangan bulat minimal 1 hari.'
    }
  }

  return null
}

function handleMissionSaveError(err: { code?: string; message?: string }, fallback: string): Error {
  if (err.code === '23505') {
    return new Error('Slug misi sudah digunakan. Pilih slug unik yang berbeda.')
  }
  return new Error(sanitizeAdminError(err, fallback))
}

export async function saveAdminMission(
  form: MissionFormState,
  existingMetadata: Json
): Promise<void> {
  const coinReward = Number.parseInt(form.coin_reward.trim(), 10)
  const targetCount = Number.parseInt(form.target_count.trim(), 10)
  const cooldownHours = form.cooldown_hours.trim()
    ? Number.parseInt(form.cooldown_hours.trim(), 10)
    : null
  const nextMetadata = buildMissionMetadata(
    existingMetadata,
    form.action,
    form.type,
    form.streak_days
  )

  const sharedPayload = {
    name: form.name.trim(),
    description: form.description.trim() || null,
    type: form.type,
    coin_reward: coinReward,
    target_count: targetCount,
    cooldown_hours: cooldownHours,
    is_active: form.is_active,
    metadata: nextMetadata,
  }

  if (form.id) {
    const { error } = await supabase
      .from('missions')
      .update(sharedPayload)
      .eq('id', form.id)

    if (error) {
      throw handleMissionSaveError(error, 'Gagal memperbarui konfigurasi misi.')
    }
    return
  }

  const { error } = await supabase.from('missions').insert({
    slug: normalizeMissionSlug(form.slug),
    ...sharedPayload,
  })

  if (error) {
    throw handleMissionSaveError(error, 'Gagal menambahkan misi baru.')
  }
}

export async function toggleAdminMissionActive(id: string, nextActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('missions')
    .update({ is_active: nextActive })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status aktif misi.'))
  }
}
