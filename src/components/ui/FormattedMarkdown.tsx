// src/components/ui/FormattedMarkdown.tsx
// Comprehensive Rich Text & Markdown Engine for AI Chatbot Responses

import React from 'react'
import { Link } from 'react-router-dom'
import '@/styles/ui-components.css'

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

  // 1. Sanitize & Replace template placeholders
  let rawText = content
    .replace(/\{\{\s*user_name\s*\}\}/gi, userName)
    .replace(/\{\{\s*name\s*\}\}/gi, userName)
    .replace(/\{\{\s*user\s*\}\}/gi, userName)

  // 2. Normalize bunched numbered headings or items (e.g., "1. **Item** 2. **Item**")
  rawText = rawText.replace(/(\S)\s+(\d+\.\s+\*\*)/g, '$1\n\n$2')

  // 3. Split by double line breaks or major block delimiters
  const rawBlocks = rawText
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)

  const renderInlineStyles = (text: string, insideLink = false): React.ReactNode[] => {
    if (!text) return []

    // Helper regex for tokenizing markdown links, bold, inline code, and precise italic
    const tokenRegex = /(\[[^\]\n]+\]\([^\s)\n]+\)|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\b\*[^\s*][^*]*\*\b|(?<=\s|^|\()\*[^\s*][^*]*\*(?=\s|$|\.|,|>|!|\?|\)))/g

    const parts = text.split(tokenRegex)

    return parts.map((part, idx) => {
      if (!part) return null

      // Markdown link [label](url) dengan allowlist protokol ketat
      if (!insideLink && part.startsWith('[') && part.endsWith(')')) {
        const linkMatch = /^\[([^\]\n]+)\]\(([^\s)\n]+)\)$/.exec(part)
        if (linkMatch) {
          const [, label, rawUrl] = linkMatch
          const safeHref = classifySafeMarkdownHref(rawUrl)
          if (safeHref?.kind === 'internal') {
            return (
              <Link key={idx} to={safeHref.href} className="cluv-link is-underline">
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
                className="cluv-link is-underline"
              >
                {renderInlineStyles(label, true)}
              </a>
            )
          }
          return <React.Fragment key={idx}>{renderInlineStyles(label, true)}</React.Fragment>
        }
      }

      // Bold **text** or __text__
      if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
        const inner = part.slice(2, -2)
        return (
          <strong key={idx} className="fmt-bold">
            {renderInlineStyles(inner, insideLink)}
          </strong>
        )
      }

      // Inline code `code`
      if (part.startsWith('`') && part.endsWith('`')) {
        const inner = part.slice(1, -1)
        return (
          <code key={idx} className="fmt-code">
            {inner}
          </code>
        )
      }

      // Precise Italic *text*
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        const inner = part.slice(1, -1)
        return (
          <em key={idx} className="fmt-italic">
            {inner}
          </em>
        )
      }

      return part
    })
  }

  const renderTableBlock = (lines: string[], key: number) => {
    // Separate header, separator, and data rows
    const dataLines = lines.filter((l) => !/^\|?\s*[-:]+[-|\s:]*$/.test(l))
    if (dataLines.length === 0) return null

    const parseRow = (rowStr: string) =>
      rowStr
        .split('|')
        .map((cell) => cell.trim())
        .filter((cell, idx, arr) => {
          // Ignore leading/trailing empty cells from "| col1 | col2 |"
          if ((idx === 0 || idx === arr.length - 1) && cell === '') return false
          return true
        })

    const headerCells = parseRow(dataLines[0])
    const bodyRows = dataLines.slice(1).map(parseRow)

    return (
      <div key={key} className="fmt-table-wrapper">
        <table className="fmt-table">
          {headerCells.length > 0 && (
            <thead>
              <tr>
                {headerCells.map((cell, cIdx) => (
                  <th key={cIdx}>{renderInlineStyles(cell)}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {bodyRows.map((rCells, rIdx) => (
              <tr key={rIdx}>
                {rCells.map((cell, cIdx) => (
                  <td key={cIdx}>{renderInlineStyles(cell)}</td>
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
      return <h3 key={key} className="fmt-h3">{renderInlineStyles(line.slice(4))}</h3>
    }
    if (line.startsWith('## ')) {
      return <h2 key={key} className="fmt-h2">{renderInlineStyles(line.slice(3))}</h2>
    }
    if (line.startsWith('# ')) {
      return <h1 key={key} className="fmt-h1">{renderInlineStyles(line.slice(2))}</h1>
    }
    if (/^(---|[*]{3}|_{3})$/.test(line)) {
      return <hr key={key} className="fmt-hr" />
    }
    return null
  }

  return (
    <div className={`formatted-markdown-root ${className}`}>
      {rawBlocks.map((block, bIdx) => {
        if (/^(---|[*]{3}|_{3})$/.test(block)) {
          return <hr key={bIdx} className="fmt-hr" />
        }

        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)

        if (lines.length === 1) {
          const singleHeading = renderHeadingOrRule(lines[0], bIdx)
          if (singleHeading) return singleHeading
        }

        // Table detection (lines starting with |)
        if (lines.length > 0 && lines.every((l) => l.startsWith('|') || l.endsWith('|'))) {
          return renderTableBlock(lines, bIdx)
        }

        // Numbered list detection
        const isNumberedBlock = lines.length > 0 && lines.every((l) => /^\d+\.\s/.test(l))
        if (isNumberedBlock) {
          return (
            <ol key={bIdx} className="fmt-ol">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="fmt-li">
                  {renderInlineStyles(line.replace(/^\d+\.\s*/, ''))}
                </li>
              ))}
            </ol>
          )
        }

        // Bullet list detection
        const isBulletBlock = lines.length > 0 && lines.every((l) => /^[-*]\s/.test(l))
        if (isBulletBlock) {
          return (
            <ul key={bIdx} className="fmt-ul">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="fmt-li">
                  {renderInlineStyles(line.replace(/^[-*]\s*/, ''))}
                </li>
              ))}
            </ul>
          )
        }

        // Mixed headings inside multi-line blocks
        return (
          <div key={bIdx} className="fmt-block-group">
            {lines.map((line, lIdx) => {
              const headingOrRule = renderHeadingOrRule(line, lIdx)
              if (headingOrRule) return headingOrRule
              return (
                <p key={lIdx} className="fmt-paragraph">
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
