// src/components/layout/AppLayout.tsx
// Skincluv Universal App Shell (100% Cluv Micro-Framework)
// Desktop Permanent Sidebar + Sticky AppTopbar + Thumb-Friendly Mobile Bottom Bar

import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, ShieldCheck } from 'lucide-react'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import { useNotifications } from '@/hooks/useNotifications'
import AppTopbar from './AppTopbar'
import {
  isSubpagePath,
  mobileBottomNavItems,
  navMainItems,
  navOtherItems,
} from './appLayoutNav'

const STAFF_ROLES = [
  'super_admin',
  'tech_lead',
  'business_lead',
  'support_agent',
  'clinical_reviewer',
  'admin',
]

export default function AppLayout() {
  const { coinBalance, profile, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const { notifications, readIds, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const location = useLocation()
  const navigate = useNavigate()

  const canAccessAdmin = isAdmin || userRoles.some((r) => STAFF_ROLES.includes(r))
  const isPro = isActivePremium(subscription)
  const fullUserName = profile?.full_name || 'Pengguna Skincluv'
  const userInitials = profile?.full_name
    ? profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'SC'

  const isSubpage = isSubpagePath(location.pathname)

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Signout error:', err)
    } finally {
      reset()
      await clearClientSessionArtifacts()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="cluv-app-shell cluv-surface-app">
      <div className="cluv-shell-grid">
        <aside className="cluv-sidebar">
          <div className="cluv-sidebar-brand-row">
            <Link to="/chatbot" className="cluv-sidebar-brand-link">
              <span className="cluv-sidebar-brand-icon">
                <Sparkles size={20} strokeWidth={2.5} />
              </span>
              <span className="cluv-sidebar-brand-text">
                skincluv<span>.</span>
              </span>
            </Link>
          </div>

          <div className="cluv-sidebar-nav-scroll">
            <p className="cluv-sidebar-section-title">Menu Utama</p>
            {navMainItems.map(({ to, icon: Icon, label, badge }) => {
              const isActive =
                to === '/dashboard'
                  ? location.pathname === '/dashboard'
                  : location.pathname.startsWith(to)
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`cluv-sidebar-item ${isActive ? 'is-active' : ''}`}
                  end={to === '/dashboard'}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
                  <span>{label}</span>
                  {badge && <span className="cluv-sidebar-badge">{badge}</span>}
                </NavLink>
              )
            })}

            <p className="cluv-sidebar-section-title">Eksplorasi Lainnya</p>
            {navOtherItems.map(({ to, icon: Icon, label, badge }) => {
              const isActive = location.pathname.startsWith(to)
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`cluv-sidebar-item ${isActive ? 'is-active' : ''}`}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
                  <span>{label}</span>
                  {badge && <span className="cluv-sidebar-badge">{badge}</span>}
                </NavLink>
              )
            })}
          </div>

          <div className="cluv-sidebar-pinned">
            <div
              className="cluv-sidebar-trust"
              title="Privasi biometrik & data kulit terlindungi sesuai UU PDP No. 27/2022"
            >
              <ShieldCheck size={16} strokeWidth={2.2} className="cluv-sidebar-trust-icon" />
              <span>Privasi terlindungi · UU PDP</span>
            </div>
          </div>
        </aside>

        <section className="cluv-shell-main">
          <AppTopbar
            pathname={location.pathname}
            coinBalance={coinBalance?.balance ?? 0}
            fullUserName={fullUserName}
            userInitials={userInitials}
            isPro={isPro}
            canAccessAdmin={canAccessAdmin}
            notifications={notifications}
            readIds={readIds}
            unreadCount={unreadCount}
            markAsRead={markAsRead}
            markAllAsRead={markAllAsRead}
            onSignOut={() => void handleSignOut()}
          />

          <main className="cluv-shell-page-content">
            <Outlet />
          </main>
        </section>
      </div>

      {!location.pathname.startsWith('/chatbot') && !isSubpage && (
        <nav className="cluv-mobile-bottom-bar" aria-label="Navigasi Bawah">
          {mobileBottomNavItems.map(({ to, icon: Icon, label, isCenterFab }) => {
            const isActive =
              to === '/dashboard'
                ? location.pathname === '/dashboard'
                : location.pathname.startsWith(to)

            if (isCenterFab) {
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`cluv-bottom-nav-item is-center-fab ${isActive ? 'is-active' : ''}`}
                >
                  <div className="cluv-bottom-nav-fab-icon">
                    <Icon size={22} strokeWidth={2.4} />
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
                <Icon size={20} className="cluv-bottom-nav-icon" strokeWidth={isActive ? 2.5 : 2} />
                <span>{label}</span>
              </NavLink>
            )
          })}
        </nav>
      )}
    </div>
  )
}
