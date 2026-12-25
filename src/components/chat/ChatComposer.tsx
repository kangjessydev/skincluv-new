import { useEffect, useRef, type FocusEvent, type KeyboardEvent, type RefObject } from 'react'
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
import { ENABLE_FACE_SCAN, ENABLE_MISSIONS } from '@/config/featureFlags'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

interface ChatComposerProps {
  inputText: string
  isSending: boolean
  isFreeTierOutOfCredits: boolean
  hasBottomNavClearance?: boolean
  fileInputRef?: RefObject<HTMLInputElement | null>
  attachment?: { previewUrl: string; fileName: string } | null
  isCompressingAttachment?: boolean
  attachmentError?: string | null
  onSelectImage?: (file: File) => void
  onRemoveAttachment?: () => void
  onInputChange: (val: string) => void
  onFocusChange?: (focused: boolean) => void
  onSubmit: () => void
  onStop?: () => void
  onNavigate: (path: string) => void
}

export default function ChatComposer({
  inputText,
  isSending,
  isFreeTierOutOfCredits,
  hasBottomNavClearance = false,
  fileInputRef,
  attachment = null,
  isCompressingAttachment = false,
  attachmentError = null,
  onSelectImage,
  onRemoveAttachment,
  onInputChange,
  onFocusChange,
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

  const canSend =
    (inputText.trim().length > 0 || Boolean(attachment)) && !isSending && !isCompressingAttachment

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const isMobileViewport =
      typeof window !== 'undefined' && (window.innerWidth <= 768 || 'ontouchstart' in window)
    if (isMobileViewport) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (canSend) onSubmit()
    }
  }

  const handleFormFocus = () => onFocusChange?.(true)
  const handleFormBlur = (e: FocusEvent<HTMLFormElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      onFocusChange?.(false)
    }
  }

  return (
    <div
      className={cn(
        'shrink-0 border-t border-border/60 bg-background/95 px-3 pt-2.5 backdrop-blur-md sm:px-4',
        hasBottomNavClearance
          ? 'pb-[calc(env(safe-area-inset-bottom)+5.25rem)] lg:pb-3'
          : 'pb-[calc(env(safe-area-inset-bottom)+0.75rem)] lg:pb-3'
      )}
    >
      <div className="mx-auto w-full max-w-3xl space-y-2">
        {isFreeTierOutOfCredits && (
          <div className="flex flex-col gap-2 rounded-xl border border-gold-line bg-gold-soft px-3 py-2 text-xs text-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>
                Saldo <strong>0 Credits</strong>. Lihat pilihan paket akses di halaman Paket.
              </span>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {ENABLE_MISSIONS && (
                <Button size="sm" variant="outline" className="h-7 bg-card px-2.5 text-[11px]" onClick={() => onNavigate('/missions')}>
                  <Trophy className="h-3 w-3" aria-hidden="true" /> Misi
                </Button>
              )}
              <Button size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => onNavigate('/paket')}>
                <Crown className="h-3 w-3" aria-hidden="true" /> Paket
              </Button>
            </div>
          </div>
        )}

        {attachmentError && (
          <p className="rounded-lg border border-destructive/25 bg-danger-soft px-3 py-1.5 text-xs font-medium text-destructive" role="alert">
            {attachmentError}
          </p>
        )}

        {attachment && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2 shadow-2xs">
            <img
              src={attachment.previewUrl}
              alt="Pratinjau foto kemasan"
              className="h-11 w-11 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{attachment.fileName}</p>
              <p className="text-[11px] text-muted-foreground">
                Siap dianalisis bersama pesanmu (tidak disimpan permanen)
              </p>
            </div>
            {onRemoveAttachment && (
              <button
                type="button"
                onClick={onRemoveAttachment}
                aria-label="Hapus lampiran foto"
                title="Hapus foto"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <form
          onFocus={handleFormFocus}
          onBlur={handleFormBlur}
          onSubmit={(e) => {
            e.preventDefault()
            if (canSend) onSubmit()
          }}
          className="flex items-end gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-sm transition-[border-color,box-shadow] focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15"
        >
          <input
            ref={activeFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Pilih foto kemasan skincare"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file && onSelectImage) onSelectImage(file)
            }}
          />

          <button
            type="button"
            onClick={() => activeFileInputRef.current?.click()}
            disabled={isSending || isCompressingAttachment || !onSelectImage}
            title="Lampirkan foto kemasan / komposisi skincare"
            aria-label="Lampirkan foto kemasan skincare"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            {isCompressingAttachment ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Paperclip className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          {ENABLE_FACE_SCAN && (
            <button
              type="button"
              onClick={() => onNavigate('/face-scan')}
              disabled={isSending}
              title="Mulai Skin Assessment AI"
              aria-label="Buka Skin Assessment AI"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-brand-soft hover:text-primary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <ScanFace className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          )}

          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isSending}
            aria-label="Ketik pesan untuk Skinsistant"
            placeholder={
              isFreeTierOutOfCredits
                ? 'Credits 0. Kerjakan misi atau aktifkan paket...'
                : attachment
                  ? 'Tambahkan pertanyaan tentang produk ini...'
                  : 'Tanyakan skincare atau lampirkan foto kemasan...'
            }
            className="max-h-[140px] min-h-9 flex-1 resize-none bg-transparent py-2 text-sm leading-snug text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
          />

          {isSending && onStop ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Hentikan respons AI"
              title="Hentikan respons"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Kirim pesan"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-[background-color,opacity,transform] hover:bg-brand-hover active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </form>

        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] leading-snug text-muted-foreground">
          <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>
            Edukasi dan panduan perawatan kosmetik, bukan diagnosis atau tindakan medis profesional.
          </span>
        </p>
      </div>
    </div>
  )
}
