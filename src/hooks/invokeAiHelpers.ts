// src/hooks/invokeAiHelpers.ts
// Helper parsing DTO (RFC 021), humanisasi error AI & provenansi JSON (RFC 011)

export const AI_ERROR_USER_CANCELLED = 'USER_CANCELLED'

export const DEFAULT_CREDIT_COST: Record<string, number> = {
  face_analysis: 5,
  face_validation: 0,
  ingredient_scan: 3,
  chatbot: 1,
}

export const FEATURE_LABELS: Record<string, string> = {
  face_analysis: 'Scan Wajah Spesialis',
  face_validation: 'Validasi Foto Wajah',
  ingredient_scan: 'Analisis Komposisi Produk',
  chatbot: 'Konsultasi Skinsistant AI',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function parseEdgeErrorBody(context: unknown): Promise<Record<string, unknown> | null> {
  if (!isRecord(context)) return null
  try {
    if (typeof context.clone === 'function') {
      const cloned = (context.clone as () => unknown)()
      if (isRecord(cloned) && typeof cloned.json === 'function') {
        const parsed = await (cloned.json as () => Promise<unknown>)()
        return isRecord(parsed) ? parsed : null
      }
    }
    if (typeof context.json === 'function') {
      const parsed = await (context.json as () => Promise<unknown>)()
      return isRecord(parsed) ? parsed : null
    }
  } catch {
    return null
  }
  return null
}

export function extractErrorMessage(payload: unknown, fallback = ''): string {
  if (typeof payload === 'string') return payload
  if (!isRecord(payload)) return fallback

  if (typeof payload.error === 'string' && payload.error) {
    return payload.error
  }
  if (isRecord(payload.error) && typeof payload.error.message === 'string' && payload.error.message) {
    return payload.error.message
  }
  if (typeof payload.message === 'string' && payload.message) {
    return payload.message
  }
  return fallback
}

export function extractErrorCode(payload: unknown): string | null {
  if (!isRecord(payload)) return null
  if (typeof payload.code === 'string' && payload.code) return payload.code
  if (typeof payload.error_code === 'string' && payload.error_code) return payload.error_code
  if (isRecord(payload.error)) {
    if (typeof payload.error.error_code === 'string' && payload.error.error_code) {
      return payload.error.error_code
    }
    if (typeof payload.error.code === 'string' && payload.error.code) {
      return payload.error.code
    }
  }
  return null
}

export function extractQuotaFallbackMeta(
  errBody: Record<string, unknown> | null,
  fallbackFeatureSlug: string
): { coinCost: number | null; featureSlug: string } {
  if (!errBody) {
    return { coinCost: null, featureSlug: fallbackFeatureSlug }
  }
  const nestedErr = isRecord(errBody.error) ? errBody.error : null

  let coinCost: number | null = null
  if (typeof errBody.coin_cost === 'number') {
    coinCost = errBody.coin_cost
  } else if (typeof errBody.credit_cost === 'number') {
    coinCost = errBody.credit_cost
  } else if (typeof nestedErr?.coin_cost === 'number') {
    coinCost = nestedErr.coin_cost
  } else if (typeof nestedErr?.credit_cost === 'number') {
    coinCost = nestedErr.credit_cost
  }

  const featureSlug =
    typeof errBody.feature_slug === 'string' && errBody.feature_slug
      ? errBody.feature_slug
      : typeof nestedErr?.feature_slug === 'string' && nestedErr.feature_slug
        ? nestedErr.feature_slug
        : fallbackFeatureSlug

  return { coinCost, featureSlug }
}

export function isQuotaOrCreditRejection(
  status: number | undefined,
  errBody: Record<string, unknown> | null,
  fnErrorMessage?: string
): boolean {
  if (status === 402) return true
  const code = extractErrorCode(errBody)
  if (code === 'QUOTA_EXCEEDED' || code === 'INSUFFICIENT_CREDITS') return true

  const fnMsg = typeof fnErrorMessage === 'string' ? fnErrorMessage.toLowerCase() : ''
  return fnMsg.includes('402')
}

export function isStrictInsufficientCredits(
  status: number | undefined,
  payload: unknown
): boolean {
  if (status === 402) return true
  const code = extractErrorCode(payload)
  return code === 'INSUFFICIENT_CREDITS'
}

export function humanizeAiErrorMessage(rawMsg: string): string {
  const lowerMsg = rawMsg.toLowerCase()
  if (lowerMsg.includes('failed to fetch') || lowerMsg.includes('networkerror') || lowerMsg.includes('connection')) {
    return 'Koneksi internet terputus atau tidak stabil. Periksa jaringan Anda dan coba lagi. Saldo Credit tetap aman.'
  }
  if (lowerMsg.includes('timeout') || lowerMsg.includes('aborterror') || lowerMsg.includes('504')) {
    return 'Waktu pemrosesan AI habis karena server memakan waktu lebih lama. Silakan coba kembali. Saldo Credit kamu tetap aman.'
  }
  if (lowerMsg.includes('503') || lowerMsg.includes('unavailable') || lowerMsg.includes('high demand') || lowerMsg.includes('gemini api error')) {
    return 'Layanan AI Google sedang mengalami lonjakan antrean padat sesaat. Silakan coba kembali dalam 15–20 detik. Saldo Credit kamu aman.'
  }
  if (lowerMsg.includes('429') || lowerMsg.includes('resource_exhausted') || lowerMsg.includes('rate limit')) {
    return 'Batas permintaan AI per menit tercapai. Silakan jeda sebentar (30 detik) lalu coba kembali. Saldo Credit kamu aman.'
  }
  if (rawMsg.includes('{"error"')) {
    return 'Layanan AI sedang mengalami gangguan sementara. Silakan coba beberapa saat lagi. Saldo Credit kamu aman.'
  }
  return rawMsg
}

export function parseAiContentOrPassThrough<T>(data: Record<string, unknown>): T {
  const contentStr = typeof data.content === 'string' ? data.content : ''
  try {
    const cleanedStr = contentStr.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    let parsedObj: unknown
    try {
      parsedObj = JSON.parse(cleanedStr)
    } catch {
      const jsonMatch = contentStr.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        return data as unknown as T
      }
      parsedObj = JSON.parse(jsonMatch[0])
    }

    if (isRecord(parsedObj)) {
      if (data.cached) {
        parsedObj.cached = true
        parsedObj.cached_at = data.cached_at
        parsedObj.scan_id = data.scan_id
      }
      if (data.image_content_hash) {
        parsedObj.image_content_hash = data.image_content_hash
      }
      if (data.analysis_version) {
        parsedObj.analysis_version = data.analysis_version
      }
    }

    return parsedObj as T
  } catch {
    return data as unknown as T
  }
}
