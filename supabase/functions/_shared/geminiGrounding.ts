// _shared/geminiGrounding.ts
// Pure Google Search Grounding metadata parser and safe external URL sanitizer.

export interface GroundingSource {
  title: string
  url: string
  snippet: string
}

export interface ExtractedGrounding {
  queries: string[]
  sources: GroundingSource[]
}

export function isSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
  } catch {
    return null
  }
}

function resolveHostnameLabel(safeUrl: string): string {
  try {
    return new URL(safeUrl).hostname.replace(/^www\./, '') || safeUrl
  } catch {
    return safeUrl
  }
}

export function mergeGroundingSources(
  existing: GroundingSource[],
  incoming: GroundingSource[],
  maxCount = 6
): GroundingSource[] {
  const seen = new Set<string>()
  const merged: GroundingSource[] = []

  for (const src of [...existing, ...incoming]) {
    const safeUrl = isSafeHttpUrl(src.url)
    if (!safeUrl || seen.has(safeUrl)) continue
    seen.add(safeUrl)
    merged.push({
      title: src.title?.trim() || resolveHostnameLabel(safeUrl),
      url: safeUrl,
      snippet: src.snippet?.trim() || 'Sumber terverifikasi Google Search',
    })
    if (merged.length >= maxCount) break
  }

  return merged
}

export function extractGeminiGrounding(rawMetadata: unknown): ExtractedGrounding {
  if (!rawMetadata || typeof rawMetadata !== 'object' || Array.isArray(rawMetadata)) {
    return { queries: [], sources: [] }
  }

  const meta = rawMetadata as Record<string, unknown>
  const rawQueries = Array.isArray(meta.webSearchQueries) ? meta.webSearchQueries : []
  const querySet = new Set<string>()
  const queries: string[] = []
  for (const q of rawQueries) {
    if (typeof q !== 'string') continue
    const clean = q.trim()
    if (!clean || querySet.has(clean)) continue
    querySet.add(clean)
    queries.push(clean)
    if (queries.length >= 5) break
  }

  const rawChunks = Array.isArray(meta.groundingChunks) ? meta.groundingChunks : []
  const candidateSources: GroundingSource[] = []
  for (const chunk of rawChunks) {
    if (!chunk || typeof chunk !== 'object') continue
    const web = (chunk as Record<string, unknown>).web
    if (!web || typeof web !== 'object') continue
    const webRec = web as Record<string, unknown>
    const safeUrl = isSafeHttpUrl(webRec.uri)
    if (!safeUrl) continue
    const rawTitle = typeof webRec.title === 'string' ? webRec.title.trim() : ''
    candidateSources.push({
      title: rawTitle || resolveHostnameLabel(safeUrl),
      url: safeUrl,
      snippet: 'Sumber terverifikasi Google Search',
    })
  }

  return {
    queries,
    sources: mergeGroundingSources([], candidateSources, 6),
  }
}

/**
 * Normalizes internal message parts for Gemini REST Protobuf schema.
 * Strips non-schema `type` keys that trigger HTTP 400 INVALID_ARGUMENT.
 */
export function toGeminiPart(part: unknown): Record<string, unknown> {
  if (typeof part === 'string') return { text: part }
  if (part && typeof part === 'object') {
    const rec = part as Record<string, unknown>
    if ('inlineData' in rec && rec.inlineData) return { inlineData: rec.inlineData }
    if (typeof rec.text === 'string') return { text: rec.text }
    const { type: _omit, ...rest } = rec
    return rest
  }
  return { text: String(part ?? '') }
}

import { AI_ROUTER } from './aiPricing.ts'

const GROUNDING_MODELS = [AI_ROUTER.DEFAULT_MODEL] as const
const GROUNDING_TIMEOUT_MS = 8_000
const GROUNDING_SYSTEM_INSTRUCTION =
  'Kamu adalah asisten riset literatur skincare & dermatologi. Rangkum fakta objektif dan regulasi kosmetik secara ringkas (maksimal 5 poin) berdasarkan hasil Google Search. Jangan mengarang.'

/**
 * Executes an isolated, strictly PII-free Google Search Grounding sub-call.
 * Only deterministic searchQuery text is sent — never user names, memories, or scan data (Invariant 5).
 */
export async function fetchGoogleSearchGrounding(params: {
  apiKey: string
  searchQuery: string
  signal?: AbortSignal
}): Promise<{ queries: string[]; sources: GroundingSource[]; summary: string }> {
  const cleanQuery = params.searchQuery.trim()
  if (!params.apiKey || !cleanQuery) {
    return { queries: [], sources: [], summary: '' }
  }

  for (const modelName of GROUNDING_MODELS) {
    if (params.signal?.aborted) {
      return { queries: [], sources: [], summary: '' }
    }

    const controller = new AbortController()
    const onExternalAbort = () => controller.abort()
    params.signal?.addEventListener('abort', onExternalAbort)
    const timeoutId = setTimeout(() => controller.abort(), GROUNDING_TIMEOUT_MS)

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': params.apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: GROUNDING_SYSTEM_INSTRUCTION }] },
            contents: [{ role: 'user', parts: [{ text: cleanQuery }] }],
            tools: [{ googleSearch: {} }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 320,
              thinkingConfig: { thinkingLevel: 'minimal' },
            },
          }),
          signal: controller.signal,
        }
      )

      if (!res.ok) {
        console.warn(`[geminiGrounding] ${modelName} returned ${res.status}, trying fallback if available.`)
        continue
      }

      const data = await res.json()
      const candidate = data?.candidates?.[0]
      const parts: Array<Record<string, unknown>> = Array.isArray(candidate?.content?.parts)
        ? candidate.content.parts
        : []
      const summary = parts
        .filter((p) => typeof p?.text === 'string' && p?.thought !== true)
        .map((p) => String(p.text))
        .join('')
        .trim()
        .slice(0, 900)
      const extracted = extractGeminiGrounding(candidate?.groundingMetadata)
      return { queries: extracted.queries, sources: extracted.sources, summary }
    } catch (err) {
      if (params.signal?.aborted) {
        return { queries: [], sources: [], summary: '' }
      }
      console.warn(`[geminiGrounding] ${modelName} error:`, err)
    } finally {
      clearTimeout(timeoutId)
      params.signal?.removeEventListener('abort', onExternalAbort)
    }
  }

  return { queries: [], sources: [], summary: '' }
}
