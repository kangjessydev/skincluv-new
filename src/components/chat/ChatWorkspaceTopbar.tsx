// src/components/chat/ChatWorkspaceTopbar.tsx
// Single slim 56px chat-workspace topbar and UU PDP memory consent banner.

import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Brain, PanelLeft, PanelLeftOpen, Plus, Sparkles, Trash2, Zap } from 'lucide-react'

interface ChatWorkspaceTopbarProps {
  activeSessionTitle?: string
  memoryCount: number
  coinBalance: number
  hasResettableMessages: boolean
  showConsentBanner: boolean
  isSidebarCollapsed: boolean
  isMobileDrawerOpen: boolean
  mobileMenuTriggerRef: RefObject<HTMLButtonElement | null>
  expandButtonRef: RefObject<HTMLButtonElement | null>
  onOpenMobileDrawer: () => void
  onExpandDesktopSidebar: () => void
  onCreateNewChat: () => void
  onOpenMemory: () => void
  onRequestResetSession: () => void
  onSetMemoryConsent: (consent: boolean) => void
}

export default function ChatWorkspaceTopbar({
  activeSessionTitle, memoryCount, coinBalance, hasResettableMessages, showConsentBanner,
  isSidebarCollapsed, isMobileDrawerOpen, mobileMenuTriggerRef, expandButtonRef,
  onOpenMobileDrawer, onExpandDesktopSidebar, onCreateNewChat, onOpenMemory,
  onRequestResetSession, onSetMemoryConsent,
}: ChatWorkspaceTopbarProps) {
  const formattedCredits = coinBalance.toLocaleString('id-ID')

  return (
    <>
      <header className="cluv-chat-topbar">
        <div className="cluv-chat-topbar-left">
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            className="cluv-chat-topbar-icon-btn is-mobile-only"
            aria-label="Buka riwayat & menu Skincluv"
            aria-expanded={isMobileDrawerOpen}
            aria-controls="cluv-chat-sidebar"
            onClick={onOpenMobileDrawer}
          >
            <PanelLeft size={18} aria-hidden="true" />
          </button>

          {isSidebarCollapsed && (
            <div className="cluv-chat-topbar-desktop-controls">
              <button
                ref={expandButtonRef}
                type="button"
                className="cluv-chat-topbar-icon-btn"
                aria-label="Buka panel samping"
                title="Buka panel samping"
                onClick={onExpandDesktopSidebar}
              >
                <PanelLeftOpen size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cluv-chat-topbar-icon-btn"
                aria-label="Chat Baru"
                title="Chat Baru"
                onClick={onCreateNewChat}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
          )}

          <h1 className="cluv-chat-topbar-title">{activeSessionTitle || 'Skinsistant AI'}</h1>
        </div>

        <div className="cluv-chat-topbar-right">
          <button
            type="button"
            className="cluv-chat-topbar-btn"
            aria-label={`Memori (${memoryCount})`}
            title="Memori Percakapan (Sesuai UU Perlindungan Data Pribadi)"
            onClick={onOpenMemory}
          >
            <Brain size={16} aria-hidden="true" />
            <span className="cluv-chat-topbar-btn-label">
              Memori (<span className="cluv-tabular-nums">{memoryCount}</span>)
            </span>
            <span className="cluv-chat-topbar-count-badge cluv-tabular-nums" aria-hidden="true">
              {memoryCount}
            </span>
          </button>

          {hasResettableMessages && (
            <button
              type="button"
              className="cluv-chat-topbar-btn is-danger-hover"
              aria-label="Reset Sesi"
              title="Kosongkan pesan dalam sesi ini"
              onClick={onRequestResetSession}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span className="cluv-chat-topbar-btn-label">Reset Sesi</span>
            </button>
          )}

          <Link
            to="/paket"
            className="cluv-chat-credits-pill"
            aria-label={`Saldo ${formattedCredits} Credits, buka Paket Akses`}
            title="Kelola AI Credits Anda"
          >
            <Zap size={13} className="cluv-chat-credits-icon" fill="currentColor" aria-hidden="true" />
            <span className="cluv-tabular-nums">{formattedCredits}</span>
            <span className="cluv-chat-credits-label">Credits</span>
          </Link>

          <button
            type="button"
            className="cluv-chat-topbar-icon-btn is-primary is-mobile-only"
            aria-label="Chat Baru"
            title="Chat Baru"
            onClick={onCreateNewChat}
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </header>

      {showConsentBanner && (
        <div className="cluv-chat-banner">
          <div className="cluv-chat-banner-content">
            <div className="cluv-chat-banner-title">
              <Sparkles size={16} aria-hidden="true" />
              <strong>Aktifkan Memori Skinsistant?</strong>
            </div>
            <p>
              AI akan mengingat preferensi penting dari obrolan Anda (seperti bahan yang memicu
              iritasi, sensitivitas, atau tujuan perawatan kulit) agar panduan berikutnya makin
              personal dan aman. Sesuai UU Perlindungan Data Pribadi — Anda bebas melihat,
              menonaktifkan, atau menghapusnya kapan saja.
            </p>
          </div>
          <div className="cluv-chat-banner-actions">
            <button type="button" className="cluv-btn is-primary is-sm" onClick={() => onSetMemoryConsent(true)}>
              Aktifkan
            </button>
            <button type="button" className="cluv-btn is-secondary is-sm" onClick={() => onSetMemoryConsent(false)}>
              Lewati
            </button>
          </div>
        </div>
      )}
    </>
  )
}
