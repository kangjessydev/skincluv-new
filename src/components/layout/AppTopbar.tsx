// src/components/layout/AppTopbar.tsx
// Sticky Topbar (64px Desktop / 58px Mobile) dengan dropdown Notifikasi, Menu Chatbot & Profil

import { useState, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles, ShieldCheck, Bell, Zap, Receipt, LogOut,
  User, ArrowLeft, History, Brain, Plus, MoreVertical, CheckCheck,
} from 'lucide-react'
import type { NotificationItem } from '@/hooks/useNotifications'
import { getPageContextTitle } from './appLayoutNav'
import { AdminPortalLink } from './AdminPortalLink'

interface AppTopbarProps {
  pathname: string
  coinBalance: number
  fullUserName: string
  userInitials: string
  isPro: boolean
  canAccessAdmin: boolean
  notifications: NotificationItem[]
  readIds: string[]
  unreadCount: number
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  onSignOut: () => void
}

function handleActivateKeyDown(e: ReactKeyboardEvent<HTMLElement>, action: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    action()
  }
}

export default function AppTopbar({
  pathname, coinBalance, fullUserName, userInitials, isPro, canAccessAdmin,
  notifications, readIds, unreadCount, markAsRead, markAllAsRead, onSignOut,
}: AppTopbarProps) {
  const navigate = useNavigate()
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false)
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false)
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false)
  const userDropdownRef = useRef<HTMLDivElement>(null)
  const notifDropdownRef = useRef<HTMLDivElement>(null)
  const mobileMoreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) setIsUserDropdownOpen(false)
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) setIsNotifDropdownOpen(false)
      if (mobileMoreRef.current && !mobileMoreRef.current.contains(event.target as Node)) setIsMobileMoreOpen(false)
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserDropdownOpen(false)
        setIsNotifDropdownOpen(false)
        setIsMobileMoreOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    setIsUserDropdownOpen(false)
    setIsNotifDropdownOpen(false)
    setIsMobileMoreOpen(false)
  }, [pathname])

  const isHomeRoute = pathname === '/dashboard' || pathname === '/'
  const capsuleTarget = pathname.startsWith('/missions') ? '/paket' : '/missions'
  return (
    <header className="cluv-topbar">
      <div className="cluv-topbar-left">
        {isHomeRoute ? (
          <Link to="/dashboard" className="cluv-topbar-mobile-brand" title="Skincluv Beranda">
            <span className="cluv-topbar-mobile-brand-icon"><Sparkles size={18} strokeWidth={2.5} /></span>
            <span className="cluv-topbar-mobile-brand-text">skincluv<span>.</span></span>
          </Link>
        ) : (
          <div className="cluv-topbar-mobile-subpage cluv-hide-desktop">
            <button type="button" onClick={() => navigate(-1)} className="cluv-topbar-back-btn" aria-label="Kembali ke halaman sebelumnya">
              <ArrowLeft size={19} />
            </button>
            <span className="cluv-topbar-mobile-title">{getPageContextTitle(pathname)}</span>
          </div>
        )}
        <div className="cluv-topbar-page-context"><span>{getPageContextTitle(pathname)}</span></div>
      </div>

      <div className="cluv-topbar-right">
        <button type="button" onClick={() => navigate('/paket')} className="cluv-topbar-credits-btn" title="Kelola AI Credits Anda">
          <Zap size={14} className="cluv-credits-icon" fill="currentColor" />
          <span className="cluv-credits-num">{coinBalance}</span>
          <span className="cluv-credits-label">Credits</span>
        </button>

        {isHomeRoute ? (
          <button type="button" onClick={() => navigate('/notifications')} className="cluv-topbar-bell-btn cluv-hide-desktop" aria-label="Notifikasi" title="Pusat Notifikasi">
            <Bell size={18} />
            {unreadCount > 0 && <span className="cluv-topbar-bell-badge cluv-tabular-nums">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
        ) : (pathname.startsWith('/face-scan') || pathname.startsWith('/ingredient-scan')) ? (
          <button type="button" onClick={() => navigate('/scan-history')} className="cluv-topbar-history-btn cluv-hide-desktop" aria-label="Riwayat Scan" title="Riwayat Scan">
            <History size={18} />
          </button>
        ) : (pathname.startsWith('/coin-history') || pathname.startsWith('/missions')) ? (
          <div
            className="cluv-credit-capsule cluv-hide-desktop"
            onClick={() => navigate(capsuleTarget)}
            onKeyDown={(e) => handleActivateKeyDown(e, () => navigate(capsuleTarget))}
            title={pathname.startsWith('/missions') ? 'Beli AI Credits' : 'Dapatkan Credits'}
            role="button"
            tabIndex={0}
          >
            <span className="cluv-credit-capsule-val"><Zap size={12} /><span>{coinBalance.toLocaleString('id-ID')}</span></span>
            <span className="cluv-credit-capsule-divider" />
            <span className="cluv-credit-capsule-add">+</span>
          </div>
        ) : pathname.startsWith('/chatbot') ? (
          <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-hide-desktop">
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('cluv:chatbot-new'))} className="cluv-topbar-action-btn is-primary" aria-label="Chat Baru" title="Chat Baru">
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
                    <History size={16} className="cluv-text-muted" /><span>Riwayat Sesi Chat</span>
                  </button>
                  <button
                    type="button"
                    className="cluv-topbar-more-item"
                    onClick={() => {
                      setIsMobileMoreOpen(false)
                      window.dispatchEvent(new CustomEvent('cluv:chatbot-memory'))
                    }}
                  >
                    <Brain size={16} className="cluv-text-muted" /><span>Memori Percakapan</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}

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
            {unreadCount > 0 && <span className="cluv-topbar-bell-badge cluv-tabular-nums">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>

          {isNotifDropdownOpen && (
            <div className="cluv-topbar-notif-dropdown" role="region" aria-label="Notifikasi Terbaru">
              <div className="cluv-notif-dropdown-header">
                <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                  <span className="cluv-notif-dropdown-title">Notifikasi</span>
                  {unreadCount > 0 && <span className="cluv-badge is-teal is-sm cluv-tabular-nums">{unreadCount} Baru</span>}
                </div>
                {unreadCount > 0 && (
                  <button type="button" className="cluv-notif-mark-read-btn" onClick={() => markAllAsRead()} title="Tandai semua sudah dibaca">
                    <CheckCheck size={13} /><span>Tandai Dibaca</span>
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
                    const openNotif = () => {
                      markAsRead(item.id)
                      setIsNotifDropdownOpen(false)
                      navigate(item.actionUrl)
                    }
                    return (
                      <div
                        key={item.id}
                        className={`cluv-notif-dropdown-item ${isUnread ? 'is-unread' : ''}`}
                        onClick={openNotif}
                        onKeyDown={(e) => handleActivateKeyDown(e, openNotif)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className={`cluv-card-icon-wrap ${item.color} is-sm cluv-flex-shrink-0`}><IconComp size={15} /></div>
                        <div className="cluv-notif-dropdown-item-body">
                          <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-gap-1">
                            <span className="cluv-notif-dropdown-item-title">{item.title}</span>
                            <span className="cluv-notif-dropdown-item-time cluv-tabular-nums">{item.timeAgo}</span>
                          </div>
                          <p className="cluv-notif-dropdown-item-desc">{item.body}</p>
                        </div>
                        {isUnread && <span className="cluv-notif-dropdown-item-dot" />}
                      </div>
                    )
                  })
                )}
              </div>

              <div className="cluv-notif-dropdown-footer">
                <Link to="/notifications" className="cluv-notif-dropdown-all-link" onClick={() => setIsNotifDropdownOpen(false)}>
                  Lihat Semua Notifikasi ({notifications.length})
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="cluv-topbar-divider" />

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

          {isUserDropdownOpen && (
            <div className="cluv-topbar-dropdown" role="menu">
              <div className="cluv-dropdown-user-info">
                <span className="cluv-dropdown-name">{fullUserName}</span>
                <span className={`cluv-dropdown-badge ${isPro ? 'is-pro' : 'is-free'}`}>{isPro ? '⭐️ PRO Member' : 'Free Member'}</span>
              </div>
              <div className="cluv-dropdown-sep" />
              <Link to="/profile" className="cluv-dropdown-item" role="menuitem" onClick={() => setIsUserDropdownOpen(false)}>
                <User size={15} /><span>Profil Saya</span>
              </Link>
              <Link to="/transactions" className="cluv-dropdown-item" role="menuitem" onClick={() => setIsUserDropdownOpen(false)}>
                <Receipt size={15} /><span>Riwayat Tagihan</span>
              </Link>
              {canAccessAdmin && (
                <AdminPortalLink className="cluv-dropdown-item is-admin" role="menuitem" onClick={() => setIsUserDropdownOpen(false)}>
                  <ShieldCheck size={15} /><span>Admin Control Center</span>
                </AdminPortalLink>
              )}
              <div className="cluv-dropdown-sep" />
              <button
                type="button"
                onClick={() => {
                  setIsUserDropdownOpen(false)
                  onSignOut()
                }}
                className="cluv-dropdown-item is-danger"
                role="menuitem"
              >
                <LogOut size={15} /><span>Keluar Akun</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
