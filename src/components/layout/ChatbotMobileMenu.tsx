// src/components/layout/ChatbotMobileMenu.tsx
// Kontrol mobile header /chatbot: Chat Baru (+) dan dropdown (⋮) dengan escape hatch navigasi.

import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Brain, FlaskConical, History, LayoutDashboard, MoreVertical, Plus, ScanFace, User,
} from 'lucide-react'

const QUICK_NAV_ITEMS = [
  { to: '/dashboard', label: 'Ringkasan Kulit', icon: LayoutDashboard },
  { to: '/face-scan', label: 'Skin Assessment', icon: ScanFace },
  { to: '/ingredient-scan', label: 'Analisis Komposisi', icon: FlaskConical },
  { to: '/profile', label: 'Profil Saya', icon: User },
] as const

export default function ChatbotMobileMenu() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setIsOpen(false) }, [pathname])

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const dispatchChatEvent = (eventName: string) => {
    setIsOpen(false)
    window.dispatchEvent(new CustomEvent(eventName))
  }

  const goTo = (to: string) => {
    setIsOpen(false)
    navigate(to)
  }

  return (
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
      <div className="cluv-topbar-more-wrap" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="cluv-topbar-action-btn"
          aria-label="Menu Percakapan dan Navigasi"
          title="Menu Percakapan dan Navigasi"
          aria-expanded={isOpen}
          aria-haspopup="menu"
        >
          <MoreVertical size={18} />
        </button>
        {isOpen && (
          <div className="cluv-topbar-more-dropdown" role="menu">
            <button type="button" role="menuitem" className="cluv-topbar-more-item" onClick={() => dispatchChatEvent('cluv:chatbot-history')}>
              <History size={16} className="cluv-text-muted" />
              <span>Riwayat Sesi Chat</span>
            </button>
            <button type="button" role="menuitem" className="cluv-topbar-more-item" onClick={() => dispatchChatEvent('cluv:chatbot-memory')}>
              <Brain size={16} className="cluv-text-muted" />
              <span>Memori Percakapan</span>
            </button>
            <div className="cluv-dropdown-sep" role="separator" />
            {QUICK_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <button key={to} type="button" role="menuitem" className="cluv-topbar-more-item" onClick={() => goTo(to)}>
                <Icon size={16} className="cluv-text-muted" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
