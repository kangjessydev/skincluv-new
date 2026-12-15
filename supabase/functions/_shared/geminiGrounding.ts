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
