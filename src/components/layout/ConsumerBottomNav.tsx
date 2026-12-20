// src/components/layout/ConsumerBottomNav.tsx
// Navigasi bawah 5-tab ramah jempol (ADR 003 Mobile-First).
// Disembunyikan otomatis hanya di /chatbot, subpages, dan mode imersif (scanning HUD).

import { NavLink } from 'react-router-dom'
import { mobileBottomNavItems, shouldShowMobileBottomNav } from './appLayoutNav'

interface ConsumerBottomNavProps {
  pathname: string
  isImmersive?: boolean
}

export default function ConsumerBottomNav({
  pathname,
  isImmersive = false,
}: ConsumerBottomNavProps) {
  if (!shouldShowMobileBottomNav(pathname, isImmersive)) {
    return null
  }

  return (
    <nav className="cluv-mobile-bottom-bar" aria-label="Navigasi Bawah">
      {mobileBottomNavItems.map(({ to, icon: Icon, label, isCenterFab }) => {
        const isActive =
          to === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(to)

        if (isCenterFab) {
          return (
            <NavLink
              key={to}
              to={to}
              className={`cluv-bottom-nav-item is-center-fab ${isActive ? 'is-active' : ''}`}
            >
              <div className="cluv-bottom-nav-fab-icon">
                <Icon size={22} strokeWidth={2.4} aria-hidden="true" />
              </div>
              <span>{label}</span>
            </NavLink>
          )
        }

        return (
          <NavLink
            key={to}
            to={to}
            className={`cluv-bottom-nav-item ${isActive ? 'is-active' : ''}`}
            end={to === '/dashboard'}
          >
            <Icon
              size={20}
              className="cluv-bottom-nav-icon"
              strokeWidth={isActive ? 2.5 : 2}
              aria-hidden="true"
            />
            <span>{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
