import { type ReactNode } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type AlertVariant = 'warning' | 'danger' | 'info' | 'success'

export interface AlertProps {
  variant?: AlertVariant
  title?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  onClose?: () => void
  compact?: boolean
  className?: string
  children?: ReactNode
}

const VARIANT_CLASSES: Record<AlertVariant, string> = {
  warning: 'border-gold-line bg-gold-soft text-foreground',
  danger: 'border-destructive/30 bg-danger-soft text-foreground',
  info: 'border-info/25 bg-info-soft text-foreground',
  success: 'border-brand-line bg-brand-soft text-foreground',
}

const ICON_COLOR_CLASSES: Record<AlertVariant, string> = {
  warning: 'text-gold',
  danger: 'text-destructive',
  info: 'text-info',
  success: 'text-brand-foreground',
}

const DEFAULT_ICONS: Record<AlertVariant, ReactNode> = {
  warning: <AlertTriangle className="h-[18px] w-[18px]" aria-hidden="true" />,
  danger: <AlertCircle className="h-[18px] w-[18px]" aria-hidden="true" />,
  info: <Info className="h-[18px] w-[18px]" aria-hidden="true" />,
  success: <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />,
}

export function Alert({
  variant = 'info',
  title,
  icon,
  action,
  onClose,
  compact = false,
  className,
  children,
}: AlertProps) {
  const renderedIcon = icon !== undefined ? icon : DEFAULT_ICONS[variant]

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-start gap-3 rounded-xl border text-sm leading-relaxed sm:flex-nowrap',
        compact ? 'px-3 py-2.5 text-xs' : 'p-4',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {renderedIcon && (
        <div className={cn('mt-0.5 shrink-0', ICON_COLOR_CLASSES[variant])}>{renderedIcon}</div>
      )}

      <div className="min-w-0 flex-1 space-y-1">
        {title && <div className="font-bold leading-snug text-foreground">{title}</div>}
        {children && <div className="text-foreground/85">{children}</div>}
      </div>

      {action && <div className="flex w-full shrink-0 items-center sm:w-auto">{action}</div>}

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
