import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { uniqueDomainTags } from './trainingDatasetHelpers'
import { normalizeQualityTier, type QualityTier, type TrainingDatasetItem } from './types'

export async function fetchTrainingDatasets(): Promise<TrainingDatasetItem[]> {
  const { data, error } = await supabase
    .from('ai_training_datasets')
    .select(
      'id, feature_slug, system_prompt, user_input, ideal_response, quality_tier, quality_score, is_few_shot_exemplar, domain_tags, source_log_id, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat dataset training AI.'))
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    feature_slug: row.feature_slug,
    system_prompt: row.system_prompt,
    user_input: row.user_input,
    ideal_response: row.ideal_response,
    quality_tier: normalizeQualityTier(row.quality_tier),
    quality_score:
      typeof row.quality_score === 'number' && Number.isFinite(row.quality_score)
        ? row.quality_score
        : 1,
    is_few_shot_exemplar: Boolean(row.is_few_shot_exemplar),
    domain_tags: uniqueDomainTags(row.domain_tags),
    source_log_id: row.source_log_id,
    created_at: row.created_at,
  }))
}

export async function recordTrainingAuditLog(
  action: string,
  targetId: string | null,
  details: Record<string, Json>
): Promise<void> {
  try {
    await supabase.rpc('record_admin_audit_log', {
      p_action: action,
      p_target_type: 'ai_training_datasets',
      p_target_id: targetId,
      p_details: details,
    })
  } catch {
    // Best-effort audit telemetry should not crash admin workflow if RPC unavailable
  }
}

export async function updateDatasetExemplar(id: string, nextValue: boolean): Promise<void> {
  const { error } = await supabase
    .from('ai_training_datasets')
    .update({ is_few_shot_exemplar: nextValue })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah status Few-Shot Exemplar.'))
  }

  await recordTrainingAuditLog('UPDATE_TRAINING_DATASET', id, {
    is_few_shot_exemplar: nextValue,
  })
}

export async function updateDatasetTier(id: string, tier: QualityTier): Promise<void> {
  const { error } = await supabase
    .from('ai_training_datasets')
    .update({ quality_tier: tier })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengubah tier kualitas dataset.'))
  }

  await recordTrainingAuditLog('UPDATE_TRAINING_DATASET', id, { quality_tier: tier })
}

export async function updateDatasetMetadata(
  id: string,
  qualityScore: number,
  domainTags: string[]
): Promise<void> {
  const { error } = await supabase
    .from('ai_training_datasets')
    .update({
      quality_score: qualityScore,
      domain_tags: domainTags,
    })
    .eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memperbarui skor dan tag dataset.'))
  }

  await recordTrainingAuditLog('UPDATE_TRAINING_DATASET', id, {
    quality_score: qualityScore,
    domain_tags: domainTags,
  })
}

export async function deleteTrainingDataset(id: string): Promise<void> {
  const { error } = await supabase.from('ai_training_datasets').delete().eq('id', id)

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal menghapus sampel dataset training.'))
  }

  await recordTrainingAuditLog('DELETE_TRAINING_DATASET', id, {})
}
