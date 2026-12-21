import React from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface FormattedMarkdownProps {
  content: string
  userName?: string
  className?: string
}

function hasWhitespaceOrControlChar(value: string): boolean {
  if (/\s/.test(value)) return true
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

function classifySafeMarkdownHref(rawHref: string): { kind: 'internal' | 'external'; href: string } | null {
  const trimmed = rawHref.trim()
  if (!trimmed || hasWhitespaceOrControlChar(trimmed)) return null

  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('\\') &&
    !trimmed.includes('://')
  ) {
    return { kind: 'internal', href: trimmed }
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:') {
      return { kind: 'external', href: parsed.toString() }
    }
  } catch {
    return null
  }

  return null
}

export default function FormattedMarkdown({
  content,
  userName = 'Pengguna',
  className = '',
}: FormattedMarkdownProps) {
  if (!content) return null

  let rawText = content
    .replace(/\{\{\s*user_name\s*\}\}/gi, userName)
    .replace(/\{\{\s*name\s*\}\}/gi, userName)
    .replace(/\{\{\s*user\s*\}\}/gi, userName)

  rawText = rawText.replace(/(\S)\s+(\d+\.\s+\*\*)/g, '$1\n\n$2')

  const rawBlocks = rawText
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)

  const renderInlineStyles = (text: string, insideLink = false): React.ReactNode[] => {
    if (!text) return []

    const tokenRegex =
      /(\[[^\]\n]+\]\([^\s)\n]+\)|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\b\*[^\s*][^*]*\*\b|(?<=\s|^|\()\*[^\s*][^*]*\*(?=\s|$|\.|,|>|!|\?|\)))/g

    const parts = text.split(tokenRegex)

    return parts.map((part, idx) => {
      if (!part) return null

      if (!insideLink && part.startsWith('[') && part.endsWith(')')) {
        const linkMatch = /^\[([^\]\n]+)\]\(([^\s)\n]+)\)$/.exec(part)
        if (linkMatch) {
          const [, label, rawUrl] = linkMatch
          const safeHref = classifySafeMarkdownHref(rawUrl)
          if (safeHref?.kind === 'internal') {
            return (
              <Link
                key={idx}
                to={safeHref.href}
                className="font-semibold text-primary underline underline-offset-2 hover:text-brand-hover"
              >
                {renderInlineStyles(label, true)}
              </Link>
            )
          }
          if (safeHref?.kind === 'external') {
            return (
              <a
                key={idx}
                href={safeHref.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline underline-offset-2 hover:text-brand-hover"
              >
                {renderInlineStyles(label, true)}
              </a>
            )
          }
          return <React.Fragment key={idx}>{renderInlineStyles(label, true)}</React.Fragment>
        }
      }

      if (
        (part.startsWith('**') && part.endsWith('**')) ||
        (part.startsWith('__') && part.endsWith('__'))
      ) {
        return (
          <strong key={idx} className="font-bold text-foreground">
            {renderInlineStyles(part.slice(2, -2), insideLink)}
          </strong>
        )
      }

      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em] font-medium text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        )
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={idx} className="italic">
            {part.slice(1, -1)}
          </em>
        )
      }

      return part
    })
  }

  const renderTableBlock = (lines: string[], key: number) => {
    const dataLines = lines.filter((l) => !/^\|?\s*[-:]+[-|\s:]*$/.test(l))
    if (dataLines.length === 0) return null

    const parseRow = (rowStr: string) =>
      rowStr
        .split('|')
        .map((cell) => cell.trim())
        .filter((cell, idx, arr) => {
          if ((idx === 0 || idx === arr.length - 1) && cell === '') return false
          return true
        })

    const headerCells = parseRow(dataLines[0])
    const bodyRows = dataLines.slice(1).map(parseRow)

    return (
      <div key={key} className="my-2 w-full overflow-x-auto rounded-xl border border-border">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          {headerCells.length > 0 && (
            <thead className="bg-muted/60">
              <tr>
                {headerCells.map((cell, cIdx) => (
                  <th key={cIdx} className="border-b border-border px-3 py-2 font-bold text-foreground">
                    {renderInlineStyles(cell)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {bodyRows.map((rCells, rIdx) => (
              <tr key={rIdx} className="border-b border-border/70 last:border-b-0">
                {rCells.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2 align-top text-foreground/90">
                    {renderInlineStyles(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const renderHeadingOrRule = (line: string, key: number): React.ReactNode | null => {
    if (line.startsWith('### ')) {
      return (
        <h3 key={key} className="pt-1 text-sm font-bold leading-snug text-foreground sm:text-base">
          {renderInlineStyles(line.slice(4))}
        </h3>
      )
    }
    if (line.startsWith('## ')) {
      return (
        <h2 key={key} className="pt-1.5 text-base font-extrabold leading-snug text-foreground sm:text-lg">
          {renderInlineStyles(line.slice(3))}
        </h2>
      )
    }
    if (line.startsWith('# ')) {
      return (
        <h1 key={key} className="pt-2 text-lg font-extrabold leading-tight text-foreground sm:text-xl">
          {renderInlineStyles(line.slice(2))}
        </h1>
      )
    }
    if (/^(---|[*]{3}|_{3})$/.test(line)) {
      return <hr key={key} className="my-2 border-border" />
    }
    return null
  }

  return (
    <div className={cn('space-y-2.5 text-sm leading-relaxed text-foreground/95 break-words', className)}>
      {rawBlocks.map((block, bIdx) => {
        if (/^(---|[*]{3}|_{3})$/.test(block)) {
          return <hr key={bIdx} className="my-2 border-border" />
        }

        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)

        if (lines.length === 1) {
          const singleHeading = renderHeadingOrRule(lines[0], bIdx)
          if (singleHeading) return singleHeading
        }

        if (lines.length > 0 && lines.every((l) => l.startsWith('|') || l.endsWith('|'))) {
          return renderTableBlock(lines, bIdx)
        }

        if (lines.length > 0 && lines.every((l) => /^\d+\.\s/.test(l))) {
          return (
            <ol key={bIdx} className="list-decimal space-y-1 pl-5">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="leading-relaxed">
                  {renderInlineStyles(line.replace(/^\d+\.\s*/, ''))}
                </li>
              ))}
            </ol>
          )
        }

        if (lines.length > 0 && lines.every((l) => /^[-*]\s/.test(l))) {
          return (
            <ul key={bIdx} className="list-disc space-y-1 pl-5">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="leading-relaxed">
                  {renderInlineStyles(line.replace(/^[-*]\s*/, ''))}
                </li>
              ))}
            </ul>
          )
        }

        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const headingOrRule = renderHeadingOrRule(line, lIdx)
              if (headingOrRule) return headingOrRule
              return (
                <p key={lIdx} className="leading-relaxed">
                  {renderInlineStyles(line)}
                </p>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
