import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Menu, ShieldCheck, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { getMainAppDashboardHref } from '@/utils/appSurface'
import { Badge } from '@/components/ui'
import {
  CORE_ADMIN_NAV_ITEMS,
  filterAdminNavByPermissions,
} from './adminNavConfig'
import './admin-responsive.css'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  )
  const location = useLocation()
  const { userRoles, isAdmin } = useAuthStore()

  const drawerRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const prevOpenRef = useRef(false)

  const closeDrawer = useCallback(() => {
    setIsMobileOpen(false)
  }, [])

  useOverlayBackClose(isMobileOpen, closeDrawer)

  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const coreItems = useMemo(
    () => filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, permissions),
    [permissions]
  )
  const mainAppLink = useMemo(() => getMainAppDashboardHref(), [])

  useEffect(() => {
    setIsMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const syncViewport = () => {
      setIsMobileViewport(mq.matches)
      if (!mq.matches) {
        setIsMobileOpen(false)
      }
    }
    syncViewport()
    mq.addEventListener('change', syncViewport)
    return () => mq.removeEventListener('change', syncViewport)
  }, [])

  useEffect(() => {
    if (isMobileOpen && isMobileViewport) {
      closeBtnRef.current?.focus()
    } else if (prevOpenRef.current && !isMobileOpen) {
      triggerRef.current?.focus()
    }
    prevOpenRef.current = isMobileOpen
  }, [isMobileOpen, isMobileViewport])

  useEffect(() => {
    if (!isMobileOpen || !isMobileViewport) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setIsMobileOpen(false)
        return
      }
      if (e.key !== 'Tab' || !drawerRef.current) return
      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null)
      if (focusables.length === 0) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement as HTMLElement | null

      if (e.shiftKey && (!active || active === first || !drawerRef.current.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen, isMobileViewport])

  const backButtonContent = (
    <>
      <ArrowLeft size={14} aria-hidden="true" />
      <span>Ke App</span>
    </>
  )

  const isDrawerDialog = isMobileViewport && isMobileOpen
  const isDrawerInert = isMobileViewport && !isMobileOpen

  return (
    <div className="admin-layout-root cluv-surface-admin">
      <header className="admin-top-bar">
        <div className="admin-top-bar-left">
          <button
            ref={triggerRef}
            type="button"
            className="admin-hamburger-btn"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-expanded={isMobileOpen}
            aria-controls="admin-sidebar-drawer"
            aria-label={isMobileOpen ? 'Tutup navigasi' : 'Buka navigasi'}
          >
            {isMobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <div className="admin-top-bar-brand">
            <span className="admin-top-bar-sub">skincluv.</span>
            <div className="admin-top-bar-title-wrap">
              <span className="admin-top-bar-title">Admin</span>
              <Badge className={`is-sm ${permissions.roleBadgeInfo.className}`}>
                {permissions.roleBadgeInfo.label}
              </Badge>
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

      {isDrawerDialog && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Tutup navigasi"
          className="admin-sidebar-backdrop open"
          onClick={closeDrawer}
        />
      )}

      <aside
        ref={drawerRef}
        id="admin-sidebar-drawer"
        className={`admin-sidebar ${isMobileOpen ? 'open' : ''}`}
        role={isDrawerDialog ? 'dialog' : undefined}
        aria-modal={isDrawerDialog ? true : undefined}
        aria-label={isDrawerDialog ? 'Menu navigasi admin' : undefined}
        inert={isDrawerInert}
      >
        <div className="admin-sidebar-header">
          <div>
            <div className="admin-sidebar-brand-eyebrow">
              <ShieldCheck size={13} aria-hidden="true" />
              Skincluv Admin
            </div>
            <div className="admin-sidebar-brand-title">
              <span>Konsol Pengelola</span>
              <Badge className={`is-sm ${permissions.roleBadgeInfo.className}`}>
                {permissions.roleBadgeInfo.label}
              </Badge>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="admin-sidebar-close-btn"
            onClick={closeDrawer}
            aria-label="Tutup menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {mainAppLink.isExternal ? (
          <a
            href={mainAppLink.href}
            rel="noopener noreferrer"
            onClick={closeDrawer}
            className="admin-back-app-pill admin-sidebar-back-pill"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke App</span>
          </a>
        ) : (
          <Link
            to={mainAppLink.href}
            onClick={closeDrawer}
            className="admin-back-app-pill admin-sidebar-back-pill"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke App</span>
          </Link>
        )}

        <nav className="admin-sidebar-nav" aria-label="Navigasi Admin">
          <div className="admin-nav-section-title">Menu Utama</div>
          {coreItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeDrawer}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'is-active' : ''}`}
            >
              <item.icon size={16} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  )
}
