import { cn } from '@/lib/utils'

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

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; value: string; max: string }> = {
  sm: { box: 'h-14 w-14', value: 'text-base', max: 'text-[9px]' },
  md: { box: 'h-20 w-20', value: 'text-2xl', max: 'text-[10px]' },
  lg: { box: 'h-28 w-28', value: 'text-3xl', max: 'text-xs' },
}

const STROKE_CLASSES: Record<ScoreRingVariant, string> = {
  optimal: 'stroke-primary',
  good: 'stroke-success',
  attention: 'stroke-warning',
  alert: 'stroke-destructive',
  neutral: 'stroke-muted-foreground/40',
}

export function ScoreRing({
  score,
  variant = 'neutral',
  size = 'md',
  strokeWidth,
  maxLabel = '/100',
  className,
}: ScoreRingProps) {
  const hasNumericScore = typeof score === 'number' && Number.isFinite(score)
  const clamped = hasNumericScore ? Math.min(100, Math.max(0, score)) : 0
  const dashOffset = CIRCUMFERENCE - (CIRCUMFERENCE * clamped) / 100
  const effectiveStrokeWidth = strokeWidth ?? (size === 'sm' ? 7 : 6)
  const sizeCfg = SIZE_CLASSES[size]

  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center', sizeCfg.box, className)}
      role="img"
      aria-label={hasNumericScore ? `Skor ${Math.round(clamped)} dari 100` : 'Belum ada skor'}
    >
      <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
        <circle
          className="fill-none stroke-muted"
          cx="40"
          cy="40"
          r="34"
          strokeWidth={effectiveStrokeWidth}
        />
        <circle
          className={cn(
            'fill-none transition-[stroke-dashoffset] duration-500 ease-out',
            STROKE_CLASSES[variant]
          )}
          cx="40"
          cy="40"
          r="34"
          strokeWidth={effectiveStrokeWidth}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={cn('font-extrabold tracking-tight text-foreground tabular-nums', sizeCfg.value)}>
          {hasNumericScore ? Math.round(clamped) : '-'}
        </span>
        {maxLabel && (
          <span className={cn('mt-0.5 font-semibold text-muted-foreground tabular-nums', sizeCfg.max)}>
            {maxLabel}
          </span>
        )}
      </div>
    </div>
  )
}
