// src/components/ui/PageHeader.tsx
// Canonical Page Header Primitive (Title, Subtitle, Optional Back Control & Right Action Slot)

import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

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
  const hideClass = hideTitleOnMobile
    ? hasSecondary
      ? 'is-hide-title-mobile'
      : 'is-hide-title-mobile is-title-only'
    : ''

  return (
    <header className={`cluv-page-header ${hideClass} ${className}`.trim()}>
      {backTo ? (
        <Link to={backTo} className="cluv-page-header-back">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      ) : onBack ? (
        <button type="button" onClick={onBack} className="cluv-page-header-back">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      ) : null}

      <div className="cluv-page-header-row">
        <div className="cluv-page-header-text">
          <div className="cluv-page-header-title-row">
            {typeof title === 'string' ? (
              <h1 className="cluv-page-header-title">{title}</h1>
            ) : (
              title
            )}
            {badge}
          </div>
          {subtitle && <p className="cluv-page-header-subtitle">{subtitle}</p>}
        </div>

        {actions && <div className="cluv-page-header-actions">{actions}</div>}
      </div>
    </header>
  )
}
