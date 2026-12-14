import { useState, useEffect, useMemo } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import {
  FileText,
  Cpu,
  LayoutDashboard,
  ArrowLeft,
  Target,
  CreditCard,
  Package,
  BookOpen,
  Activity,
  TrendingUp,
  Users,
  Layers,
  Sparkles,
  BarChart3,
  Menu,
  X,
  ShieldCheck,
  BookMarked,
  Server,
  type LucideIcon,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import './admin-responsive.css'

const businessNavItems = [
  { to: '/admin/market-intelligence', icon: BarChart3, label: 'Tren & Riset Pasar' },
  { to: '/admin/transactions', icon: CreditCard, label: 'Riwayat Tagihan' },
  { to: '/admin/financials', icon: TrendingUp, label: 'Unit Economics AI' },
  { to: '/admin/pricing', icon: Layers, label: 'Paket Akses & AI Credits' },
]

const userNavItems = [
  { to: '/admin/users', icon: Users, label: 'Manajemen Pengguna' },
]

const configNavItems = [
  { to: '/admin/missions', icon: Target, label: 'Misi Glow' },
  { to: '/admin/products', icon: Package, label: 'Produk Rekomendasi' },
  { to: '/admin/prompts', icon: FileText, label: 'Prompt & Fitur AI' },
  { to: '/admin/models', icon: Cpu, label: 'Model & API Key' },
]

const aiHubNavItems = [
  { to: '/admin/knowledge/handbook', icon: BookMarked, label: 'Buku Panduan Fitur' },
  { to: '/admin/knowledge/ingredients', icon: BookOpen, label: 'Kamus Bahan AI' },
  { to: '/admin/knowledge/formulas', icon: Sparkles, label: 'Formula & Cache' },
  // Training datasets UI stays hidden from sidebar until de-identification pipeline is approved
  { to: '/admin/logs', icon: Activity, label: 'Log & Metrik AI' },
]

const governanceNavItems = [
  { to: '/admin/audit-logs', icon: ShieldCheck, label: 'Audit Log Tata Kelola' },
  { to: '/admin/system-health', icon: Server, label: 'Status & Kesehatan Sistem' },
]

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const location = useLocation()
  const { userRoles, isAdmin } = useAuthStore()

  const {
    isSuper,
    canSeeBusiness,
    canSeeUsers,
    canSeeConfig,
    canSeeAiBrain,
    roleBadgeInfo,
  } = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  useEffect(() => {
    setIsMobileOpen(false)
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

  const renderNavGroup = (items: { to: string; icon: LucideIcon; label: string }[]) =>
    items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setIsMobileOpen(false)}
        className={({ isActive }) => `admin-nav-item ${isActive ? 'is-active' : ''}`}
      >
        <item.icon size={16} strokeWidth={2} />
        <span>{item.label}</span>
      </NavLink>
    ))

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
              <span className={`cluv-badge is-sm ${roleBadgeInfo.className}`}>
                {roleBadgeInfo.label}
              </span>
            </div>
          </div>
        </div>

        <div className="admin-top-bar-right">
          <Link to="/dashboard" className="admin-back-app-pill" title="Kembali ke App Pengguna">
            <ArrowLeft size={14} />
            <span>Ke App</span>
          </Link>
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
              <span className={`cluv-badge is-sm ${roleBadgeInfo.className}`}>
                {roleBadgeInfo.label}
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

        <Link
          to="/dashboard"
          onClick={() => setIsMobileOpen(false)}
          className="admin-back-app-pill admin-sidebar-back-pill"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke App</span>
        </Link>

        <nav className="admin-sidebar-nav" aria-label="Navigasi Admin">
          <NavLink
            to="/admin"
            end
            onClick={() => setIsMobileOpen(false)}
            className={({ isActive }) => `admin-nav-item admin-nav-overview-item ${isActive ? 'is-active' : ''}`}
          >
            <LayoutDashboard size={17} strokeWidth={2} />
            <span>Overview</span>
          </NavLink>

          {canSeeBusiness && (
            <>
              <div className="admin-nav-section-title">Bisnis &amp; Keuangan</div>
              {renderNavGroup(businessNavItems)}
            </>
          )}

          {canSeeUsers && (
            <>
              <div className="admin-nav-section-title">Pengguna &amp; CRM</div>
              {renderNavGroup(userNavItems)}
            </>
          )}

          {canSeeConfig && (
            <>
              <div className="admin-nav-section-title">Konfigurasi Sistem</div>
              {renderNavGroup(configNavItems)}
            </>
          )}

          {canSeeAiBrain && (
            <>
              <div className="admin-nav-section-title">AI Brain &amp; Knowledge Hub</div>
              {renderNavGroup(aiHubNavItems)}
            </>
          )}

          {isSuper && (
            <>
              <div className="admin-nav-section-title">Tata Kelola &amp; Audit</div>
              {renderNavGroup(governanceNavItems)}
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
