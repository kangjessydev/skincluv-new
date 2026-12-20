// src/components/layout/ConsumerTopbar.tsx
// Topbar tunggal 56px (desktop & mobile) dengan slot aksi halaman & tombol back subpage.

import type { ReactNode, RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, PanelLeft, PanelLeftOpen, Plus, Zap } from 'lucide-react'
import { getPageContextTitle, isSubpagePath } from './appLayoutNav'

interface ConsumerTopbarProps {
  pathname: string
  slotTitle?: string
  slotRightActions?: ReactNode
  coinBalance: number
  unreadCount: number
  isSidebarCollapsed: boolean
  isMobileDrawerOpen: boolean
  mobileMenuTriggerRef: RefObject<HTMLButtonElement | null>
  expandButtonRef: RefObject<HTMLButtonElement | null>
  onOpenMobileDrawer: () => void
  onExpandDesktopSidebar: () => void
  onCreateNewChat: () => void
}

export default function ConsumerTopbar({
  pathname,
  slotTitle,
  slotRightActions,
  coinBalance,
  unreadCount,
  isSidebarCollapsed,
  isMobileDrawerOpen,
  mobileMenuTriggerRef,
  expandButtonRef,
  onOpenMobileDrawer,
  onExpandDesktopSidebar,
  onCreateNewChat,
}: ConsumerTopbarProps) {
  const navigate = useNavigate()
  const isChatRoute = pathname === '/chatbot' || pathname.startsWith('/chatbot/')
  const isSubpage = isSubpagePath(pathname)
  const titleText = slotTitle || getPageContextTitle(pathname)
  const formattedCredits = coinBalance.toLocaleString('id-ID')
  const showCreditsOnMobile = isChatRoute || pathname === '/missions' || pathname === '/coin-history'

  return (
    <header className="cluv-consumer-topbar">
      <div className="cluv-consumer-topbar-left">
        {isSubpage ? (
          <button
            type="button"
            className="cluv-consumer-icon-btn is-mobile-only"
            aria-label="Kembali ke halaman sebelumnya"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            className="cluv-consumer-icon-btn is-mobile-only"
            aria-label="Buka riwayat & menu Skincluv"
            aria-expanded={isMobileDrawerOpen}
            aria-controls="cluv-consumer-sidebar"
            onClick={onOpenMobileDrawer}
          >
            <PanelLeft size={18} aria-hidden="true" />
          </button>
        )}

        {isSidebarCollapsed && (
          <div className="cluv-consumer-topbar-desktop-controls">
            <button
              ref={expandButtonRef}
              type="button"
              className="cluv-consumer-icon-btn"
              aria-label="Buka panel samping"
              title="Buka panel samping"
              onClick={onExpandDesktopSidebar}
            >
              <PanelLeftOpen size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="cluv-consumer-icon-btn"
              aria-label="Chat Baru"
              title="Chat Baru"
              onClick={onCreateNewChat}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {isChatRoute ? (
          <h1 className="cluv-consumer-topbar-title">{titleText}</h1>
        ) : (
          <span className="cluv-consumer-topbar-title">{titleText}</span>
        )}
      </div>

      <div className="cluv-consumer-topbar-right">
        {slotRightActions}

        {!isChatRoute && (
          <Link
            to="/notifications"
            className={`cluv-consumer-bell-btn${pathname === '/dashboard' ? '' : ' is-desktop-only'}`}
            aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
            title="Pusat Notifikasi"
          >
            <Bell size={17} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="cluv-consumer-bell-badge cluv-tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        )}

        <Link
          to="/paket"
          className={`cluv-consumer-credits-pill${showCreditsOnMobile ? '' : ' is-desktop-only'}`}
          aria-label={`Saldo ${formattedCredits} Credits, buka Paket Akses`}
          title="Kelola AI Credits Anda"
        >
          <Zap size={13} className="cluv-consumer-credits-icon" fill="currentColor" aria-hidden="true" />
          <span className="cluv-tabular-nums">{formattedCredits}</span>
          <span className="cluv-consumer-credits-label">Credits</span>
        </Link>

        {isChatRoute && (
          <button
            type="button"
            className="cluv-consumer-icon-btn is-primary is-mobile-only"
            aria-label="Chat Baru"
            title="Chat Baru"
            onClick={onCreateNewChat}
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  )
}
