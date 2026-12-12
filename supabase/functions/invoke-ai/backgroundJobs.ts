// invoke-ai/backgroundJobs.ts
// Consent-gated clinical memory extraction and ownership-verified session summary jobs.

import { callAiProvider } from '../_shared/aiProviders.ts'
import {
  logBackgroundAiRun,
  resolveSafeBackgroundModel,
  type BackgroundLogContext,
} from './ingredientEnrichment.ts'
import type { ModelConfigRecord } from './types.ts'
import { tryParseAiJson, UUID_REGEX } from './validation.ts'

const VALID_MEMORY_TYPES = new Set(['allergy', 'sensitivity', 'treatment_reaction', 'preference', 'skin_trend'])

export async function extractMemoryWithAi(
  supabaseService: any,
  userId: string,
  userMessage: string,
  assistantReply: string,
  model: Pick<ModelConfigRecord, 'provider' | 'model_name'>,
  apiKey: string,
  logCtx?: BackgroundLogContext
): Promise<void> {
  if (!userMessage || userMessage.trim().length < 5) return
  const resolved = await resolveSafeBackgroundModel(supabaseService, model, apiKey)
  if (!resolved) return

  const extractionPrompt = `Baca percakapan singkat berikut. Jika ada fakta penting untuk personalisasi perawatan kulit ke depan (alergi, sensitivitas, reaksi negatif produk, preferensi, tren kondisi kulit), keluarkan sebagai JSON array, atau [] jika tidak ada.
User: ${userMessage.slice(0, 1000)}
Asisten: ${assistantReply.slice(0, 500)}
Format WAJIB JSON array murni: [{"memory_type":"allergy"|"sensitivity"|"treatment_reaction"|"preference"|"skin_trend","entity":"...","clinical_fact":"..."}]`

  const params = resolved.provider === 'google'
    ? { thinking_budget: 0, max_tokens: 400, temperature: 0.1 }
    : { max_tokens: 400, temperature: 0.1 }

  const bgStart = Date.now()
  const result = await callAiProvider({
    provider: resolved.provider,
    modelName: resolved.modelName,
    apiKey: resolved.apiKey,
    systemPrompt: 'Kamu adalah ekstraktor fakta terstruktur untuk personalisasi skincare. Jawab HANYA JSON array valid.',
    messages: [{ role: 'user', content: extractionPrompt }],
    parameters: params,
  })
  const bgLatency = Date.now() - bgStart

  if (logCtx) {
    await logBackgroundAiRun({
      supabaseService,
      userId,
      logCtx,
      provider: resolved.provider,
      fallbackModelName: resolved.modelName,
      inputSummary: `[BG:extract_memory] ${userMessage.slice(0, 160)}`,
      result,
      latencyMs: bgLatency,
      label: 'Memory extraction',
    })
  }

  const parsed = tryParseAiJson<unknown>(result.content)
  const items = Array.isArray(parsed)
    ? parsed
    : (parsed && typeof parsed === 'object' && Array.isArray((parsed as any).data) ? (parsed as any).data : null)
  if (!items || items.length === 0) return

  for (const item of items) {
    if (!item?.entity || !item?.clinical_fact) continue
    const memType = VALID_MEMORY_TYPES.has(item.memory_type) ? item.memory_type : 'preference'
    const entityClean = String(item.entity).trim().slice(0, 40)
    if (entityClean.length < 2) continue

    try {
      const { data: existing } = await supabaseService
        .from('user_clinical_memories')
        .select('id')
        .eq('user_id', userId)
        .ilike('entity', entityClean)
        .maybeSingle()

      const payload = {
        memory_type: memType,
        clinical_fact: String(item.clinical_fact).trim().slice(0, 200),
        confidence_score: 0.95,
        is_active: true,
        updated_at: new Date().toISOString(),
      }

      if (existing?.id) {
        await supabaseService.from('user_clinical_memories').update(payload).eq('id', existing.id)
      } else {
        await supabaseService
          .from('user_clinical_memories')
          .insert({ user_id: userId, entity: entityClean, source_feature: 'chatbot', ...payload })
      }
    } catch (e) {
      console.warn('[invoke-ai] Error upserting memory:', e)
    }
  }
}

