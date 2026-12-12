// src/components/ui/ScoreRing.tsx
// Reusable Cluv SVG Biometric Score Ring (RFC 012/017/019)

export type ScoreRingVariant = 'optimal' | 'good' | 'attention' | 'alert' | 'neutral'

export interface ScoreRingProps {
  score: number | null | undefined
  variant?: ScoreRingVariant
  size?: 'sm' | 'md' | 'lg'
  strokeWidth?: number
  maxLabel?: string
  className?: string
}

const CIRCUMFERENCE = 213.6

export function ScoreRing({
  score,
  variant = 'neutral',
  size = 'md',
  strokeWidth,
  maxLabel = '/100',
  className = '',
}: ScoreRingProps) {
  const hasNumericScore = typeof score === 'number' && Number.isFinite(score)
  const clamped = hasNumericScore ? Math.min(100, Math.max(0, score)) : 0
  const dashOffset = CIRCUMFERENCE - (CIRCUMFERENCE * clamped) / 100
  const effectiveStrokeWidth = strokeWidth ?? (size === 'sm' ? 7 : 6)
  const sizeClass = size === 'sm' ? 'is-sm' : size === 'lg' ? 'is-lg' : ''

  return (
    <div
      className={`cluv-score-ring ${sizeClass} ${className}`.trim()}
      role="img"
      aria-label={hasNumericScore ? `Skor ${Math.round(clamped)} dari 100` : 'Belum ada skor'}
    >
      <svg className="cluv-score-svg" viewBox="0 0 80 80" aria-hidden="true">
        <circle
          className="cluv-score-bg-circle"
          cx="40"
          cy="40"
          r="34"
          strokeWidth={effectiveStrokeWidth}
        />
        <circle
          className={`cluv-score-fg-circle is-${variant}`}
          cx="40"
          cy="40"
          r="34"
          strokeWidth={effectiveStrokeWidth}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="cluv-score-center">
        <span className="cluv-score-val cluv-tabular-nums">
          {hasNumericScore ? Math.round(clamped) : '-'}
        </span>
        {maxLabel && <span className="cluv-score-max">{maxLabel}</span>}
      </div>
    </div>
  )
}
