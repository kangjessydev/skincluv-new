// src/pages/app/chatbotTypes.ts
// Shared types, deterministic greeting shortcuts, action tag parser, and safe external URL validator.

import type { ChatAttachmentDescriptor } from '@/components/chat/ChatAttachmentSlot'
import type { Json } from '@/types/database'

export interface ClinicalMemory {
  id: string
  memory_type: 'allergy' | 'sensitivity' | 'treatment_reaction' | 'preference' | 'skin_trend'
  entity: string
  clinical_fact: string
  confidence_score: number
  created_at: string
}

export interface ChatSource {
  title: string
  url: string
  snippet: string
}

export type AiFeedbackRating = -1 | 0 | 1

export interface ChatMessageMetadata {
  schema_version?: number
  attachments?: ChatAttachmentDescriptor[]
  sources?: ChatSource[]
  actions?: ChatAction[]
  log_id?: string
  feedback?: AiFeedbackRating
}

export interface Message {
  id: string
  sender: 'user' | 'bot'
  text: string
  created_at: string
  metadata?: ChatMessageMetadata
}

export interface Session {
  id: string
  title: string | null
  created_at: string
  last_activity?: string
}

export type ChatAction = 'FACE_SCAN' | 'INGREDIENT_SCAN'
export type ChatConfirmAction = 'clear_memories' | 'reset_session' | 'delete_session'

export type ChatStageStep =
  | 'context'
  | 'ingredients'
  | 'scan_history'
  | 'clinical_rules'
  | 'web_search'
  | 'generating'

export interface ChatStageItem {
  step: ChatStageStep
  status: 'running' | 'done' | 'skipped'
  label: string
  detail?: string
}

export interface ChatToastNotice {
  variant: 'success' | 'error'
  message: string
}

export const BANNER_BUBBLE_THRESHOLD = 8
export const DEFAULT_PHOTO_ANALYSIS_PROMPT =
  'Tolong baca dan analisis komposisi produk skincare pada foto kemasan ini sesuai profil kulitku.'

export function formatPhotoChatBubbleText(query: string, hasPhoto: boolean): string {
  return hasPhoto ? `📷 [Foto kemasan dilampirkan]\n${query}` : query
}

export const SUGGESTION_CHIPS = [
  'Bolehkah Retinol dipakai bareng AHA/BHA?',
  'Susunkan rutinitas skincare pagi & malam sesuai profil kulitku',
  'Bandingkan serum untuk kulitku dari katalog produk',
  'Cari referensi terbaru soal Niacinamide vs Azelaic Acid',
]

const TRIVIAL_GREETING_RESPONSES: Record<string, string> = {
  halo: 'Halo! Ada yang ingin Anda tanyakan seputar kulit atau perawatan hari ini?',
  hai: 'Hai! Ada yang bisa saya bantu seputar perawatan kulit Anda?',
  hi: 'Hai! Ada yang bisa saya bantu seputar perawatan kulit Anda?',
  hallo: 'Halo! Ada yang ingin Anda tanyakan seputar kulit atau perawatan hari ini?',
  permisi: 'Halo, silakan! Ada yang ingin ditanyakan seputar kulit?',
  makasih: 'Sama-sama! Semoga informasinya bermanfaat.',
  'terima kasih': 'Sama-sama! Semoga informasinya bermanfaat.',
  thanks: 'Sama-sama! Semoga informasinya bermanfaat.',
  ok: 'Baik, ada hal lain yang ingin Anda konsultasikan?',
  oke: 'Baik, ada hal lain yang ingin Anda konsultasikan?',
  siap: 'Siap! Ada hal lain yang bisa saya bantu?',
}

export function getTrivialGreetingReply(text: string): string | null {
  const normalized = text.trim().toLowerCase().replace(/[!.?,]+$/g, '')
  return TRIVIAL_GREETING_RESPONSES[normalized] ?? null
}

export function parseMessageAction(text: string): { cleanText: string; actions: ChatAction[] } {
  if (!text) return { cleanText: '', actions: [] }
  const actions: ChatAction[] = []
  if (text.includes('[ACTION:FACE_SCAN]')) actions.push('FACE_SCAN')
  if (text.includes('[ACTION:INGREDIENT_SCAN]')) actions.push('INGREDIENT_SCAN')
  const cleanText = text.replace(/\[ACTION:[A-Z_]+\]/gi, '').trim()
  return { cleanText, actions }
}

