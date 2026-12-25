// src/utils/complianceHighlight.ts
// Safe non-HTML text highlighter splitting text into Merah (high) / Kuning (medium) segments.

import type { ComplianceSeverity } from './complianceDisclaimer'

export interface HighlightFindingInput {
  rule_id: string
  matched_snippet: string
  severity: ComplianceSeverity
}

export interface HighlightSegment {
  text: string
  severity: ComplianceSeverity | null
  ruleIds: string[]
}

interface TextSpan {
  start: number
  end: number
  severity: ComplianceSeverity
  ruleId: string
}

function collectSpans(text: string, findings: readonly HighlightFindingInput[]): TextSpan[] {
  const lowerText = text.toLowerCase()
  const spans: TextSpan[] = []

  for (const finding of findings) {
    const snippet = finding.matched_snippet.trim()
    if (!snippet) continue
    const lowerSnippet = snippet.toLowerCase()
    let searchFrom = 0

    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(lowerSnippet, searchFrom)
      if (idx === -1) break
      spans.push({
        start: idx,
        end: idx + snippet.length,
        severity: finding.severity,
        ruleId: finding.rule_id,
      })
      searchFrom = idx + Math.max(snippet.length, 1)
    }
  }

  return spans
}

/**
 * Splits input text deterministically so overlapping matches escalate to 'high' (Merah)
 * without emitting duplicate characters or using raw HTML injection.
 */
export function buildHighlightSegments(
  text: string,
  findings: readonly HighlightFindingInput[]
): HighlightSegment[] {
  if (!text) return []
  const spans = collectSpans(text, findings)
  if (spans.length === 0) {
    return [{ text, severity: null, ruleIds: [] }]
  }

  const boundaries = new Set<number>([0, text.length])
  for (const span of spans) {
    boundaries.add(span.start)
    boundaries.add(span.end)
  }
  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b)

  const segments: HighlightSegment[] = []
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]
    const end = sortedPoints[i + 1]
    if (start >= end) continue

    const covering = spans.filter((s) => s.start <= start && s.end >= end)
    let severity: ComplianceSeverity | null = null
    const ruleIds: string[] = []
    if (covering.length > 0) {
      severity = covering.some((s) => s.severity === 'high') ? 'high' : 'medium'
      for (const c of covering) {
        if (!ruleIds.includes(c.ruleId)) ruleIds.push(c.ruleId)
      }
    }

    const slice = text.slice(start, end)
    const prev = segments[segments.length - 1]
    if (
      prev &&
      prev.severity === severity &&
      prev.ruleIds.length === ruleIds.length &&
      prev.ruleIds.every((id, idx) => id === ruleIds[idx])
    ) {
      prev.text += slice
    } else {
      segments.push({ text: slice, severity, ruleIds })
    }
  }

  return segments
}
