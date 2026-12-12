// src/components/chat/ChatHistoryModal.tsx
// Accessible session history drawer and in-app UU PDP / session reset confirmation sheet.

import { MessageSquare, Trash2, X } from 'lucide-react'
import { BottomSheet, Button } from '@/components/ui'
import type { ChatConfirmAction, Session } from '@/pages/app/chatbotTypes'

interface ChatHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  sessions: Session[]
  activeSessionId?: string
  onSelectSession: (sid: string) => void
  onDeleteSession: (sid: string, e: React.MouseEvent) => void
  pendingConfirm: ChatConfirmAction | null
  isProcessingConfirm: boolean
  onCancelConfirm: () => void
  onConfirmAction: () => void
}

export default function ChatHistoryModal({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  pendingConfirm,
  isProcessingConfirm,
  onCancelConfirm,
  onConfirmAction,
}: ChatHistoryModalProps) {
  return (
    <>
      {isOpen && (
        <div className="cluv-chat-drawer-overlay" onClick={onClose}>
          <div
            className="cluv-chat-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Riwayat Percakapan"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cluv-chat-drawer-header">
              <h3>Riwayat Percakapan</h3>
              <button
                type="button"
                onClick={onClose}
                className="cluv-chat-drawer-close"
                aria-label="Tutup riwayat percakapan"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="cluv-chat-drawer-body">
              {sessions.length === 0 ? (
                <p className="cluv-chat-history-empty">Belum ada riwayat percakapan.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectSession(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectSession(s.id)
                      }
                    }}
                    className={`cluv-chat-session-item ${activeSessionId === s.id ? 'is-active' : ''}`}
                  >
                    <MessageSquare size={16} className="cluv-chat-session-icon" />
                    <span className="cluv-chat-session-title">{s.title || 'Percakapan'}</span>
                    <button
                      type="button"
                      onClick={(e) => onDeleteSession(s.id, e)}
                      className="cluv-chat-delete-btn"
                      aria-label={`Hapus percakapan ${s.title || ''}`}
                      title="Hapus percakapan"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <BottomSheet
        isOpen={Boolean(pendingConfirm)}
        onClose={onCancelConfirm}
        title={
          pendingConfirm === 'clear_memories'
            ? 'Hapus Seluruh Memori?'
            : 'Kosongkan Riwayat Sesi Ini?'
        }
      >
        <p className="cluv-chat-confirm-desc">
          {pendingConfirm === 'clear_memories'
            ? 'Seluruh catatan memori kulit dan ringkasan sesi yang tersimpan akan dihapus permanen sesuai hak penghapusan data UU Perlindungan Data Pribadi.'
            : 'Seluruh pesan dan ringkasan di dalam sesi obrolan ini akan dikosongkan permanen.'}
        </p>
        <div className="cluv-chat-confirm-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={onCancelConfirm}
            disabled={isProcessingConfirm}
          >
            Batal
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={onConfirmAction}
            loading={isProcessingConfirm}
          >
            Hapus Permanen
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
