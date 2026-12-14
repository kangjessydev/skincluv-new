import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import type { PromptFeatureItem, PromptVersionRecord } from './types'

export async function fetchPromptsData(): Promise<{
  features: PromptFeatureItem[]
  allVersions: PromptVersionRecord[]
  activePrompts: Record<string, PromptVersionRecord>
}> {
  const [featuresRes, promptsRes] = await Promise.all([
    supabase
      .from('ai_features')
      .select('id, slug, name, description, is_active')
      .order('slug', { ascending: true })
      .limit(100),
    supabase
      .from('prompt_versions')
      .select('id, feature_id, version, system_prompt, notes, is_active, created_at')
      .order('version', { ascending: false })
      .limit(300),
  ])

  if (featuresRes.error) throw featuresRes.error
  if (promptsRes.error) throw promptsRes.error

  const features: PromptFeatureItem[] = (featuresRes.data ?? [])
    .filter((f) => f.slug !== 'universal_ai')
    .map((f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      description: f.description,
      is_active: f.is_active,
    }))

  const allVersions: PromptVersionRecord[] = (promptsRes.data ?? []).map((p) => ({
    id: p.id,
    feature_id: p.feature_id,
    version: p.version,
    system_prompt: p.system_prompt,
    notes: p.notes,
    is_active: p.is_active,
    created_at: p.created_at,
  }))

  const activePrompts: Record<string, PromptVersionRecord> = {}
  for (const p of allVersions) {
    if (p.is_active && !activePrompts[p.feature_id]) {
      activePrompts[p.feature_id] = p
    }
  }

  return { features, allVersions, activePrompts }
}

export async function saveNewPromptVersion(
  featureId: string,
  systemPrompt: string,
  notes: string,
  nextVersionFallback: number
): Promise<{ ok: boolean; assignedVersion?: number; errorMessage?: string }> {
  const cleanPrompt = systemPrompt.trim()
  if (!featureId) {
    return { ok: false, errorMessage: 'Pilih fitur AI terlebih dahulu.' }
  }
  if (cleanPrompt.length < 10) {
    return { ok: false, errorMessage: 'System prompt minimal 10 karakter.' }
  }

  try {
    const { data, error } = await supabase
      .from('prompt_versions')
      .insert({
        feature_id: featureId,
        version: nextVersionFallback,
        system_prompt: cleanPrompt,
        notes: notes.trim() || null,
        is_active: true,
      })
      .select('id, version')
      .single()

    if (error) throw error
    return { ok: true, assignedVersion: data?.version ?? nextVersionFallback }
  } catch (err) {
    console.error('[promptsService] saveNewPromptVersion error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menyimpan versi prompt baru.'),
    }
  }
}

export async function activatePromptVersion(
  versionId: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const { error } = await supabase
      .from('prompt_versions')
      .update({ is_active: true })
      .eq('id', versionId)

    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[promptsService] activatePromptVersion error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal mengaktifkan versi prompt.'),
    }
  }
}
