import { useState, useEffect, useMemo } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ChevronDown, Menu, ShieldCheck, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { getMainAppDashboardHref } from '@/utils/appSurface'
import {
  ADVANCED_ADMIN_NAV_ITEMS,
  CORE_ADMIN_NAV_ITEMS,
  filterAdminNavByPermissions,
  isAdvancedAdminRoute,
  type AdminNavItem,
} from './adminNavConfig'
import './admin-responsive.css'

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const location = useLocation()
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(() =>
    isAdvancedAdminRoute(location.pathname)
  )
  const { userRoles, isAdmin } = useAuthStore()

  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const coreItems = useMemo(
    () => filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, permissions),
    [permissions]
  )
  const advancedItems = useMemo(
    () => filterAdminNavByPermissions(ADVANCED_ADMIN_NAV_ITEMS, permissions),
    [permissions]
  )
  const mainAppLink = useMemo(() => getMainAppDashboardHref(), [])

  useEffect(() => {
    setIsMobileOpen(false)
    if (isAdvancedAdminRoute(location.pathname)) {
      setIsAdvancedOpen(true)
    }
  }, [location.pathname])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (!isMobileOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen])

  const renderNavItems = (items: readonly AdminNavItem[]) =>
    items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setIsMobileOpen(false)}
        className={({ isActive }) => `admin-nav-item ${isActive ? 'is-active' : ''}`}
      >
        <item.icon size={16} strokeWidth={2} />
        <span>{item.label}</span>
      </NavLink>
    ))

  const backButtonContent = (
    <>
      <ArrowLeft size={14} />
      <span>Ke App</span>
    </>
  )

  return (
    <div className="admin-layout-root cluv-surface-admin">
      <header className="admin-top-bar">
        <div className="admin-top-bar-left">
          <button
            type="button"
            className="admin-hamburger-btn"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-expanded={isMobileOpen}
            aria-controls="admin-sidebar-drawer"
            aria-label={isMobileOpen ? 'Tutup navigasi' : 'Buka navigasi'}
          >
            {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="admin-top-bar-brand">
            <span className="admin-top-bar-sub">skincluv.</span>
            <div className="admin-top-bar-title-wrap">
              <span className="admin-top-bar-title">Control Center</span>
              <span className={`cluv-badge is-sm ${permissions.roleBadgeInfo.className}`}>
                {permissions.roleBadgeInfo.label}
              </span>
            </div>
          </div>
        </div>

        <div className="admin-top-bar-right">
          {mainAppLink.isExternal ? (
            <a
              href={mainAppLink.href}
              rel="noopener noreferrer"
              className="admin-back-app-pill"
              title="Buka App Pengguna"
            >
              {backButtonContent}
            </a>
          ) : (
            <Link
              to={mainAppLink.href}
              className="admin-back-app-pill"
              title="Kembali ke App Pengguna"
            >
              {backButtonContent}
            </Link>
          )}
        </div>
      </header>

      <div
        className={`admin-sidebar-backdrop ${isMobileOpen ? 'open' : ''}`}
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
      />

      <aside id="admin-sidebar-drawer" className={`admin-sidebar ${isMobileOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <div>
            <div className="admin-sidebar-brand-eyebrow">
              <ShieldCheck size={13} />
              Skincluv Admin
            </div>
            <div className="admin-sidebar-brand-title">
              Control Center
              <span className={`cluv-badge is-sm ${permissions.roleBadgeInfo.className}`}>
                {permissions.roleBadgeInfo.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="admin-sidebar-close-btn"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        {mainAppLink.isExternal ? (
          <a
            href={mainAppLink.href}
            rel="noopener noreferrer"
            onClick={() => setIsMobileOpen(false)}
            className="admin-back-app-pill admin-sidebar-back-pill"
          >
            <ArrowLeft size={14} />
            <span>Kembali ke App</span>
          </a>
        ) : (
          <Link
            to={mainAppLink.href}
            onClick={() => setIsMobileOpen(false)}
            className="admin-back-app-pill admin-sidebar-back-pill"
          >
            <ArrowLeft size={14} />
            <span>Kembali ke App</span>
          </Link>
        )}

        <nav className="admin-sidebar-nav" aria-label="Navigasi Admin">
          <div className="admin-nav-section-title">Menu Utama</div>
          {renderNavItems(coreItems)}

          {advancedItems.length > 0 && (
            <>
              <button
                type="button"
                className="admin-nav-collapse-btn"
                aria-expanded={isAdvancedOpen}
                aria-controls="admin-advanced-nav"
                onClick={() => setIsAdvancedOpen((prev) => !prev)}
              >
                <span className="cluv-flex cluv-items-center cluv-gap-2">
                  <span>Pengaturan Lanjutan</span>
                  <span className="cluv-badge is-sm is-slate cluv-tabular-nums">
                    {advancedItems.length}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={`admin-nav-collapse-chevron ${isAdvancedOpen ? 'is-open' : ''}`}
                />
              </button>

              {isAdvancedOpen && (
                <div id="admin-advanced-nav" className="admin-nav-advanced-group">
                  {renderNavItems(advancedItems)}
                </div>
              )}
            </>
          )}
        </nav>
      </aside>

      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  )
}
