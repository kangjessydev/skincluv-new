// src/lib/chatbotPersistence.ts
// Pure Supabase persistence helpers for chatbot sessions, messages, consents, and UU PDP erasure.

import { supabase } from '@/lib/supabase'
import {
  sanitizeChatActions,
  sanitizeChatSources,
  toDbMetadataJson,
  type ChatMessageMetadata,
  type ClinicalMemory,
  type Message,
  type Session,
} from '@/pages/app/chatbotTypes'

export interface ConsentSnapshot {
  memoryConsent?: boolean | null
  scanMasterConsent?: boolean | null
  scanFaceConsent: boolean
  scanProductConsent: boolean
}

export async function loadChatbotConsent(userId: string): Promise<ConsentSnapshot | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'chatbot_memory_consent, chatbot_scan_master_consent, chatbot_face_scan_consent, chatbot_product_scan_consent'
    )
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) {
    if (error) console.warn('Failed to fetch consent settings:', error)
    return null
  }

  return {
    memoryConsent: data.chatbot_memory_consent,
    scanMasterConsent: data.chatbot_scan_master_consent,
    scanFaceConsent: data.chatbot_face_scan_consent ?? true,
    scanProductConsent: data.chatbot_product_scan_consent ?? true,
  }
}

export async function loadClinicalMemories(userId: string): Promise<ClinicalMemory[]> {
  const { data, error } = await supabase
    .from('user_clinical_memories')
    .select('id, memory_type, entity, clinical_fact, confidence_score, created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as ClinicalMemory[]
}

export async function loadChatSessions(userId: string): Promise<Session[]> {
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('id, title, created_at, last_activity')
    .eq('user_id', userId)
    .order('last_activity', { ascending: false, nullsFirst: false })

  if (error) {
    console.error('Failed to fetch sessions:', error)
    return []
  }
  return data ?? []
}

export async function loadSessionMessages(sessionId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, role, content, metadata, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })

  if (error) throw error

  return (data ?? []).map((m) => {
    const meta =
      m.metadata && typeof m.metadata === 'object' && !Array.isArray(m.metadata)
        ? (m.metadata as ChatMessageMetadata)
        : undefined
    return {
      id: m.id,
      sender: m.role === 'user' ? 'user' : 'bot',
      text: m.content,
      created_at: new Date(m.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      metadata: meta
        ? {
            ...meta,
            sources: sanitizeChatSources(meta.sources),
            actions: sanitizeChatActions(meta.actions),
          }
        : undefined,
    }
  })
}

export async function insertChatSession(userId: string): Promise<Session | null> {
  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('chat_sessions')
    .insert({ user_id: userId, title: 'Diskusi Baru', last_activity: nowIso })
    .select()
    .single()

  if (error || !data) {
    console.error('Failed to create session:', error)
    return null
  }
  return {
    id: data.id,
    title: data.title,
    created_at: data.created_at,
    last_activity: data.last_activity,
  }
}

export async function updateScanConsentRpc(
  master: boolean,
  face: boolean,
  product: boolean
): Promise<boolean> {
  const { error } = await supabase.rpc('set_chatbot_scan_consent', {
    p_master: master,
    p_face: face,
    p_product: product,
  })
  return !error
}

export async function wipeAllMemoriesAndSummaries(userId: string): Promise<boolean> {
  const [memRes, sumRes] = await Promise.all([
    supabase.from('user_clinical_memories').delete().eq('user_id', userId),
    supabase.from('chat_session_summaries').delete().eq('user_id', userId),
  ])
  return !memRes.error && !sumRes.error
}

export async function updateMemoryConsentDb(userId: string, consent: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update({ chatbot_memory_consent: consent })
    .eq('id', userId)
  return !error
}

export async function deleteSingleMemoryDb(userId: string, memId: string): Promise<boolean> {
  const { error } = await supabase
    .from('user_clinical_memories')
    .delete()
    .eq('id', memId)
    .eq('user_id', userId)
  return !error
}

export async function resetSessionDataDb(sessionId: string, userId?: string): Promise<boolean> {
  const { error: msgErr } = await supabase.from('chat_messages').delete().eq('session_id', sessionId)
  if (msgErr) return false
  if (userId) {
    const { error: sumErr } = await supabase
      .from('chat_session_summaries')
      .delete()
      .eq('session_id', sessionId)
      .eq('user_id', userId)
    if (sumErr) return false
  }
  return true
}

export async function deleteSessionCascadeDb(sessionId: string, userId: string): Promise<boolean> {
  const { error: msgErr } = await supabase.from('chat_messages').delete().eq('session_id', sessionId)
  const { error: sumErr } = await supabase
    .from('chat_session_summaries')
    .delete()
    .eq('session_id', sessionId)
    .eq('user_id', userId)
  const { error: sesErr } = await supabase
    .from('chat_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', userId)
  return !msgErr && !sumErr && !sesErr
}

export async function insertChatMessagesDb(
  rows: Array<{
    session_id: string
    role: string
    content: string
    metadata?: ChatMessageMetadata
  }>
): Promise<boolean> {
  const { error } = await supabase.from('chat_messages').insert(
    rows.map((r) => ({
      session_id: r.session_id,
      role: r.role,
      content: r.content,
      ...(r.metadata ? { metadata: toDbMetadataJson(r.metadata) } : {}),
    }))
  )
  if (error) {
    console.error('Failed to persist chat messages:', error)
    return false
  }
  return true
}

export async function touchSessionDb(
  sessionId: string,
  payload: { last_activity: string; title?: string }
): Promise<boolean> {
  const { error } = await supabase.from('chat_sessions').update(payload).eq('id', sessionId)
  return !error
}

interface FaceScanChatContextRpc {
  allowed?: boolean
  skin_type?: string
  overall_score?: number
  concerns?: unknown
}

export async function resolveFaceScanChatPrefill(
  scanId: string,
  queryPrompt: string | null
): Promise<string | null> {
  try {
    const { data: scanCtx, error: rpcErr } = await supabase.rpc('get_face_scan_chat_context', {
      p_scan_id: scanId,
    })
    if (!rpcErr && scanCtx && typeof scanCtx === 'object' && !Array.isArray(scanCtx)) {
      const ctx = scanCtx as FaceScanChatContextRpc
      if (ctx.allowed) {
        const concernsList =
          Array.isArray(ctx.concerns) && ctx.concerns.length > 0
            ? ctx.concerns.map((c) => String(c)).join(', ')
            : 'tidak ada keluhan khusus'
        return queryPrompt
          ? `Halo Skinsistant! Terkait hasil analisis wajahku barusan (tipe kulit ${ctx.skin_type ?? 'normal'}, skor ${ctx.overall_score ?? '-'}/100): ${queryPrompt}`
          : `Halo Skinsistant, saya baru saja selesai melakukan analisis wajah. Hasil pemetaan menunjukkan tipe kulitku ${ctx.skin_type ?? 'normal'} (skor ${ctx.overall_score ?? '-'}/100) dengan perhatian pada: ${concernsList}. Bisa bantu buatkan rekomendasi rutinitas skincare pagi dan malam yang cocok untuk kondisiku?`
      }
    }
  } catch {
    // Fallback to raw queryPrompt below
  }
  return queryPrompt
}

