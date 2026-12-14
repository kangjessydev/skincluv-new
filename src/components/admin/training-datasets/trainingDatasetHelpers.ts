import type { Json } from '@/types/database'
import type {
  DatasetExportPreview,
  DatasetMetrics,
  FeatureFilterValue,
  TierFilterValue,
  TrainingDatasetItem,
} from './types'

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
const SIGNED_URL_RE = /https?:\/\/[^\s"'<>]+(?:token=|Signature=|face-images)[^\s"'<>]*/gi
const NIK_RE = /\b\d{16}\b/g
const PHONE_RE = /(?:\+62|62|08)[0-9\-\s]{8,14}/g

function replaceAndCount(
  input: string,
  pattern: RegExp,
  placeholder: string
): { text: string; count: number } {
  let count = 0
  const text = input.replace(pattern, () => {
    count += 1
    return placeholder
  })
  return { text, count }
}

export function scrubPiiText(raw: string): { sanitized: string; redactions: number } {
  if (!raw) return { sanitized: '', redactions: 0 }

  let redactions = 0
  const r1 = replaceAndCount(raw, EMAIL_RE, '[REDACTED_EMAIL]')
  redactions += r1.count

  const r2 = replaceAndCount(r1.text, SIGNED_URL_RE, '[REDACTED_URL]')
  redactions += r2.count

  const r3 = replaceAndCount(r2.text, NIK_RE, '[REDACTED_ID]')
  redactions += r3.count

  const r4 = replaceAndCount(r3.text, PHONE_RE, '[REDACTED_PHONE]')
  redactions += r4.count

  return { sanitized: r4.text, redactions }
}

export function buildSanitizedJsonlExport(items: TrainingDatasetItem[]): DatasetExportPreview {
  const curated = items.filter(
    (item) => item.quality_tier === 'gold' || item.quality_tier === 'silver'
  )
  const skippedCandidateCount = items.length - curated.length

  let redactionCount = 0
  const lines = curated.map((item) => {
    const assistantRaw =
      typeof item.ideal_response === 'string'
        ? item.ideal_response
        : JSON.stringify(item.ideal_response)

    const sys = scrubPiiText(item.system_prompt)
    const usr = scrubPiiText(item.user_input)
    const asst = scrubPiiText(assistantRaw)
    redactionCount += sys.redactions + usr.redactions + asst.redactions

    return JSON.stringify({
      messages: [
        { role: 'system', content: sys.sanitized },
        { role: 'user', content: usr.sanitized },
        { role: 'assistant', content: asst.sanitized },
      ],
    })
  })

  return {
    lines,
    exportedCount: lines.length,
    skippedCandidateCount,
    redactionCount,
  }
}

export function downloadJsonlFile(lines: string[], filename: string): boolean {
  try {
    const blob = new Blob([lines.join('\n')], { type: 'application/jsonl;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}

export function parseDomainTags(raw: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of raw.split(',')) {
    const clean = part.trim().replace(/^#+/, '')
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.add(key)
      result.push(clean)
    }
  }
  return result
}

export function uniqueDomainTags(raw: string[] | null | undefined): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of raw) {
    const clean = typeof item === 'string' ? item.trim().replace(/^#+/, '') : ''
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.add(key)
      result.push(clean)
    }
  }
  return result
}

export function formatIdealResponse(ideal: Json): string {
  return JSON.stringify(ideal, null, 2)
}

export function filterTrainingDatasets(
  datasets: TrainingDatasetItem[],
  searchQuery: string,
  featureFilter: FeatureFilterValue,
  tierFilter: TierFilterValue
): TrainingDatasetItem[] {
  const q = searchQuery.trim().toLowerCase()
  return datasets.filter((item) => {
    if (featureFilter !== 'all' && item.feature_slug !== featureFilter) return false
    if (tierFilter !== 'all' && item.quality_tier !== tierFilter) return false
    if (!q) return true

    return (
      item.user_input.toLowerCase().includes(q) ||
      item.system_prompt.toLowerCase().includes(q) ||
      item.domain_tags.some((t) => t.toLowerCase().includes(q))
    )
  })
}

export function computeDatasetMetrics(datasets: TrainingDatasetItem[]): DatasetMetrics {
  const total = datasets.length
  const gold = datasets.filter((d) => d.quality_tier === 'gold').length
  const silver = datasets.filter((d) => d.quality_tier === 'silver').length
  const exemplars = datasets.filter((d) => d.is_few_shot_exemplar).length
  return { total, gold, silver, exemplars }
}

export function patchDatasetInList(
  datasets: TrainingDatasetItem[],
  id: string,
  patch: Partial<TrainingDatasetItem>
): TrainingDatasetItem[] {
  return datasets.map((d) => (d.id === id ? { ...d, ...patch } : d))
}
