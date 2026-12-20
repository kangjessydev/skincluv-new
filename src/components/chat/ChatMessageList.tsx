// src/components/chat/ChatMessageList.tsx
// Scrollable chatbot message list, paywall card, persisted verified web-search sources & attachment cards.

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
import FormattedMarkdown from '@/components/ui/FormattedMarkdown'
import ChatAttachmentSlot from '@/components/chat/ChatAttachmentSlot'
import ChatFeedbackBar from '@/components/chat/ChatFeedbackBar'
import ChatThinkingTimeline from '@/components/chat/ChatThinkingTimeline'
import type { FaceScan, IngredientScan } from '@/types/database'
import {
  SUGGESTION_CHIPS,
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
  messagesEndRef: RefObject<HTMLDivElement | null>
  onSuggestionClick: (chip: string) => void
  onNavigate: (path: string) => void
  onOpenFaceScan: (scan: FaceScan) => void
  onOpenIngredientScan: (scan: IngredientScan) => void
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
  messagesEndRef,
  onSuggestionClick,
  onNavigate,
  onOpenFaceScan,
  onOpenIngredientScan,
}: ChatMessageListProps) {
  const [expandedSourcesMsgId, setExpandedSourcesMsgId] = useState<string | null>(null)

  return (
    <div className="cluv-chat-scroll">
      {messages.length === 0 && !isLoadingMessages && (
        <div className="cluv-chat-welcome">
          <div className="cluv-chat-welcome-avatar">
            <Sparkles size={28} />
          </div>
          <h2>Halo, {userName}!</h2>
          <p>
            Saya <b>Skinsistant AI</b>, asisten konsultasi kulit pribadi Anda. Tanyakan apa saja
            mengenai perawatan kulit, rutinitas skincare, atau analisis komposisi produk.
          </p>
          <div className="cluv-chat-chips-grid">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                className="cluv-chat-chip"
                onClick={() => onSuggestionClick(chip)}
              >
                <Sparkles size={14} className="cluv-text-teal" />
                <span>{chip}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoadingMessages && (
        <div className="cluv-chat-loader-row">
          <Loader2 size={24} className="cluv-animate-spin cluv-text-teal" />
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

        return (
          <div key={msg.id} className={`cluv-chat-row is-${msg.sender}`}>
            {msg.sender === 'bot' && (
              <div className="cluv-chat-avatar is-bot">
                <Sparkles size={15} />
              </div>
            )}

            <div className="cluv-chat-bubble-wrap">
              {msg.id.startsWith('insufficient-') ? (
                <div className="cluv-chat-paywall-card">
                  <div className="cluv-chat-paywall-header">
                    <div className="cluv-chat-paywall-icon">
                      <Coins size={16} />
                    </div>
                    <div>
                      <h4>Credits Tidak Mencukupi</h4>
                      <span className="cluv-chat-paywall-cost">Butuh {chatbotCost} Credit</span>
                    </div>
                  </div>
                  <p className="cluv-chat-paywall-desc">
                    Saldo Anda saat ini tidak mencukupi untuk konsultasi ini. Selesaikan misi harian
                    untuk mendapatkan Credits gratis atau aktifkan paket akses bulanan.
                  </p>
                  <div className="cluv-chat-paywall-actions">
                    <button
                      type="button"
                      className="cluv-btn is-secondary is-sm"
                      onClick={() => onNavigate('/missions')}
                    >
                      <Trophy size={14} />
                      <span>Misi Harian (+Gratis)</span>
                    </button>
                    <button
                      type="button"
                      className="cluv-btn is-primary is-sm"
                      onClick={() => onNavigate('/paket')}
                    >
                      <Crown size={14} />
                      <span>Tingkatkan Akun</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="cluv-chat-bubble">
                  {msg.sender === 'bot' ? (
                    <FormattedMarkdown content={cleanText} userName={userName} />
                  ) : (
                    <p>{msg.text}</p>
                  )}
                </div>
              )}

              {msg.sender === 'bot' && safeSources.length > 0 && (
                <div className="cluv-chat-sources">
                  <div className="cluv-chat-source-pills">
                    {safeSources.slice(0, 4).map((src, i) => {
                      const validHref = toSafeExternalHref(src.url)
                      if (!validHref) return null
                      return (
                        <a
                          key={`${msg.id}-pill-${i}`}
                          href={validHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cluv-chat-source-pill"
                        >
                          <span>[{i + 1}] {src.title}</span>
                          <ExternalLink size={11} />
                        </a>
                      )
                    })}
                  </div>
                  <button
                    type="button"
                    className="cluv-chat-sources-toggle"
                    onClick={() =>
                      setExpandedSourcesMsgId((prev) => (prev === msg.id ? null : msg.id))
                    }
                  >
                    <ShieldCheck size={13} />
                    <span>{safeSources.length} Sumber Referensi</span>
                    <span className="cluv-chat-sources-chevron">
                      {isSourcesExpanded ? '▲' : '▼'}
                    </span>
                  </button>
                  {isSourcesExpanded && (
                    <div className="cluv-chat-sources-list">
                      {safeSources.map((src, i) => {
                        const validHref = toSafeExternalHref(src.url)
                        if (!validHref) return null
                        return (
                          <a
                            key={`${msg.id}-src-${i}`}
                            href={validHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cluv-chat-source-item"
                          >
                            <span className="cluv-chat-source-num">[{i + 1}]</span>
                            <div className="cluv-chat-source-body">
                              <span className="cluv-chat-source-title">{src.title}</span>
                              <span className="cluv-chat-source-snippet">{src.snippet}</span>
                              <span className="cluv-chat-source-url">{validHref}</span>
                            </div>
                          </a>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {msg.sender === 'bot' &&
                msg.metadata?.attachments &&
                msg.metadata.attachments.length > 0 && (
                  <ChatAttachmentSlot
                    attachments={msg.metadata.attachments}
                    onOpenFaceScan={onOpenFaceScan}
                    onOpenIngredientScan={onOpenIngredientScan}
                  />
                )}

              {msg.sender === 'bot' && actions.length > 0 && (
                <div className="cluv-chat-cta-wrapper">
                  {actions.includes('FACE_SCAN') && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/face-scan')}
                      className="cluv-chat-cta-btn is-face"
                    >
                      <ScanFace size={15} />
                      <span>Mulai Pemetaan Kondisi Kulit AI</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                  {actions.includes('INGREDIENT_SCAN') && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/ingredient-scan')}
                      className="cluv-chat-cta-btn is-ingredient"
                    >
                      <FileText size={15} />
                      <span>Cek Komposisi Produk</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              )}

              <div className="cluv-chat-meta-row">
                <span className="cluv-chat-timestamp">{msg.created_at}</span>
                {msg.sender === 'bot' && msg.metadata?.log_id && (
                  <ChatFeedbackBar
                    logId={msg.metadata.log_id}
                    initialFeedback={msg.metadata.feedback}
                  />
                )}
              </div>
            </div>

            {msg.sender === 'user' && (
              <div className="cluv-chat-avatar is-user">{userInitials}</div>
            )}
          </div>
        )
      })}

      {isSending && (
        <div className="cluv-chat-row is-bot">
          <div className="cluv-chat-avatar is-bot">
            <Sparkles size={15} />
          </div>
          <div className="cluv-chat-bubble-wrap">
            <ChatThinkingTimeline stages={liveStages} isLive={true} />
            {streamingText && (
              <div className="cluv-chat-bubble is-streaming">
                <FormattedMarkdown
                  content={parseMessageAction(streamingText).cleanText}
                  userName={userName}
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  )
}