/**
 * [SEC-E02] Strictly verify chat_sessions ownership before reading messages or saving summary.
 */
export async function generateSessionSummary(
  supabaseService: any,
  sessionId: string,
  userId: string,
  model: Pick<ModelConfigRecord, 'provider' | 'model_name'>,
  apiKey: string,
  logCtx?: BackgroundLogContext
): Promise<void> {
  try {
    if (!UUID_REGEX.test(sessionId)) return

    const { data: ownedSession, error: ownerErr } = await supabaseService
      .from('chat_sessions')
      .select('id')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .maybeSingle()

    if (ownerErr || !ownedSession) {
      console.warn('[invoke-ai] Session summary blocked: caller does not own session', sessionId)
      return
    }

    const { data: messages, error: msgError } = await supabaseService
      .from('chat_messages')
      .select('role, content')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(40)

    if (msgError || !messages || messages.length < 4) return

    const { data: existingSummary } = await supabaseService
      .from('chat_session_summaries')
      .select('id, message_count_at_summary')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .maybeSingle()

    if (existingSummary && messages.length - (existingSummary.message_count_at_summary || 0) < 5) {
      return
    }

    const resolved = await resolveSafeBackgroundModel(supabaseService, model, apiKey)
    if (!resolved) return

    const conversationText = messages
      .map((m: any) => `${m.role === 'user' ? 'User' : 'AI'}: ${String(m.content).slice(0, 200)}`)
      .join('\n')

    const summaryPrompt = `Buat ringkasan singkat percakapan skincare berikut dalam 2-3 kalimat (maksimal 550 karakter). Fokus pada topik, kondisi kulit, keluhan, dan rekomendasi produk penting. Jangan sebut nama atau info pribadi.\n\nPercakapan:\n${conversationText}\n\nRingkasan:`
    const params = resolved.provider === 'google'
      ? { thinking_budget: 0, temperature: 0.2, max_tokens: 200 }
      : { temperature: 0.2, max_tokens: 200 }

    const bgStart = Date.now()
    const result = await callAiProvider({
      provider: resolved.provider,
      modelName: resolved.modelName,
      apiKey: resolved.apiKey,
      systemPrompt: 'Buat ringkasan percakapan perawatan kulit singkat tanpa label atau markdown.',
      messages: [{ role: 'user', content: summaryPrompt }],
      parameters: params,
    })
    const bgLatency = Date.now() - bgStart

    if (logCtx) {
      await logBackgroundAiRun({
        supabaseService,
        userId,
        logCtx,
        provider: resolved.provider,
        fallbackModelName: resolved.modelName,
        inputSummary: `[BG:session_summary] session=${sessionId}`,
        result,
        latencyMs: bgLatency,
        label: 'Session summary',
      })
    }

    const summaryText = result?.content ? result.content.trim().slice(0, 600) : ''
    if (summaryText.length < 10) return

    const summaryPayload = {
      summary_text: summaryText,
      message_count_at_summary: messages.length,
      updated_at: new Date().toISOString(),
    }

    const writeRes = existingSummary?.id
      ? await supabaseService
          .from('chat_session_summaries')
          .update(summaryPayload)
          .eq('id', existingSummary.id)
          .eq('user_id', userId)
      : await supabaseService
          .from('chat_session_summaries')
          .insert({ session_id: sessionId, user_id: userId, ...summaryPayload })

    if (writeRes.error) {
      console.warn('[invoke-ai] Error writing session summary:', writeRes.error)
    }
  } catch (err) {
    console.warn('[invoke-ai] generateSessionSummary unexpected error:', err)
  }
}
