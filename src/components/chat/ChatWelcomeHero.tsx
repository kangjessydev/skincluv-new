// src/components/chat/ChatWelcomeHero.tsx
// Welcome hero Skinsistant-First dengan 3 kartu aksi cepat dan 4 starter prompts artifact.

import { FlaskConical, ScanFace, Sparkles, TrendingUp } from 'lucide-react'
import { SUGGESTION_CHIPS } from '@/pages/app/chatbotTypes'

interface ChatWelcomeHeroProps {
  userName: string
  onSuggestionClick: (chip: string) => void
  onNavigate: (path: string) => void
  onTriggerPhotoUpload?: () => void
}

export default function ChatWelcomeHero({
  userName,
  onSuggestionClick,
  onNavigate,
  onTriggerPhotoUpload,
}: ChatWelcomeHeroProps) {
  return (
    <section className="cluv-chat-welcome" aria-label="Mulai percakapan dengan Skinsistant AI">
      <div className="cluv-chat-welcome-avatar" aria-hidden="true">
        <Sparkles size={28} />
      </div>
      <h2>Halo, {userName}!</h2>
      <p>
        Ruang utama perawatan kulitmu: tanya skincare, unggah foto kemasan, cek bentrok bahan,
        atau mulai Skin Assessment.
      </p>

      <div className="cluv-chat-quick-grid">
        <button
          type="button"
          className="cluv-chat-quick-card"
          onClick={() => onTriggerPhotoUpload?.()}
          disabled={!onTriggerPhotoUpload}
        >
          <span className="cluv-chat-quick-icon is-teal" aria-hidden="true">
            <FlaskConical size={18} />
          </span>
          <span className="cluv-chat-quick-body">
            <span className="cluv-chat-quick-title">Cek Foto Kemasan</span>
            <span className="cluv-chat-quick-desc">
              Unggah foto label komposisi langsung di chat
            </span>
          </span>
        </button>

        <button
          type="button"
          className="cluv-chat-quick-card"
          onClick={() => onNavigate('/face-scan')}
        >
          <span className="cluv-chat-quick-icon is-purple" aria-hidden="true">
            <ScanFace size={18} />
          </span>
          <span className="cluv-chat-quick-body">
            <span className="cluv-chat-quick-title">Skin Assessment AI</span>
            <span className="cluv-chat-quick-desc">
              Pemetaan visual kondisi kulit dari foto wajah
            </span>
          </span>
        </button>

        <button
          type="button"
          className="cluv-chat-quick-card"
          onClick={() => onNavigate('/dashboard')}
        >
          <span className="cluv-chat-quick-icon is-gold" aria-hidden="true">
            <TrendingUp size={18} />
          </span>
          <span className="cluv-chat-quick-body">
            <span className="cluv-chat-quick-title">Ringkasan &amp; Tren 28 Hari</span>
            <span className="cluv-chat-quick-desc">
              Lihat skor, progres, dan rutinitas harian
            </span>
          </span>
        </button>
      </div>

      <div className="cluv-chat-chips-grid">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            className="cluv-chat-chip"
            onClick={() => onSuggestionClick(chip)}
          >
            <Sparkles size={14} className="cluv-text-teal cluv-flex-shrink-0" aria-hidden="true" />
            <span>{chip}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