/** Validate external search URLs against HTTP(S) only to prevent javascript:/data: injection. */
export function toSafeExternalHref(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

export function sanitizeChatActions(raw: unknown): ChatAction[] {
  if (!Array.isArray(raw)) return []
  const valid = new Set<ChatAction>()
  for (const item of raw) {
    if (item === 'FACE_SCAN' || item === 'INGREDIENT_SCAN') valid.add(item)
  }
  return Array.from(valid)
}

export function sanitizeChatSources(raw: unknown): ChatSource[] {
  if (!Array.isArray(raw)) return []
  const valid: ChatSource[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const safeUrl = toSafeExternalHref(rec.url)
    if (!safeUrl) continue
    valid.push({
      title: typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : safeUrl,
      url: safeUrl,
      snippet: typeof rec.snippet === 'string' ? rec.snippet.trim() : '',
    })
  }
  return valid
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function sanitizeUuid(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const clean = raw.trim()
  return UUID_REGEX.test(clean) ? clean : undefined
}

export function sanitizeFeedbackRating(raw: unknown): AiFeedbackRating | undefined {
  if (raw === -1 || raw === 0 || raw === 1) return raw
  return undefined
}

export function toDbMetadataJson(meta: ChatMessageMetadata): Json {
  return meta as unknown as Json
}

const formatChatTime = (): string =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export function buildLocalMessage(
  sender: 'user' | 'bot',
  text: string,
  options?: { idPrefix?: string; metadata?: ChatMessageMetadata }
): Message {
  return {
    id: `${options?.idPrefix ?? sender}-${Date.now()}`,
    sender,
    text,
    created_at: formatChatTime(),
    ...(options?.metadata ? { metadata: options.metadata } : {}),
  }
}

function asPlainRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function extractBotReplyPayload(res: Record<string, unknown>): {
  replyText: string
  metadata: ChatMessageMetadata
} {
  const dataObj = asPlainRecord(res.data)
  const rawReply = res.content ?? res.reply ?? dataObj?.reply ?? dataObj?.answer ?? dataObj?.text
  const replyText =
    typeof rawReply === 'string' && rawReply.trim()
      ? rawReply
      : 'Maaf, saya tidak dapat memproses tanggapan saat ini.'
  const rawMeta = asPlainRecord(res.metadata) ?? asPlainRecord(dataObj?.metadata) ?? {}
  const validatedSources = sanitizeChatSources(res.sources)
  const rawActions =
    res.actions ??
    dataObj?.actions ??
    (res.action ? [res.action] : dataObj?.action ? [dataObj.action] : [])
  const validatedActions = sanitizeChatActions(rawActions)
  const logId = sanitizeUuid(res.log_id ?? dataObj?.log_id ?? rawMeta.log_id)
  const metadata: ChatMessageMetadata = {
    schema_version: typeof rawMeta.schema_version === 'number' ? rawMeta.schema_version : 1,
    attachments: Array.isArray(rawMeta.attachments)
      ? (rawMeta.attachments as ChatMessageMetadata['attachments'])
      : [],
    ...(validatedSources.length > 0 ? { sources: validatedSources } : {}),
    ...(validatedActions.length > 0 ? { actions: validatedActions } : {}),
    ...(logId ? { log_id: logId } : {}),
  }
  return { replyText, metadata }
}

export function buildErrorBotMessage(lastErr: string | null, chatbotCost: number): Message {
  const isInsufficient = lastErr === 'INSUFFICIENT_CREDITS'
  return buildLocalMessage(
    'bot',
    isInsufficient
      ? `Credits kamu tidak mencukupi untuk konsultasi ini (butuh ${chatbotCost} Credit). Kamu bisa mengumpulkan Credits gratis dengan menyelesaikan [Misi Harian](/missions) atau [Tingkatkan Akun](/paket) ke Paket Glow / PRO untuk kuota bulanan.`
      : lastErr ||
          'Maaf, server AI sedang mengalami kendala sesaat saat memproses jawaban. Credit kamu tidak berkurang. Silakan coba kirim pesan lagi.',
    { idPrefix: isInsufficient ? 'insufficient' : 'error' }
  )
}

