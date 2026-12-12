// src/components/ui/Card.tsx
// Reusable Card atom — RFC 019 T4
// Uses global CSS tokens from index.css & ui-components.css

import { type ReactNode, type HTMLAttributes } from 'react'
import '@/styles/ui-components.css'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual variant */
  variant?: 'default' | 'tinted' | 'flat'
  /** Padding size */
  size?: 'sm' | 'md' | 'lg'
  /** Whether card lifts on hover */
  hoverable?: boolean
  children: ReactNode
}

export function Card({
  variant = 'default',
  size = 'md',
  hoverable = false,
  children,
  style,
  className = '',
  ...rest
}: CardProps) {
  return (
    <div
      className={`skincluv-card is-${size} ${hoverable ? 'skincluv-card--hoverable' : ''} ${className}`.trim()}
      style={style}
      data-variant={variant}
      {...rest}
    >
      {children}
    </div>
  )
}
