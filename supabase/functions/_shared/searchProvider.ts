// _shared/searchProvider.ts
// Pluggable web search provider (Tavily / Brave) with DB cache and timeouts.

import {
  buildSearchQuery,
  extractSkincareEntities,
  filterSkincareSources,
  formatSourcesForPrompt,
  needsWebSearch,
  type SearchSource,
} from './searchQuery.ts'

export {
  buildSearchQuery,
  extractSkincareEntities,
  filterSkincareSources,
  formatSourcesForPrompt,
  needsWebSearch,
  type SearchSource,
}

const SEARCH_TIMEOUT_MS = 8_000

function scheduleSearchBackground(task: PromiseLike<unknown>): void {
  const promise = Promise.resolve(task)
  if (typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function') {
    ;(globalThis as any).EdgeRuntime.waitUntil(promise)
  }
}

/**
 * Deterministic SHA-256 query cache hash (collision-safe replacement for 32-bit djb2).
 */
export async function hashQuery(query: string): Promise<string> {
  const normalized = query.toLowerCase().trim().replace(/\s+/g, ' ').slice(0, 200)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function fetchFromCache(
  supabase: any,
  queryHash: string
): Promise<SearchSource[] | null> {
  try {
    const { data, error } = await supabase
      .from('skincluv_knowledge_cache')
      .select('sources, hit_count')
      .eq('query_hash', queryHash)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle()

    if (error || !data) return null

    const hitUpdatePromise = Promise.resolve(
      supabase
        .from('skincluv_knowledge_cache')
        .update({ hit_count: (data.hit_count ?? 1) + 1 })
        .eq('query_hash', queryHash)
    ).then(
      ({ error: hitErr }: { error?: unknown }) => {
        if (hitErr) {
          console.warn('[searchProvider] Cache hit_count update warning:', hitErr)
        }
      },
      (hitErr: unknown) => {
        console.warn('[searchProvider] Cache hit_count update failed:', hitErr)
      }
    )
    scheduleSearchBackground(hitUpdatePromise)

    return Array.isArray(data.sources) ? (data.sources as SearchSource[]) : null
  } catch {
    return null
  }
}

export async function saveToCache(
  supabase: any,
  queryHash: string,
  queryText: string,
  sources: SearchSource[]
): Promise<void> {
  try {
    const { error } = await supabase.from('skincluv_knowledge_cache').upsert(
      {
        query_hash: queryHash,
        query_text: queryText.slice(0, 300),
        sources,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        hit_count: 1,
        created_at: new Date().toISOString(),
      },
      { onConflict: 'query_hash' }
    )
    if (error) {
      console.warn('[searchProvider] Cache upsert warning:', error)
    }
  } catch (err) {
    console.warn('[searchProvider] Failed to save cache:', err)
  }
}

async function callTavily(query: string, apiKey: string): Promise<SearchSource[]> {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      query,
      search_depth: 'advanced',
      max_results: 3,
      include_answer: false,
      include_raw_content: false,
      include_images: false,
    }),
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  })

  const rawText = await res.text()
  if (!res.ok) {
    throw new Error(`Tavily error ${res.status}: ${rawText.slice(0, 200)}`)
  }

  const data = JSON.parse(rawText)
  const results = Array.isArray(data.results) ? data.results : []

  return results.slice(0, 3).map((r: any) => ({
    title: String(r.title ?? '').slice(0, 120),
    url: String(r.url ?? ''),
    snippet: String(r.content ?? r.snippet ?? '').slice(0, 300),
    score: typeof r.score === 'number' ? r.score : undefined,
  }))
}

async function callBrave(query: string, apiKey: string): Promise<SearchSource[]> {
  const url = new URL('https://api.search.brave.com/res/v1/web/search')
  url.searchParams.set('q', query)
  url.searchParams.set('count', '3')
  url.searchParams.set('safesearch', 'moderate')

  const res = await fetch(url.toString(), {
    headers: {
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip',
      'X-Subscription-Token': apiKey,
    },
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  })

  const rawText = await res.text()
  if (!res.ok) {
    throw new Error(`Brave error ${res.status}: ${rawText.slice(0, 200)}`)
  }

  const data = JSON.parse(rawText)
  const results = Array.isArray(data.web?.results) ? data.web.results : []

  return results.slice(0, 3).map((r: any) => ({
    title: String(r.title ?? '').slice(0, 120),
    url: String(r.url ?? ''),
    snippet: String(r.description ?? '').slice(0, 300),
  }))
}

export async function fetchSearchResults(
  supabase: any,
  query: string
): Promise<SearchSource[]> {
  const queryHash = await hashQuery(query)

  const cached = await fetchFromCache(supabase, queryHash)
  if (cached && cached.length > 0) {
    console.log(`[searchProvider] Cache hit for hash: ${queryHash.slice(0, 12)}`)
    return cached
  }

  const { data: providerData } = await supabase
    .from('search_providers')
    .select('name, api_key_secret, base_url')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!providerData) {
    console.log('[searchProvider] No active search provider configured — skipping search')
    return []
  }

  let apiKey = ''
  try {
    const { data: keyData } = await supabase.rpc('get_decrypted_secret', {
      secret_name: providerData.api_key_secret,
    })
    if (keyData) apiKey = String(keyData)
  } catch {
    // fallback env
  }
  if (!apiKey) {
    const envKey = `AI_KEY_${providerData.api_key_secret.toUpperCase()}`
    apiKey = Deno.env.get(envKey) ?? ''
  }
  if (!apiKey) {
    console.warn(`[searchProvider] API key not found for provider: ${providerData.name}`)
    return []
  }

  let results: SearchSource[] = []
  try {
    if (providerData.name === 'tavily') {
      results = await callTavily(query, apiKey)
    } else if (providerData.name === 'brave') {
      results = await callBrave(query, apiKey)
    } else {
      console.warn(`[searchProvider] Unknown provider: ${providerData.name}`)
      return []
    }
  } catch (err) {
    console.warn('[searchProvider] Search call failed:', err)
    return []
  }

  const filtered = filterSkincareSources(results)
  if (filtered.length < results.length) {
    console.log(`[searchProvider] Filtered out ${results.length - filtered.length} non-skincare sources`)
  }

  if (filtered.length > 0) {
    scheduleSearchBackground(saveToCache(supabase, queryHash, query, filtered))
  }

  return filtered
}
