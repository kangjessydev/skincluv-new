import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  extractGeminiGrounding,
  isSafeHttpUrl,
  mergeGroundingSources,
} from '../supabase/functions/_shared/geminiGrounding'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

describe('Skinsistant 2.0 Grounding, Citations & Packaging Upload Contracts', () => {
  it('memvalidasi URL eksternal secara ketat dan menolak javascript:/data:', () => {
    expect(isSafeHttpUrl('https://cekbpom.pom.go.id/produk')).toBe(
      'https://cekbpom.pom.go.id/produk'
    )
    expect(isSafeHttpUrl('http://example.com/artikel')).toBe('http://example.com/artikel')
    expect(isSafeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(isSafeHttpUrl('')).toBeNull()
  })

  it('mengekstrak webSearchQueries & groundingChunks dari Gemini REST dan melakukan deduplikasi', () => {
    const parsed = extractGeminiGrounding({
      webSearchQueries: [
        'niacinamide fungsi kulit berminyak',
        'niacinamide fungsi kulit berminyak',
        '  bpom sunscreen gel  ',
      ],
      groundingChunks: [
        { web: { uri: 'https://www.alodokter.com/niacinamide', title: 'Manfaat Niacinamide' } },
        { web: { uri: 'https://www.alodokter.com/niacinamide', title: 'Duplikat' } },
        { web: { uri: 'https://cekbpom.pom.go.id/check', title: '   ' } },
        { web: { uri: 'javascript:alert(1)', title: 'Bahaya XSS' } },
      ],
    })

    expect(parsed.queries).toEqual(['niacinamide fungsi kulit berminyak', 'bpom sunscreen gel'])
    expect(parsed.sources).toEqual([
      {
        title: 'Manfaat Niacinamide',
        url: 'https://www.alodokter.com/niacinamide',
        snippet: 'Sumber terverifikasi Google Search',
      },
      {
        title: 'cekbpom.pom.go.id',
        url: 'https://cekbpom.pom.go.id/check',
        snippet: 'Sumber terverifikasi Google Search',
      },
    ])

    expect(extractGeminiGrounding(null)).toEqual({ queries: [], sources: [] })
  })

  it('menggabungkan sumber antar chunk streaming tanpa duplikat dan mematuhi batas maxCount', () => {
    const existing = [
      { title: 'Sumber 1', url: 'https://a.com/1', snippet: 's1' },
      { title: 'Sumber 2', url: 'https://b.com/2', snippet: 's2' },
    ]
    const incoming = [
      { title: 'Duplikat 2', url: 'https://b.com/2', snippet: 'dup' },
      { title: 'Sumber 3', url: 'https://c.com/3', snippet: 's3' },
      { title: 'Sumber 4', url: 'https://d.com/4', snippet: 's4' },
    ]

    const merged = mergeGroundingSources(existing, incoming, 3)
    expect(merged.map((s) => s.url)).toEqual([
      'https://a.com/1',
      'https://b.com/2',
      'https://c.com/3',
    ])
  })

  it('membuka detail pencarian web dan akses Google Search Grounding untuk seluruh pengguna chatbot', () => {
    const timeline = fs.readFileSync(
      path.join(ROOT_DIR, 'src/components/chat/ChatThinkingTimeline.tsx'),
      'utf8'
    )
    const promptBuilder = fs.readFileSync(
      path.join(ROOT_DIR, 'supabase/functions/invoke-ai/promptBuilder.ts'),
      'utf8'
    )

    expect(timeline).not.toContain("stage.step !== 'web_search'")
    expect(promptBuilder).not.toContain("featureSlug === 'chatbot' && isPro")
    expect(promptBuilder).toContain('fetchGoogleSearchGrounding')
    expect(promptBuilder).toContain('useNativeGoogleSearch = false')
  })
})
