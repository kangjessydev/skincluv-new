import { type ElementType } from 'react'
import { PackageSearch, ScanFace } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export interface EmptyStateProps {
  icon?: ElementType
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const ICON_SIZE_BY_VARIANT = {
  sm: 32,
  md: 40,
  lg: 48,
} as const

const PAD_BY_VARIANT = {
  sm: 'px-4 py-6',
  md: 'px-6 py-10',
  lg: 'px-6 py-14',
} as const

export function EmptyState({
  icon: Icon = PackageSearch,
  title,
  description,
  action,
  secondaryAction,
  size = 'md',
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 text-center',
        PAD_BY_VARIANT[size],
        className
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon size={ICON_SIZE_BY_VARIANT[size]} strokeWidth={1.5} aria-hidden="true" />
      </div>

      <div className="max-w-sm space-y-1">
        <p className="text-sm font-bold text-foreground sm:text-base">{title}</p>
        {description && (
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{description}</p>
        )}
      </div>

      {(action || secondaryAction) && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action && (
            <Button variant="primary" size="md" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button variant="ghost" size="sm" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export function EmptyFaceScan({ onScan }: { onScan: () => void }) {
  return (
    <EmptyState
      icon={ScanFace}
      title="Belum ada analisis kulit"
      description="Lakukan Analisis Kulit AI pertamamu untuk melihat kondisi kulit secara mendalam."
      action={{ label: 'Mulai Analisis Kulit', onClick: onScan }}
    />
  )
}
