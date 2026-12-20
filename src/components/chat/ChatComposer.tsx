// src/components/chat/ChatComposer.tsx
// Sticky chat composer with zero-credit banner, packaging photo upload, auto-resizing textarea & PerBPOM disclaimer.

import { useEffect, useRef, type RefObject } from 'react'
import {
  Coins,
  Crown,
  Loader2,
  Paperclip,
  ScanFace,
  Send,
  ShieldAlert,
  Square,
  Trophy,
  X,
} from 'lucide-react'

interface ChatComposerProps {
  inputText: string
  isSending: boolean
  isFreeTierOutOfCredits: boolean
  fileInputRef?: RefObject<HTMLInputElement | null>
  attachment?: { previewUrl: string; fileName: string } | null
  isCompressingAttachment?: boolean
  attachmentError?: string | null
  onSelectImage?: (file: File) => void
  onRemoveAttachment?: () => void
  onInputChange: (val: string) => void
  onSubmit: () => void
  onStop?: () => void
  onNavigate: (path: string) => void
}

export default function ChatComposer({
  inputText,
  isSending,
  isFreeTierOutOfCredits,
  fileInputRef,
  attachment = null,
  isCompressingAttachment = false,
  attachmentError = null,
  onSelectImage,
  onRemoveAttachment,
  onInputChange,
  onSubmit,
  onStop,
  onNavigate,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const internalFileInputRef = useRef<HTMLInputElement>(null)
  const activeFileInputRef = fileInputRef ?? internalFileInputRef

  useEffect(() => {
    if (!textareaRef.current) return
    textareaRef.current.style.height = 'auto'
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
  }, [inputText])

  const canSend = (inputText.trim().length > 0 || Boolean(attachment)) && !isSending && !isCompressingAttachment

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMobileViewport =
      typeof window !== 'undefined' && (window.innerWidth <= 768 || 'ontouchstart' in window)
    if (isMobileViewport) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (canSend) onSubmit()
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

      {attachmentError && (
        <p className="cluv-chat-attach-error" role="alert">
          {attachmentError}
        </p>
      )}

      {attachment && (
        <div className="cluv-chat-attachment-preview">
          <img
            src={attachment.previewUrl}
            alt="Pratinjau foto kemasan"
            className="cluv-chat-attachment-thumb"
          />
          <div className="cluv-chat-attachment-info">
            <span className="cluv-chat-attachment-name">{attachment.fileName}</span>
            <span className="cluv-chat-attachment-hint">
              Siap dianalisis bersama pesanmu (tidak disimpan permanen)
            </span>
          </div>
          {onRemoveAttachment && (
            <button
              type="button"
              onClick={onRemoveAttachment}
              className="cluv-chat-attachment-remove"
              aria-label="Hapus lampiran foto"
              title="Hapus foto"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (canSend) onSubmit()
        }}
        className="cluv-chat-input-wrap"
      >
        <input
          ref={activeFileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Pilih foto kemasan skincare"
          className="cluv-sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file && onSelectImage) onSelectImage(file)
          }}
        />
        <button
          type="button"
          className="cluv-chat-attach-btn"
          onClick={() => activeFileInputRef.current?.click()}
          disabled={isSending || isCompressingAttachment || !onSelectImage}
          title="Lampirkan foto kemasan / komposisi skincare"
          aria-label="Lampirkan foto kemasan skincare"
        >
          {isCompressingAttachment ? (
            <Loader2 size={16} className="cluv-animate-spin" />
          ) : (
            <Paperclip size={18} />
          )}
        </button>
        <button
          type="button"
          className="cluv-chat-attach-btn"
          onClick={() => onNavigate('/face-scan')}
          disabled={isSending}
          title="Mulai Skin Assessment AI"
          aria-label="Buka Skin Assessment AI"
        >
          <ScanFace size={18} />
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
              : attachment
                ? 'Tambahkan pertanyaan tentang produk ini (opsional)...'
                : 'Tanyakan skincare, cek bentrok bahan, atau lampirkan foto kemasan...'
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
            disabled={!canSend}
            className="cluv-chat-send-btn"
            aria-label="Kirim pesan"
          >
            {isSending ? <Loader2 size={16} className="cluv-animate-spin" /> : <Send size={16} />}
          </button>
        )}
      </form>

      <p className="cluv-chat-disclaimer">
        <ShieldAlert size={12} aria-hidden="true" />
        <span>
          Skinsistant memberikan edukasi dan panduan perawatan kosmetik, bukan diagnosis atau
          tindakan medis profesional.
        </span>
      </p>
    </div>
  )
}
