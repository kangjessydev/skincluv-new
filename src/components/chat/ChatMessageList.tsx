import { useState, type RefObject } from 'react'
import {
  ArrowRight,
  Coins,
  Crown,
  ExternalLink,
  FileText,
  Loader2,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { ENABLE_FACE_SCAN, ENABLE_MISSIONS } from '@/config/featureFlags'
import { Button, Card, FormattedMarkdown } from '@/components/ui'
import ChatAttachmentSlot from '@/components/chat/ChatAttachmentSlot'
import ChatFeedbackBar from '@/components/chat/ChatFeedbackBar'
import ChatThinkingTimeline from '@/components/chat/ChatThinkingTimeline'
import ChatWelcomeHero from '@/components/chat/ChatWelcomeHero'
import type { DashboardSkinAssessment } from '@/hooks/useDashboardData'
import type { FaceScan, IngredientScan } from '@/types/database'
import {
  parseMessageAction,
  toSafeExternalHref,
  type ChatStageItem,
  type Message,
} from '@/pages/app/chatbotTypes'

interface ChatMessageListProps {
  messages: Message[]
  isLoadingMessages: boolean
  isSending: boolean
  liveStages?: ChatStageItem[]
  streamingText?: string
  userName: string
  userInitials: string
  chatbotCost: number
  skinAssessment?: DashboardSkinAssessment
  isLoadingSkin?: boolean
  messagesEndRef: RefObject<HTMLDivElement | null>
  onSuggestionClick: (chip: string) => void
  onNavigate: (path: string) => void
  onOpenFaceScan: (scan: FaceScan) => void
  onOpenIngredientScan: (scan: IngredientScan) => void
  onTriggerPhotoUpload?: () => void
}

export default function ChatMessageList({
  messages,
  isLoadingMessages,
  isSending,
  liveStages = [],
  streamingText = '',
  userName,
  userInitials,
  chatbotCost,
  skinAssessment,
  isLoadingSkin = false,
  messagesEndRef,
  onSuggestionClick,
  onNavigate,
  onOpenFaceScan,
  onOpenIngredientScan,
  onTriggerPhotoUpload,
}: ChatMessageListProps) {
  const [expandedSourcesMsgId, setExpandedSourcesMsgId] = useState<string | null>(null)

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 overscroll-contain sm:py-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {messages.length === 0 && !isLoadingMessages && (
          <ChatWelcomeHero
            userName={userName}
            skinAssessment={skinAssessment}
            isLoadingSkin={isLoadingSkin}
            onSuggestionClick={onSuggestionClick}
            onNavigate={onNavigate}
            onTriggerPhotoUpload={onTriggerPhotoUpload}
          />
        )}

        {isLoadingMessages && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
            <span>Memuat pesan percakapan...</span>
          </div>
        )}

        {messages.map((msg) => {
          const { cleanText, actions: parsedActions } = parseMessageAction(msg.text)
          const actions = Array.from(new Set([...parsedActions, ...(msg.metadata?.actions ?? [])]))
          const safeSources = (msg.metadata?.sources ?? []).filter(
            (s) => toSafeExternalHref(s.url) !== null
          )
          const isSourcesExpanded = expandedSourcesMsgId === msg.id
          const isUser = msg.sender === 'user'

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 sm:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary ring-1 ring-brand-line sm:h-8 sm:w-8"
                >
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              )}

              <div
                className={`flex min-w-0 flex-col gap-2 ${isUser ? 'max-w-[85%] items-end sm:max-w-[75%]' : 'flex-1 items-start'}`}
              >
                {msg.id.startsWith('insufficient-') ? (
                  <Card className="w-full max-w-md border-gold-line bg-gold-soft/70 p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-card text-gold shadow-2xs">
                        <Coins className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-foreground">Credits Tidak Mencukupi</h4>
                        <span className="text-xs font-semibold text-gold tabular-nums">
                          Butuh {chatbotCost} Credit
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-foreground/80">
                      Saldo saat ini tidak mencukupi untuk konsultasi ini. Selesaikan misi harian
                      untuk Credits gratis atau aktifkan paket akses bulanan.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ENABLE_MISSIONS && (
                        <Button size="sm" variant="outline" className="bg-card" onClick={() => onNavigate('/missions')}>
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Misi Harian</span>
                        </Button>
                      )}
                      <Button size="sm" onClick={() => onNavigate('/paket')}>
                        <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lihat Paket</span>
                      </Button>
                    </div>
                  </Card>
                ) : isUser ? (
                  <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-xs">
                    <p className="whitespace-pre-wrap break-words text-primary-foreground">{msg.text}</p>
                  </div>
                ) : (
                  <div className="w-full min-w-0 text-[15px] leading-relaxed text-foreground">
                    <FormattedMarkdown content={cleanText} userName={userName} />
                  </div>
                )}

                {!isUser && safeSources.length > 0 && (
                  <div className="w-full space-y-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {safeSources.slice(0, 4).map((src, i) => {
                        const validHref = toSafeExternalHref(src.url)
                        if (!validHref) return null
                        return (
                          <a
                            key={`${msg.id}-pill-${i}`}
                            href={validHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-[240px] items-center gap-1 truncate rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand-line hover:text-primary"
                          >
                            <span className="truncate">[{i + 1}] {src.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        )
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSourcesMsgId((prev) => (prev === msg.id ? null : msg.id))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{safeSources.length} Sumber Referensi</span>
                      <span aria-hidden="true">{isSourcesExpanded ? '▲' : '▼'}</span>
                    </button>
                    {isSourcesExpanded && (
                      <div className="grid gap-2">
                        {safeSources.map((src, i) => {
                          const validHref = toSafeExternalHref(src.url)
                          if (!validHref) return null
                          return (
                            <a
                              key={`${msg.id}-src-${i}`}
                              href={validHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-start gap-2 rounded-xl border border-border bg-card p-3 text-xs transition-colors hover:border-brand-line"
                            >
                              <span className="font-bold text-primary">[{i + 1}]</span>
                              <span className="min-w-0 flex-1 space-y-0.5">
                                <span className="block font-semibold text-foreground">{src.title}</span>
                                <span className="block text-muted-foreground">{src.snippet}</span>
                                <span className="block truncate text-[11px] text-primary">{validHref}</span>
                              </span>
                            </a>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {!isUser && msg.metadata?.attachments && msg.metadata.attachments.length > 0 && (
                  <ChatAttachmentSlot
                    attachments={msg.metadata.attachments}
                    onOpenFaceScan={onOpenFaceScan}
                    onOpenIngredientScan={onOpenIngredientScan}
                  />
                )}

                {!isUser && actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {ENABLE_FACE_SCAN && actions.includes('FACE_SCAN') && (
                      <Button size="sm" variant="soft" className="rounded-full" onClick={() => onNavigate('/face-scan')}>
                        <ScanFace className="h-4 w-4" aria-hidden="true" />
                        <span>Mulai Pemetaan Kondisi Kulit AI</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                    {actions.includes('INGREDIENT_SCAN') && (
                      <Button size="sm" variant="outline" className="rounded-full bg-card" onClick={() => onNavigate('/ingredient-scan')}>
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        <span>Cek Komposisi Produk</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="tabular-nums">{msg.created_at}</span>
                  {!isUser && msg.metadata?.log_id && (
                    <ChatFeedbackBar
                      logId={msg.metadata.log_id}
                      initialFeedback={msg.metadata.feedback}
                    />
                  )}
                </div>
              </div>

              {isUser && (
                <div
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-secondary-foreground sm:h-8 sm:w-8"
                >
                  {userInitials}
                </div>
              )}
            </div>
          )
        })}

        {isSending && (
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div
              aria-hidden="true"
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary ring-1 ring-brand-line sm:h-8 sm:w-8"
            >
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <ChatThinkingTimeline stages={liveStages} isLive={true} />
              {streamingText && (
                <div className="w-full min-w-0 text-[15px] leading-relaxed text-foreground">
                  <FormattedMarkdown
                    content={parseMessageAction(streamingText).cleanText}
                    userName={userName}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} className="h-2 scroll-mb-24" />
      </div>
    </div>
  )
}
