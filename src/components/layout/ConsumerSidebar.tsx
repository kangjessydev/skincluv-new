// src/components/layout/ConsumerSidebar.tsx
// Sidebar kiri persisten collapsible 264px (desktop) & off-canvas drawer (mobile/tablet).

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ChevronUp, Crown, MessageSquare, PanelLeftClose, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { DropdownMenu } from '@/components/ui'
import type { Session } from '@/pages/app/chatbotTypes'
import { chatWorkspaceTools } from './appLayoutNav'
import { buildConsumerAccountItems } from './consumerSidebarItems'

interface ConsumerSidebarProps {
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
  unreadCount: number
  canAccessAdmin: boolean
  onToggleCollapse: () => void
  onCloseMobileDrawer: () => void
  onCreateNewChat: () => void
  onSelectSession: (sid: string) => void
  onDeleteSession: (sid: string, e: ReactMouseEvent) => void
  onSignOut: () => void
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'

export default function ConsumerSidebar({
  sessions, activeSessionId, isCollapsed, isMobileDrawerOpen, isMobileViewport, collapseButtonRef,
  fullUserName, userInitials, isPro, coinBalance, unreadCount, canAccessAdmin,
  onToggleCollapse, onCloseMobileDrawer, onCreateNewChat, onSelectSession, onDeleteSession, onSignOut,
}: ConsumerSidebarProps) {
  const navigate = useNavigate()
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const sidebarRef = useRef<HTMLElement>(null)
  const closeDrawerBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if ((isMobileViewport && !isMobileDrawerOpen) || isCollapsed) setIsAccountMenuOpen(false)
  }, [isMobileViewport, isMobileDrawerOpen, isCollapsed])

  useEffect(() => {
    if (!isMobileViewport || !isMobileDrawerOpen) return
    const rafId = window.requestAnimationFrame(() => closeDrawerBtnRef.current?.focus())
    const handleTabTrap = (event: KeyboardEvent) => {
      if (
        event.key !== 'Tab' ||
        document.querySelector('.cluv-sheet-overlay') ||
        document.querySelector('.cluv-modal-overlay') ||
        document.querySelector('.cluv-menu-content')
      ) return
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

  const closeMenuAndDrawer = useCallback(() => {
    setIsAccountMenuOpen(false)
    onCloseMobileDrawer()
  }, [onCloseMobileDrawer])

  const accountMenuItems = useMemo(
    () =>
      buildConsumerAccountItems({
        unreadCount,
        canAccessAdmin,
        onNavigatePath: (path) => { closeMenuAndDrawer(); navigate(path) },
        onCloseMenu: closeMenuAndDrawer,
        onSignOut,
      }),
    [canAccessAdmin, closeMenuAndDrawer, navigate, onSignOut, unreadCount]
  )

  const isSidebarHidden = isMobileViewport ? !isMobileDrawerOpen : isCollapsed
  const formattedCredits = coinBalance.toLocaleString('id-ID')

  return (
    <>
      {isMobileDrawerOpen && (
        <button
          type="button"
          tabIndex={-1}
          className="cluv-consumer-sidebar-backdrop"
          aria-label="Tutup panel samping"
          onClick={onCloseMobileDrawer}
        />
      )}

      <aside
        ref={sidebarRef}
        id="cluv-consumer-sidebar"
        className={`cluv-consumer-sidebar${isMobileDrawerOpen ? ' is-mobile-open' : ''}`}
        role={isMobileViewport && isMobileDrawerOpen ? 'dialog' : undefined}
        aria-modal={isMobileViewport && isMobileDrawerOpen ? 'true' : undefined}
        aria-label="Riwayat & menu Skincluv"
        aria-hidden={isSidebarHidden || undefined}
        inert={isSidebarHidden || undefined}
      >
        <div className="cluv-consumer-sidebar-head">
          <Link to="/chatbot" className="cluv-consumer-brand" onClick={closeMenuAndDrawer}>
            <span className="cluv-consumer-brand-icon">
              <Sparkles size={18} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="cluv-consumer-brand-text">skincluv<span>.</span></span>
          </Link>

          <div className="cluv-consumer-sidebar-head-actions">
            <button
              ref={collapseButtonRef}
              type="button"
              className="cluv-consumer-icon-btn is-desktop-only"
              aria-label="Sembunyikan panel samping"
              title="Sembunyikan panel samping"
              onClick={onToggleCollapse}
            >
              <PanelLeftClose size={18} aria-hidden="true" />
            </button>
            <button
              ref={closeDrawerBtnRef}
              type="button"
              className="cluv-consumer-icon-btn is-mobile-only"
              aria-label="Tutup panel samping"
              onClick={onCloseMobileDrawer}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="cluv-consumer-new-btn"
          onClick={() => { onCreateNewChat(); closeMenuAndDrawer() }}
        >
          <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
          <span>Chat Baru</span>
        </button>

        <div className="cluv-consumer-nav-scroll">
          <p className="cluv-consumer-section-title">Riwayat Percakapan</p>
          {sessions.length === 0 ? (
            <p className="cluv-consumer-nav-empty">
              Belum ada percakapan tersimpan. Mulai obrolan baru di atas.
            </p>
          ) : (
            <div className="cluv-consumer-session-list">
              {sessions.map((s) => {
                const isActive = activeSessionId === s.id
                const label = s.title || 'Percakapan'
                return (
                  <div key={s.id} className={`cluv-consumer-session-row${isActive ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className={`cluv-consumer-session-btn${isActive ? ' is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => { onSelectSession(s.id); closeMenuAndDrawer() }}
                    >
                      <MessageSquare size={14} className="cluv-consumer-session-icon" aria-hidden="true" />
                      <span className="cluv-consumer-session-title">{label}</span>
                    </button>
                    <button
                      type="button"
                      className="cluv-consumer-session-del"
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

        <div className="cluv-consumer-sidebar-footer">
          <nav aria-label="Alat Kulit" className="cluv-consumer-tools-nav">
            <p className="cluv-consumer-section-title is-footer">Alat Kulit</p>
            {chatWorkspaceTools.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/dashboard'}
                className={({ isActive }) => `cluv-consumer-tool-link${isActive ? ' is-active' : ''}`}
                onClick={closeMenuAndDrawer}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
            <NavLink
              to="/paket"
              className={({ isActive }) => `cluv-consumer-tool-link${isActive ? ' is-active' : ''}`}
              onClick={closeMenuAndDrawer}
            >
              <Crown size={15} aria-hidden="true" />
              <span>Paket Akses</span>
            </NavLink>
          </nav>

          <div className="cluv-consumer-account-wrap">
            <DropdownMenu
              side="top"
              align="start"
              sideOffset={8}
              open={isAccountMenuOpen}
              onOpenChange={setIsAccountMenuOpen}
              items={accountMenuItems}
              className="cluv-consumer-account-menu"
              trigger={
                <button
                  type="button"
                  className="cluv-consumer-account-btn"
                  aria-label={`Menu Akun: ${fullUserName}`}
                >
                  <span className={`cluv-consumer-account-avatar${isPro ? ' is-pro' : ''}`}>
                    {userInitials}
                  </span>
                  <span className="cluv-consumer-account-meta">
                    <span className="cluv-consumer-account-name">{fullUserName}</span>
                    <span className="cluv-consumer-account-sub">
                      <span className={`cluv-consumer-tier-badge${isPro ? ' is-pro' : ''}`}>
                        {isPro ? 'PRO' : 'Free'}
                      </span>
                      <span className="cluv-tabular-nums">{formattedCredits} Credits</span>
                    </span>
                  </span>
                  <ChevronUp
                    size={15}
                    className={`cluv-consumer-account-chevron${isAccountMenuOpen ? ' is-open' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              }
            />
          </div>
        </div>
      </aside>
    </>
  )
}
