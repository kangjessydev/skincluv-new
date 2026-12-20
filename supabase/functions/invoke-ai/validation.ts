// invoke-ai/validation.ts
// Strict payload validation, response helpers, hashing, and background scheduling.

import { getCorsHeaders } from '../_shared/cors.ts'
import {
  ALLOWED_FEATURE_SLUGS,
  type AIErrorDTO,
  type FeatureSlug,
  type IncomingMessage,
  type SanitizedInputContext,
  type ValidatedInvokeRequest,
} from './types.ts'

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const MAX_MESSAGES = 50
const MAX_TEXT_CHARS = 12_000
const MAX_IMAGE_BASE64_CHARS = 8_000_000
const MAX_INGREDIENT_TEXT_CHARS = 6_000

export function scheduleBackground(task: PromiseLike<unknown>): void {
  const promise = Promise.resolve(task)
  if (typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function') {
    ;(globalThis as any).EdgeRuntime.waitUntil(promise)
  }
}

export function extractMessageText(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part
        if (part && typeof part === 'object' && typeof (part as any).text === 'string') {
          return (part as any).text
        }
        return ''
      })
      .filter(Boolean)
      .join(' ')
  }
  return ''
}

export async function computeSha256(dataStr: string): Promise<string> {
  const data = new TextEncoder().encode(dataStr)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function tryParseAiJson<T = Record<string, unknown>>(content: string): T | null {
  try {
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    return JSON.parse(cleaned) as T
  } catch {
    return null
  }
}

export function isRejectedVisualScan(featureSlug: FeatureSlug, rawContent: string): boolean {
  if (featureSlug !== 'face_analysis' && featureSlug !== 'ingredient_scan') {
    return false
  }
  const parsed = tryParseAiJson<Record<string, unknown>>(rawContent)
  if (!parsed) return false
  if (featureSlug === 'face_analysis') {
    return parsed.is_valid_face === false
  }
  return parsed.is_valid_skincare === false || parsed.is_readable === false
}

export function jsonResponse(req: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    status,
  })
}

export function jsonError(req: Request, message: string, status: number, code?: string): Response {
  return jsonResponse(req, { success: false, error: message, ...(code ? { code } : {}) }, status)
}

export function jsonAiError(req: Request, dto: AIErrorDTO, status: number): Response {
  return jsonResponse(req, dto, status)
}

export function detectBase64ImageMime(
  base64: string,
  mimeHint?: unknown
): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (base64.startsWith('iVBORw')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  if (base64.startsWith('/9j/')) return 'image/jpeg'
  if (typeof mimeHint === 'string') {
    const normalized = mimeHint.trim().toLowerCase()
    if (normalized === 'image/png' || normalized === 'image/webp' || normalized === 'image/jpeg') {
      return normalized
    }
    if (normalized === 'image/jpg') return 'image/jpeg'
  }
  return 'image/jpeg'
}

export function sanitizeImageInput(raw: string, mimeHint?: unknown): {
  base64: string
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
} | null {
  let trimmed = raw.trim()
  let dataUrlMime: string | undefined

  const dataUrlMatch = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,/i)
  if (dataUrlMatch) {
    dataUrlMime = dataUrlMatch[1].toLowerCase()
    trimmed = trimmed.slice(dataUrlMatch[0].length).trim()
  }

  if (
    !trimmed ||
    trimmed.length < 16 ||
    trimmed.length > MAX_IMAGE_BASE64_CHARS ||
    !/^[A-Za-z0-9+/=\s]+$/.test(trimmed)
  ) {
    return null
  }
  return { base64: trimmed, mimeType: detectBase64ImageMime(trimmed, dataUrlMime ?? mimeHint) }
}

export async function parseAndValidateRequest(
  req: Request
): Promise<{ ok: true; data: ValidatedInvokeRequest } | { ok: false; response: Response }> {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return { ok: false, response: jsonError(req, 'Payload JSON tidak valid.', 400) }
  }

  const rawSlug = typeof body?.feature_slug === 'string' ? body.feature_slug.trim() : ''
  if (!ALLOWED_FEATURE_SLUGS.has(rawSlug as FeatureSlug)) {
    return { ok: false, response: jsonError(req, 'Feature slug tidak valid atau tidak diizinkan.', 400) }
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    return { ok: false, response: jsonError(req, 'Field messages wajib berupa array 1..50 pesan.', 400) }
  }

  const normalizedMessages: IncomingMessage[] = []
  for (const item of body.messages) {
    if (!item || typeof item !== 'object') {
      return { ok: false, response: jsonError(req, 'Format item pesan tidak valid.', 400) }
    }
    const role = (item as any).role
    if (role !== 'user' && role !== 'assistant') {
      return { ok: false, response: jsonError(req, 'Role pesan harus user atau assistant.', 400) }
    }
    const content = (item as any).content
    if (typeof content === 'string') {
      if (content.length > MAX_TEXT_CHARS) {
        return { ok: false, response: jsonError(req, 'Panjang teks pesan melebihi batas maksimum.', 400) }
      }
      normalizedMessages.push({ role, content })
    } else if (Array.isArray(content) && content.length > 0 && content.length <= 10) {
      normalizedMessages.push({ role, content })
    } else {
      return { ok: false, response: jsonError(req, 'Konten pesan tidak valid.', 400) }
    }
  }

  // [SEC-E04] Strict allowlist for input_context — never forward arbitrary client keys into prompts
  const rawCtx = body?.input_context && typeof body.input_context === 'object'
    ? (body.input_context as Record<string, unknown>)
    : {}
  const sanitizedCtx: SanitizedInputContext = {}

  if (typeof rawCtx.image_base64 === 'string' && rawCtx.image_base64.trim().length > 0) {
    const img = sanitizeImageInput(rawCtx.image_base64, rawCtx.image_mime_type)
    if (!img) {
      return { ok: false, response: jsonError(req, 'Ukuran gambar melebihi batas aman atau format tidak valid.', 400) }
    }
    sanitizedCtx.image_base64 = img.base64
    sanitizedCtx.image_mime_type = img.mimeType
  }

  if (typeof rawCtx.ingredient_text === 'string' && rawCtx.ingredient_text.trim().length > 0) {
    sanitizedCtx.ingredient_text = rawCtx.ingredient_text.trim().slice(0, MAX_INGREDIENT_TEXT_CHARS)
  }

  const rawSessionId = typeof body?.session_id === 'string' ? body.session_id.trim() : ''
  const sessionId = UUID_REGEX.test(rawSessionId) ? rawSessionId : undefined

  const opIdCandidate = typeof body?.client_operation_id === 'string'
    ? body.client_operation_id.trim()
    : (typeof body?.idempotency_key === 'string' ? body.idempotency_key.trim() : '')
  const operationRef: string = UUID_REGEX.test(opIdCandidate) ? opIdCandidate : crypto.randomUUID()

  const rawMsgCount = typeof body?.message_count === 'number' && Number.isFinite(body.message_count)
    ? Math.max(0, Math.floor(body.message_count))
    : 0

  return {
    ok: true,
    data: {
      feature_slug: rawSlug as FeatureSlug,
      messages: normalizedMessages,
      input_context: sanitizedCtx,
      use_coins: body?.use_coins === true,
      session_id: sessionId,
      message_count: rawMsgCount,
      operationRef,
      force_reanalysis: body?.force_reanalysis === true,
      stream: body?.stream === true,
    },
  }
}
