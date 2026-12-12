// src/components/layout/AppLayout.tsx
// Skincluv Universal App Shell (100% Cluv Micro-Framework)
// Desktop Responsive Sidebar (260px / 72px) + Sticky Topbar (64px) + Mobile Drawer Backdrop + Thumb-Friendly Mobile Bottom Bar

import { useState, useEffect, useRef } from 'react'
import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  FlaskConical,
  MessageCircle,
  ShieldCheck,
  Bell,
  Zap,
  HeartPulse,
  CircleHelp,
  Home,
  ScanFace,
  CalendarDays,
  Receipt,
  LogOut,
  User,
  ArrowLeft,
  History,
  Brain,
  Plus,
  MoreVertical,
  CheckCheck,
} from 'lucide-react'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import { useNotifications } from '@/hooks/useNotifications'

const navMainItems = [
  { to: '/dashboard', icon: Home, label: 'Beranda' },
  { to: '/face-scan', icon: ScanFace, label: 'Scan Wajah' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Scan Komposisi' },
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
]

const navOtherItems = [
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant AI', badge: 'AI' },
  { to: '/missions', icon: HeartPulse, label: 'Misi Glow' },
  { to: '/paket', icon: ShieldCheck, label: 'Paket Akses' },
  { to: '/faq', icon: CircleHelp, label: 'Bantuan & FAQ' },
]

const mobileBottomNavItems = [
  { to: '/dashboard', icon: Home, label: 'Beranda' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Komposisi' },
  { to: '/face-scan', icon: ScanFace, label: 'Scan Wajah', isCenterFab: true },
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant' },
  { to: '/profile', icon: User, label: 'Profil' },
]

function getPageContextTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Beranda'
  if (pathname.startsWith('/face-scan')) return 'Face Scanner'
  if (pathname.startsWith('/ingredient-scan')) return 'Ingredient Scanner'
  if (pathname.startsWith('/scan-history')) return 'Riwayat Scan'
  if (pathname.startsWith('/chatbot')) return 'Skinsistant AI'
  if (pathname.startsWith('/missions')) return 'Misi Glow'
  if (pathname.startsWith('/paket') || pathname.startsWith('/pricing')) return 'Paket Akses'
  if (pathname.startsWith('/transactions')) return 'Riwayat Tagihan'
  if (pathname.startsWith('/coin-history')) return 'Riwayat AI Credits'
  if (pathname.startsWith('/profile/skin')) return 'Profil Kondisi Kulit'
  if (pathname.startsWith('/profile/billing')) return 'Paket & Langganan'
  if (pathname.startsWith('/profile')) return 'Profil Saya'
  if (pathname.startsWith('/privacy-center')) return 'Pusat Privasi & Data'
  if (pathname.startsWith('/notifications')) return 'Notifikasi'
  if (pathname.startsWith('/faq')) return 'Pusat Bantuan'
  return 'Beranda'
}

export default function AppLayout() {
  const { coinBalance, profile, subscription, isAdmin, userRoles, reset } = useAuthStore()
  const { notifications, readIds, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const location = useLocation()
  const navigate = useNavigate()
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false)
  const userDropdownRef = useRef<HTMLDivElement>(null)
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false)
  const notifDropdownRef = useRef<HTMLDivElement>(null)
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false)
  const mobileMoreRef = useRef<HTMLDivElement>(null)

  const canAccessAdmin =
    isAdmin ||
    userRoles.some((r) =>
      ['super_admin', 'tech_lead', 'business_lead', 'support_agent', 'clinical_reviewer', 'admin'].includes(r)
    )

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

  // Standard Native App Navigation: Sub-pages hide the bottom navigation bar to maximize content room (hidesBottomBarWhenPushed)
  const isSubpage =
    location.pathname.startsWith('/profile/skin') ||
    location.pathname.startsWith('/profile/billing') ||
    location.pathname.startsWith('/privacy-center') ||
    location.pathname.startsWith('/notifications') ||
    location.pathname.startsWith('/transactions') ||
    location.pathname.startsWith('/coin-history') ||
    location.pathname.startsWith('/checkout')

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false)
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setIsNotifDropdownOpen(false)
      }
      if (mobileMoreRef.current && !mobileMoreRef.current.contains(event.target as Node)) {
        setIsMobileMoreOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // Close dropdowns on route change
  useEffect(() => {
    setIsUserDropdownOpen(false)
    setIsNotifDropdownOpen(false)
    setIsMobileMoreOpen(false)
  }, [location.pathname])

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
        {/* ===================== DESKTOP SIDEBAR (Permanent 250px) ===================== */}
        <aside className="cluv-sidebar">

          {/* Brand Header */}
          <div className="cluv-sidebar-brand-row">
            <Link to="/dashboard" className="cluv-sidebar-brand-link">
              <span className="cluv-sidebar-brand-icon">
                <Sparkles size={20} strokeWidth={2.5} />
              </span>
              <span className="cluv-sidebar-brand-text">
                skincluv<span>.</span>
              </span>
            </Link>
          </div>

          {/* Scrollable Nav Area */}
          <div className="cluv-sidebar-nav-scroll">
            {/* Menu Utama (Humanist Sentence Case) */}
            <p className="cluv-sidebar-section-title">Menu Utama</p>
            {navMainItems.map(({ to, icon: Icon, label }) => {
              const isActive = to === '/dashboard' ? location.pathname === '/dashboard' : location.pathname.startsWith(to)
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`cluv-sidebar-item ${isActive ? 'is-active' : ''}`}
                  end={to === '/dashboard'}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
                  <span>{label}</span>
                </NavLink>
              )
            })}

            {/* Eksplorasi Lainnya */}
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

          {/* Pinned Bottom: Sweet Trust Strip (Clean Single Icon) */}
          <div className="cluv-sidebar-pinned">
            <div className="cluv-sidebar-trust" title="Privasi biometrik & data klinis terlindungi sesuai UU PDP No. 27/2022">
              <ShieldCheck size={16} strokeWidth={2.2} className="cluv-sidebar-trust-icon" />
              <span>Privasi terlindungi · UU PDP</span>
            </div>
          </div>

        </aside>

        {/* ===================== MAIN CONTENT & TOPBAR ===================== */}
        <section className="cluv-shell-main">
          {/* Topbar Header (68px Desktop, 58px Mobile, Airy Glass Blur) */}
          <header className="cluv-topbar">
            <div className="cluv-topbar-left">
              {/* Mobile: If Dashboard, show Brand Logo. If NOT Dashboard, show Back Button + Page Title */}
              {location.pathname === '/dashboard' || location.pathname === '/' ? (
                <Link to="/dashboard" className="cluv-topbar-mobile-brand" title="Skincluv Beranda">
                  <span className="cluv-topbar-mobile-brand-icon">
                    <Sparkles size={18} strokeWidth={2.5} />
                  </span>
                  <span className="cluv-topbar-mobile-brand-text">
                    skincluv<span>.</span>
                  </span>
                </Link>
              ) : (
                <div className="cluv-topbar-mobile-subpage cluv-hide-desktop">
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="cluv-topbar-back-btn"
                    aria-label="Kembali ke halaman sebelumnya"
                  >
                    <ArrowLeft size={19} />
                  </button>
                  <span className="cluv-topbar-mobile-title">{getPageContextTitle(location.pathname)}</span>
                </div>
              )}

              {/* Desktop Breadcrumb / Page Context Title */}
              <div className="cluv-topbar-page-context">
                <span>{getPageContextTitle(location.pathname)}</span>
              </div>
            </div>

            {/* Topbar Right Cluster (All 38px Unified Height) */}
            <div className="cluv-topbar-right">
              {/* Universal AI Credits Clean Cloud Pill (38px) */}
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="cluv-topbar-credits-btn"
                title="Kelola AI Credits Anda"
              >
                <Zap size={14} className="cluv-credits-icon" fill="currentColor" />
                <span className="cluv-credits-num">{coinBalance?.balance ?? 0}</span>
                <span className="cluv-credits-label">Credits</span>
              </button>

              {/* Mobile Contextual Actions */}
              {(location.pathname === '/dashboard' || location.pathname === '/') ? (
                <button
                  type="button"
                  onClick={() => navigate('/notifications')}
                  className="cluv-topbar-bell-btn cluv-hide-desktop"
                  aria-label="Notifikasi"
                  title="Pusat Notifikasi"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="cluv-topbar-bell-badge cluv-tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              ) : (location.pathname.startsWith('/face-scan') || location.pathname.startsWith('/ingredient-scan')) ? (
                <button
                  type="button"
                  onClick={() => navigate('/scan-history')}
                  className="cluv-topbar-history-btn cluv-hide-desktop"
                  aria-label="Riwayat Scan"
                  title="Riwayat Scan"
                >
                  <History size={18} />
                </button>
              ) : (location.pathname.startsWith('/coin-history') || location.pathname.startsWith('/missions')) ? (
                <div
                  className="cluv-credit-capsule cluv-hide-desktop"
                  onClick={() => navigate(location.pathname.startsWith('/missions') ? '/pricing' : '/missions')}
                  title={location.pathname.startsWith('/missions') ? 'Beli AI Credits' : 'Dapatkan Credits'}
                  role="button"
                  tabIndex={0}
                >
                  <span className="cluv-credit-capsule-val">
                    <Zap size={12} />
                    <span>{(coinBalance?.balance ?? 0).toLocaleString('id-ID')}</span>
                  </span>
                  <span className="cluv-credit-capsule-divider" />
                  <span className="cluv-credit-capsule-add">+</span>
                </div>
              ) : location.pathname.startsWith('/chatbot') ? (
                <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-hide-desktop">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('cluv:chatbot-new'))}
                    className="cluv-topbar-action-btn is-primary"
                    aria-label="Chat Baru"
                    title="Chat Baru"
                  >
                    <Plus size={18} strokeWidth={2.4} />
                  </button>

                  <div className="cluv-topbar-more-wrap" ref={mobileMoreRef}>
                    <button
                      type="button"
                      onClick={() => setIsMobileMoreOpen((prev) => !prev)}
                      className="cluv-topbar-action-btn"
                      aria-label="Menu Percakapan"
                      title="Menu Percakapan"
                      aria-expanded={isMobileMoreOpen}
                    >
                      <MoreVertical size={18} />
                    </button>

                    {isMobileMoreOpen && (
                      <div className="cluv-topbar-more-dropdown" role="menu">
                        <button
                          type="button"
                          className="cluv-topbar-more-item"
                          onClick={() => {
                            setIsMobileMoreOpen(false)
                            window.dispatchEvent(new CustomEvent('cluv:chatbot-history'))
                          }}
                        >
                          <History size={16} className="cluv-text-muted" />
                          <span>Riwayat Sesi Chat</span>
                        </button>
                        <button
                          type="button"
                          className="cluv-topbar-more-item"
                          onClick={() => {
                            setIsMobileMoreOpen(false)
                            window.dispatchEvent(new CustomEvent('cluv:chatbot-memory'))
                          }}
                        >
                          <Brain size={16} className="cluv-text-muted" />
                          <span>Memori Percakapan</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Universal Desktop Notifications Bell with Dropdown Popover */}
              <div className="cluv-topbar-notif-wrap cluv-hide-mobile" ref={notifDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsNotifDropdownOpen(!isNotifDropdownOpen)
                    setIsUserDropdownOpen(false)
                  }}
                  className={`cluv-topbar-bell-btn ${isNotifDropdownOpen ? 'is-active' : ''}`}
                  aria-expanded={isNotifDropdownOpen}
                  aria-haspopup="true"
                  aria-label="Pusat Notifikasi"
                  title="Pusat Notifikasi"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="cluv-topbar-bell-badge cluv-tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Popover Dropdown for Notifications */}
                {isNotifDropdownOpen && (
                  <div className="cluv-topbar-notif-dropdown" role="region" aria-label="Notifikasi Terbaru">
                    <div className="cluv-notif-dropdown-header">
                      <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                        <span className="cluv-notif-dropdown-title">Notifikasi</span>
                        {unreadCount > 0 && (
                          <span className="cluv-badge is-teal is-sm cluv-tabular-nums">
                            {unreadCount} Baru
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="cluv-notif-mark-read-btn"
                          onClick={() => markAllAsRead()}
                          title="Tandai semua sudah dibaca"
                        >
                          <CheckCheck size={13} />
                          <span>Tandai Dibaca</span>
                        </button>
                      )}
                    </div>

                    <div className="cluv-notif-dropdown-list">
                      {notifications.length === 0 ? (
                        <div className="cluv-notif-dropdown-empty">
                          <Bell size={24} className="cluv-text-muted cluv-mb-1" />
                          <span>Belum ada notifikasi baru</span>
                        </div>
                      ) : (
                        notifications.slice(0, 4).map((item) => {
                          const isUnread = !readIds.includes(item.id)
                          const IconComp = item.icon
                          return (
                            <div
                              key={item.id}
                              className={`cluv-notif-dropdown-item ${isUnread ? 'is-unread' : ''}`}
                              onClick={() => {
                                markAsRead(item.id)
                                setIsNotifDropdownOpen(false)
                                navigate(item.actionUrl)
                              }}
                              role="button"
                              tabIndex={0}
                            >
                              <div className={`cluv-card-icon-wrap ${item.color} is-sm shrink-0`}>
                                <IconComp size={15} />
                              </div>
                              <div className="cluv-notif-dropdown-item-body">
                                <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-gap-1">
                                  <span className="cluv-notif-dropdown-item-title">
                                    {item.title}
                                  </span>
                                  <span className="cluv-notif-dropdown-item-time cluv-tabular-nums">
                                    {item.timeAgo}
                                  </span>
                                </div>
                                <p className="cluv-notif-dropdown-item-desc">
                                  {item.body}
                                </p>
                              </div>
                              {isUnread && <span className="cluv-notif-dropdown-item-dot" />}
                            </div>
                          )
                        })
                      )}
                    </div>

                    <div className="cluv-notif-dropdown-footer">
                      <Link
                        to="/notifications"
                        className="cluv-notif-dropdown-all-link"
                        onClick={() => setIsNotifDropdownOpen(false)}
                      >
                        Lihat Semua Notifikasi ({notifications.length})
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="cluv-topbar-divider" />

              {/* Desktop Profile Avatar Trigger (Option A: Clean 38px Circle with Gemini Gradient for PRO) */}
              <div className="cluv-topbar-profile-wrap" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className={`cluv-topbar-profile-avatar-btn ${isPro ? 'is-pro' : 'is-free'}`}
                  aria-expanded={isUserDropdownOpen}
                  aria-haspopup="true"
                  title={`${fullUserName} (${isPro ? 'PRO Member' : 'Free Member'})`}
                  aria-label={`Menu Akun: ${fullUserName}`}
                >
                  <span className="cluv-topbar-avatar">{userInitials}</span>
                </button>

                {/* Popover Dropdown Menu */}
                {isUserDropdownOpen && (
                  <div className="cluv-topbar-dropdown" role="menu">
                    <div className="cluv-dropdown-user-info">
                      <span className="cluv-dropdown-name">{fullUserName}</span>
                      <span className={`cluv-dropdown-badge ${isPro ? 'is-pro' : 'is-free'}`}>
                        {isPro ? '⭐️ PRO Member' : 'Free Member'}
                      </span>
                    </div>

                    <div className="cluv-dropdown-sep" />

                    <Link
                      to="/profile"
                      className="cluv-dropdown-item"
                      role="menuitem"
                      onClick={() => setIsUserDropdownOpen(false)}
                    >
                      <User size={15} />
                      <span>Profil Saya</span>
                    </Link>

                    <Link
                      to="/transactions"
                      className="cluv-dropdown-item"
                      role="menuitem"
                      onClick={() => setIsUserDropdownOpen(false)}
                    >
                      <Receipt size={15} />
                      <span>Riwayat Tagihan</span>
                    </Link>

                    {canAccessAdmin && (
                      <Link
                        to="/admin"
                        className="cluv-dropdown-item is-admin"
                        role="menuitem"
                        onClick={() => setIsUserDropdownOpen(false)}
                      >
                        <ShieldCheck size={15} />
                        <span>Admin Control Center</span>
                      </Link>
                    )}

                    <div className="cluv-dropdown-sep" />

                    <button
                      type="button"
                      onClick={() => {
                        setIsUserDropdownOpen(false)
                        handleSignOut()
                      }}
                      className="cluv-dropdown-item is-danger"
                      role="menuitem"
                    >
                      <LogOut size={15} />
                      <span>Keluar Akun</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Body Router Outlet */}
          <main className="cluv-shell-page-content">
            <Outlet />
          </main>
        </section>
      </div>

      {/* ===================== MOBILE BOTTOM NAVIGATION BAR ===================== */}
      {/* Thumb-friendly ergonomics on phone screens with Center FAB; Hidden on /chatbot and deep subpages (hidesBottomBarWhenPushed) */}
      {!location.pathname.startsWith('/chatbot') && !isSubpage && (
        <nav className="cluv-mobile-bottom-bar" aria-label="Navigasi Bawah">
          {mobileBottomNavItems.map(({ to, icon: Icon, label, isCenterFab }) => {
            const isActive = to === '/dashboard' ? location.pathname === '/dashboard' : location.pathname.startsWith(to)
            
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
