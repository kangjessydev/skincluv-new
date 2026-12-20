// src/components/chat/ChatWorkspaceSidebar.tsx
// Persistent desktop sidebar / off-canvas mobile drawer for chat history, tools & account menu.

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  ChevronUp, Crown, Lock, LogOut, MessageSquare, PanelLeftClose, Plus, Receipt, ShieldCheck, Sparkles, Trash2, User, X,
} from 'lucide-react'
import { chatWorkspaceTools } from '@/components/layout/appLayoutNav'
import { AdminPortalLink } from '@/components/layout/AdminPortalLink'
import type { Session } from '@/pages/app/chatbotTypes'

interface ChatWorkspaceSidebarProps {
  sessions: Session[]
  activeSessionId?: string
  isCollapsed: boolean
  isMobileDrawerOpen: boolean
  isMobileViewport: boolean
  collapseButtonRef: RefObject<HTMLButtonElement | null>
  fullUserName: string
  userInitials: string
  isPro: boolean
  coinBalance: number
  canAccessAdmin: boolean
  onToggleCollapse: () => void
  onCloseMobileDrawer: () => void
  onCreateNewChat: () => void
  onSelectSession: (sid: string) => void
  onDeleteSession: (sid: string, e: React.MouseEvent) => void
  onSignOut: () => void
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'

export default function ChatWorkspaceSidebar({
  sessions, activeSessionId, isCollapsed, isMobileDrawerOpen, isMobileViewport, collapseButtonRef,
  fullUserName, userInitials, isPro, coinBalance, canAccessAdmin,
  onToggleCollapse, onCloseMobileDrawer, onCreateNewChat, onSelectSession, onDeleteSession, onSignOut,
}: ChatWorkspaceSidebarProps) {
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const sidebarRef = useRef<HTMLElement>(null)
  const closeDrawerBtnRef = useRef<HTMLButtonElement>(null)
  const accountWrapRef = useRef<HTMLDivElement>(null)
  const accountBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if ((isMobileViewport && !isMobileDrawerOpen) || isCollapsed) setIsAccountMenuOpen(false)
  }, [isMobileViewport, isMobileDrawerOpen, isCollapsed])

  useEffect(() => {
    if (!isMobileViewport || !isMobileDrawerOpen) return
    const rafId = window.requestAnimationFrame(() => closeDrawerBtnRef.current?.focus())
    const handleTabTrap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || document.querySelector('.cluv-sheet-overlay')) return
      const root = sidebarRef.current
      if (!root) return
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        .filter((el) => el.offsetParent !== null)
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (!active || !root.contains(active)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleTabTrap)
    return () => {
      window.cancelAnimationFrame(rafId)
      document.removeEventListener('keydown', handleTabTrap)
    }
  }, [isMobileViewport, isMobileDrawerOpen])

  useEffect(() => {
    if (!isAccountMenuOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (accountWrapRef.current && !accountWrapRef.current.contains(event.target as Node)) setIsAccountMenuOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setIsAccountMenuOpen(false)
        accountBtnRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [isAccountMenuOpen])

  const isSidebarHidden = isMobileViewport ? !isMobileDrawerOpen : isCollapsed
  const formattedCredits = coinBalance.toLocaleString('id-ID')
  const closeMenuAndDrawer = () => {
    setIsAccountMenuOpen(false)
    onCloseMobileDrawer()
  }

  return (
    <>
      {isMobileDrawerOpen && (
        <button
          type="button"
          tabIndex={-1}
          className="cluv-chat-sidebar-backdrop"
          aria-label="Tutup panel samping"
          onClick={onCloseMobileDrawer}
        />
      )}

      <aside
        ref={sidebarRef}
        id="cluv-chat-sidebar"
        className={`cluv-chat-sidebar${isMobileDrawerOpen ? ' is-mobile-open' : ''}`}
        role={isMobileViewport && isMobileDrawerOpen ? 'dialog' : undefined}
        aria-modal={isMobileViewport && isMobileDrawerOpen ? 'true' : undefined}
        aria-label="Riwayat & menu Skincluv"
        aria-hidden={isSidebarHidden || undefined}
        inert={isSidebarHidden || undefined}
      >
        <div className="cluv-chat-sidebar-head">
          <Link to="/chatbot" className="cluv-chat-brand" onClick={closeMenuAndDrawer}>
            <span className="cluv-chat-brand-icon"><Sparkles size={18} strokeWidth={2.5} aria-hidden="true" /></span>
            <span className="cluv-chat-brand-text">skincluv<span>.</span></span>
          </Link>

          <div className="cluv-chat-sidebar-head-actions">
            <button
              ref={collapseButtonRef}
              type="button" className="cluv-chat-sidebar-icon-btn is-desktop-only"
              aria-label="Sembunyikan panel samping" title="Sembunyikan panel samping" onClick={onToggleCollapse}
            >
              <PanelLeftClose size={18} aria-hidden="true" />
            </button>
            <button
              ref={closeDrawerBtnRef}
              type="button" className="cluv-chat-sidebar-icon-btn is-mobile-only"
              aria-label="Tutup panel samping" onClick={onCloseMobileDrawer}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button type="button" className="cluv-chat-new-btn" onClick={() => { onCreateNewChat(); closeMenuAndDrawer() }}>
          <Plus size={16} strokeWidth={2.5} aria-hidden="true" /><span>Chat Baru</span>
        </button>

        <div className="cluv-chat-nav-scroll">
          <p className="cluv-chat-nav-section-title">Riwayat Percakapan</p>
          {sessions.length === 0 ? (
            <p className="cluv-chat-nav-empty">
              Belum ada percakapan tersimpan. Mulai obrolan baru di atas.
            </p>
          ) : (
            <div className="cluv-chat-nav-sessions">
              {sessions.map((s) => {
                const isActive = activeSessionId === s.id
                const label = s.title || 'Percakapan'
                return (
                  <div key={s.id} className={`cluv-chat-nav-session-row${isActive ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className={`cluv-chat-nav-session-btn${isActive ? ' is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => { onSelectSession(s.id); closeMenuAndDrawer() }}
                    >
                      <MessageSquare size={14} className="cluv-chat-nav-session-icon" aria-hidden="true" />
                      <span className="cluv-chat-nav-session-title">{label}</span>
                    </button>
                    <button
                      type="button"
                      className="cluv-chat-nav-session-del"
                      aria-label={`Hapus percakapan ${label}`}
                      title="Hapus percakapan"
                      onClick={(e) => onDeleteSession(s.id, e)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="cluv-chat-sidebar-footer">
          <nav aria-label="Fitur Skincluv" className="cluv-chat-tools-nav">
            <p className="cluv-chat-nav-section-title is-footer">Fitur Skincluv</p>
            {chatWorkspaceTools.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `cluv-chat-tool-link${isActive ? ' is-active' : ''}`}
                onClick={closeMenuAndDrawer}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
            <NavLink
              to="/paket"
              className={({ isActive }) => `cluv-chat-tool-link${isActive ? ' is-active' : ''}`}
              onClick={closeMenuAndDrawer}
            >
              <Crown size={15} aria-hidden="true" />
              <span>Paket Akses</span>
            </NavLink>
          </nav>

          <div className="cluv-chat-account-wrap" ref={accountWrapRef}>
            {isAccountMenuOpen && (
              <div className="cluv-chat-account-popover" role="menu" aria-label="Menu Akun">
                <Link to="/profile" className="cluv-dropdown-item" role="menuitem" onClick={closeMenuAndDrawer}>
                  <User size={15} aria-hidden="true" /><span>Profil Saya</span>
                </Link>
                <Link to="/transactions" className="cluv-dropdown-item" role="menuitem" onClick={closeMenuAndDrawer}>
                  <Receipt size={15} aria-hidden="true" /><span>Riwayat Tagihan</span>
                </Link>
                <Link to="/privacy-center" className="cluv-dropdown-item" role="menuitem" onClick={closeMenuAndDrawer}>
                  <Lock size={15} aria-hidden="true" /><span>Pusat Privasi UU PDP</span>
                </Link>
                {canAccessAdmin && (
                  <AdminPortalLink className="cluv-dropdown-item is-admin" role="menuitem" onClick={closeMenuAndDrawer}>
                    <ShieldCheck size={15} aria-hidden="true" /><span>Admin Control Center</span>
                  </AdminPortalLink>
                )}
                <div className="cluv-dropdown-sep" role="separator" />
                <button
                  type="button"
                  className="cluv-dropdown-item is-danger"
                  role="menuitem"
                  onClick={() => { closeMenuAndDrawer(); onSignOut() }}
                >
                  <LogOut size={15} aria-hidden="true" /><span>Keluar Akun</span>
                </button>
              </div>
            )}

            <button
              ref={accountBtnRef}
              type="button"
              className="cluv-chat-account-btn"
              aria-expanded={isAccountMenuOpen}
              aria-haspopup="menu"
              aria-label={`Menu Akun: ${fullUserName}`}
              onClick={() => setIsAccountMenuOpen((prev) => !prev)}
            >
              <span className={`cluv-chat-account-avatar${isPro ? ' is-pro' : ''}`}>{userInitials}</span>
              <span className="cluv-chat-account-meta">
                <span className="cluv-chat-account-name">{fullUserName}</span>
                <span className="cluv-chat-account-sub">
                  <span className={`cluv-chat-tier-badge${isPro ? ' is-pro' : ''}`}>{isPro ? 'PRO' : 'Free'}</span>
                  <span className="cluv-tabular-nums">{formattedCredits} Credits</span>
                </span>
              </span>
              <ChevronUp size={15} className={`cluv-chat-account-chevron${isAccountMenuOpen ? ' is-open' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
