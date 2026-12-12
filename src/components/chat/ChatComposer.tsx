// src/components/chat/ChatComposer.tsx
// Sticky chat composer with zero-credit banner, auto-resizing textarea & PerBPOM disclaimer.

import { useEffect, useRef } from 'react'
import { Coins, Crown, Loader2, Paperclip, Send, ShieldAlert, Square, Trophy } from 'lucide-react'

interface ChatComposerProps {
  inputText: string
  isSending: boolean
  isFreeTierOutOfCredits: boolean
  onInputChange: (val: string) => void
  onSubmit: () => void
  onStop?: () => void
  onNavigate: (path: string) => void
}

export default function ChatComposer({
  inputText,
  isSending,
  isFreeTierOutOfCredits,
  onInputChange,
  onSubmit,
  onStop,
  onNavigate,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!textareaRef.current) return
    textareaRef.current.style.height = 'auto'
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
  }, [inputText])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMobileViewport =
      typeof window !== 'undefined' && (window.innerWidth <= 768 || 'ontouchstart' in window)
    if (isMobileViewport) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (inputText.trim() && !isSending) onSubmit()
    }
  }

  return (
    <div className="cluv-chat-input-bar">
      {isFreeTierOutOfCredits && (
        <div className="cluv-chat-warning-strip">
          <div className="cluv-chat-warning-left">
            <Coins size={15} />
            <span>
              Saldo <strong>0 Credits</strong>. Kumpulkan Credits dari Misi atau Upgrade Akun untuk
              konsultasi.
            </span>
          </div>
          <div className="cluv-chat-warning-cta-group">
            <button
              type="button"
              className="cluv-btn is-secondary is-sm"
              onClick={() => onNavigate('/missions')}
            >
              <Trophy size={13} /> Misi Gratis
            </button>
            <button
              type="button"
              className="cluv-btn is-primary is-sm"
              onClick={() => onNavigate('/paket')}
            >
              <Crown size={13} /> Upgrade
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        className="cluv-chat-input-wrap"
      >
        <button
          type="button"
          className="cluv-chat-attach-btn"
          disabled
          aria-disabled="true"
          title="Lampirkan foto (segera hadir)"
        >
          <Paperclip size={18} />
        </button>

        <textarea
          ref={textareaRef}
          value={inputText}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={
            isFreeTierOutOfCredits
              ? 'Credits Anda 0. Kerjakan misi atau aktifkan paket akses...'
              : 'Tanyakan seputar kulit Anda...'
          }
          disabled={isSending}
          aria-label="Ketik pesan untuk Skinsistant"
        />

        {isSending && onStop ? (
          <button
            type="button"
            onClick={onStop}
            className="cluv-chat-stop-btn"
            aria-label="Hentikan respons AI"
            title="Hentikan respons"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="cluv-chat-send-btn"
            aria-label="Kirim pesan"
          >
            {isSending ? <Loader2 size={16} className="cluv-animate-spin" /> : <Send size={16} />}
          </button>
        )}
      </form>

      <p className="cluv-chat-disclaimer">
        <ShieldAlert size={12} />
        <span>
          Skinsistant memberikan edukasi dan panduan perawatan kosmetik, bukan diagnosis atau
          tindakan medis profesional.
        </span>
      </p>
    </div>
  )
}
