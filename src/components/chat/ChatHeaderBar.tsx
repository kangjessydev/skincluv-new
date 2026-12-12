// src/components/chat/ChatHeaderBar.tsx
// Chatbot top utility bar (History, UU PDP Memory, Reset Session, New Chat) & Consent Banner.

import { Brain, History, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'

interface ChatHeaderBarProps {
  sessionCount: number
  memoryCount: number
  activeSessionTitle?: string
  hasResettableMessages: boolean
  showConsentBanner: boolean
  onToggleHistory: () => void
  onOpenMemory: () => void
  onRequestResetSession: () => void
  onCreateNewChat: () => void
  onSetMemoryConsent: (consent: boolean) => void
}

export default function ChatHeaderBar({
  sessionCount,
  memoryCount,
  activeSessionTitle,
  hasResettableMessages,
  showConsentBanner,
  onToggleHistory,
  onOpenMemory,
  onRequestResetSession,
  onCreateNewChat,
  onSetMemoryConsent,
}: ChatHeaderBarProps) {
  return (
    <>
      <div className="cluv-chat-util-bar">
        <div className="cluv-chat-util-left">
          <button
            type="button"
            onClick={onToggleHistory}
            className="cluv-chat-util-btn"
            title="Riwayat Sesi Percakapan"
          >
            <History size={16} />
            <span>Riwayat ({sessionCount})</span>
          </button>

          <button
            type="button"
            onClick={onOpenMemory}
            className="cluv-chat-util-btn"
            title="Memori Percakapan (Sesuai UU Perlindungan Data Pribadi)"
          >
            <Brain size={16} />
            <span>Memori ({memoryCount})</span>
          </button>
        </div>

        <div className="cluv-chat-util-center">
          <div className="cluv-chat-session-badge">
            <Sparkles size={13} className="cluv-text-teal" />
            <span className="cluv-chat-session-badge-title">
              {activeSessionTitle || 'Konsultasi Kulit AI'}
            </span>
          </div>
        </div>

        <div className="cluv-chat-util-right cluv-flex-row cluv-gap-2">
          {hasResettableMessages && (
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<Trash2 size={15} />}
              onClick={onRequestResetSession}
              title="Kosongkan pesan dalam sesi ini"
            >
              Reset Sesi
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            radius="pill"
            iconLeft={<Plus size={15} />}
            onClick={onCreateNewChat}
            title="Mulai Percakapan Baru"
          >
            Chat Baru
          </Button>
        </div>
      </div>

      {showConsentBanner && (
        <div className="cluv-chat-banner">
          <div className="cluv-chat-banner-content">
            <div className="cluv-chat-banner-title">
              <Sparkles size={16} />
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
            <button
              type="button"
              className="cluv-btn is-primary is-sm"
              onClick={() => onSetMemoryConsent(true)}
            >
              Aktifkan
            </button>
            <button
              type="button"
              className="cluv-btn is-secondary is-sm"
              onClick={() => onSetMemoryConsent(false)}
            >
              Lewati
            </button>
          </div>
        </div>
      )}
    </>
  )
}
