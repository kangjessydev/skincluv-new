// src/components/chat/ChatShellSlotElements.tsx
// Elemen slot ConsumerTopbar (Memori, Reset Sesi) dan UU PDP Consent Banner untuk ChatbotPage.

import { Brain, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'

interface ChatTopbarActionsProps {
  memoryCount: number
  hasResettableMessages: boolean
  onOpenMemory: () => void
  onRequestReset: () => void
}

export function ChatTopbarActions({
  memoryCount,
  hasResettableMessages,
  onOpenMemory,
  onRequestReset,
}: ChatTopbarActionsProps) {
  return (
    <>
      <button
        type="button"
        className="cluv-consumer-topbar-btn"
        aria-label={`Memori (${memoryCount})`}
        title="Memori Percakapan (Sesuai UU Perlindungan Data Pribadi)"
        onClick={onOpenMemory}
      >
        <Brain size={16} aria-hidden="true" />
        <span className="cluv-consumer-topbar-btn-label">
          Memori (<span className="cluv-tabular-nums">{memoryCount}</span>)
        </span>
        <span className="cluv-consumer-topbar-count-badge cluv-tabular-nums" aria-hidden="true">
          {memoryCount}
        </span>
      </button>

      {hasResettableMessages && (
        <button
          type="button"
          className="cluv-consumer-topbar-btn is-danger-hover"
          aria-label="Reset Sesi"
          title="Kosongkan pesan dalam sesi ini"
          onClick={onRequestReset}
        >
          <Trash2 size={15} aria-hidden="true" />
          <span className="cluv-consumer-topbar-btn-label">Reset Sesi</span>
        </button>
      )}
    </>
  )
}

interface ChatConsentBannerProps {
  onAccept: () => void
  onSkip: () => void
}

export function ChatConsentBanner({ onAccept, onSkip }: ChatConsentBannerProps) {
  return (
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
        <Button size="sm" variant="primary" onClick={onAccept}>
          Aktifkan
        </Button>
        <Button size="sm" variant="secondary" onClick={onSkip}>
          Lewati
        </Button>
      </div>
    </div>
  )
}
