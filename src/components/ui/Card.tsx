// src/components/ui/Card.tsx
// Canonical Cluv Card Atom (migrated from legacy .skincluv-card)

import { type ReactNode, type HTMLAttributes } from 'react'

export type CardVariant = 'default' | 'tinted' | 'flat'
export type CardSize = 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual variant */
  variant?: CardVariant
  /** Padding size */
  size?: CardSize
  /** Whether card lifts on hover */
  hoverable?: boolean
  children: ReactNode
}

export function Card({
  variant = 'default',
  size = 'md',
  hoverable = false,
  children,
  className = '',
  ...rest
}: CardProps) {
  const variantClass = variant === 'tinted' ? 'is-tinted' : variant === 'flat' ? 'is-flat' : ''
  const classes = [
    'cluv-card',
    `is-${size}`,
    variantClass,
    hoverable ? 'is-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} data-variant={variant} {...rest}>
      {children}
    </div>
  )
}
