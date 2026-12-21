import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  badge?: ReactNode
  actions?: ReactNode
  backTo?: string
  backLabel?: string
  onBack?: () => void
  hideTitleOnMobile?: boolean
  className?: string
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  backTo,
  backLabel = 'Kembali',
  onBack,
  hideTitleOnMobile = false,
  className = '',
}: PageHeaderProps) {
  const hasSecondary = Boolean(subtitle || actions || backTo || onBack)

  return (
    <header
      className={cn(
        'mb-5 flex flex-col gap-2.5 sm:mb-6',
        hideTitleOnMobile && !hasSecondary && 'hidden lg:flex',
        className
      )}
    >
      {backTo ? (
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      ) : onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <div
            className={cn(
              'flex flex-wrap items-center gap-2.5',
              hideTitleOnMobile && 'hidden lg:flex'
            )}
          >
            {typeof title === 'string' ? (
              <h1 className="font-display text-xl font-extrabold leading-tight tracking-tight text-foreground sm:text-2xl">
                {title}
              </h1>
            ) : (
              title
            )}
            {badge}
          </div>
          {subtitle && (
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  )
}
