// src/components/layout/AdminPortalLink.tsx
// Renders internal <Link to="/admin"> in unified/admin builds and safe external subdomain link in consumer builds.

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getAdminPortalHref } from '@/utils/appSurface'

interface AdminPortalLinkProps {
  className?: string
  role?: string
  onClick?: () => void
  children: ReactNode
}

export function AdminPortalLink({ className, role, onClick, children }: AdminPortalLinkProps) {
  const { href, isExternal } = getAdminPortalHref()
  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        role={role}
        onClick={onClick}
      >
        {children}
      </a>
    )
  }
  return (
    <Link to={href} className={className} role={role} onClick={onClick}>
      {children}
    </Link>
  )
}
