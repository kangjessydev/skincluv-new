// src/components/dashboard/CircadianCoachCard.tsx
// Skinsistant AI circadian briefing card with consistent WIB timing and accessible 1-tap prompt tiles.

import { useNavigate } from 'react-router-dom'
import { Bot, ChevronRight, Moon, SunMedium } from 'lucide-react'
import { Button } from '@/components/ui'

export interface CircadianCoachCardProps {
  isNight: boolean
}

const NIGHT_PROMPTS = [
  {
    label: '🌙 Urutan layering produk malam ini?',
    query: 'Bagaimana urutan layering skincare malam yang tepat untuk menjaga skin barrier?',
  },
  {
    label: '💧 Aturan pakai bahan aktif malam?',
    query: 'Bagaimana cara memakai bahan aktif seperti retinol agar tetap nyaman bagi skin barrier?',
  },
] as const

const DAY_PROMPTS = [
  {
    label: '☀️ Cara re-apply sunscreen siang ini?',
    query: 'Bagaimana cara re-apply sunscreen yang tepat saat beraktivitas di siang hari?',
  },
  {
    label: '🛡️ Proteksi antioksidan di siang hari?',
    query: 'Bahan skincare apa yang membantu melindungi kulit dari polusi dan paparan UV di siang hari?',
  },
] as const

export function CircadianCoachCard({ isNight }: CircadianCoachCardProps) {
  const navigate = useNavigate()
  const prompts = isNight ? NIGHT_PROMPTS : DAY_PROMPTS

  return (
    <section className="cluv-bento-card cluv-circadian-card">
      <div className="cluv-bento-header is-inline">
        <div className="cluv-bento-header-icon">
          <div className="cluv-card-icon-wrap is-sm is-purple">
            <Bot size={18} />
          </div>
        </div>
        <div className="cluv-bento-header-titles">
          <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">
            Skinsistant AI Coach
          </span>
          <h2 className="cluv-title-card">Fokus Sirkadian</h2>
        </div>
      </div>

      <div className="cluv-bento-body">
        <div className={`cluv-circadian-phase ${isNight ? 'is-night' : 'is-day'} cluv-mt-5`}>
          <div className="cluv-circadian-phase-icon">
            {isNight ? <Moon size={18} /> : <SunMedium size={18} />}
          </div>
          <div>
            <h3 className="cluv-circadian-phase-title">
              {isNight ? 'Fase Regenerasi Alami (Malam)' : 'Fase Pertahanan Aktif (Siang)'}
            </h3>
            <p className="cluv-circadian-phase-desc">
              {isNight
                ? 'Proses regenerasi skin barrier berlangsung optimal saat beristirahat. Dukung kelembapan malam dengan hidrasi kaya lipid dan ceramide.'
                : 'Kulit menghadapi paparan radikal bebas dan sinar UV. Pastikan re-apply sunscreen berkala dan jaga kenyamanan skin barrier.'}
            </p>
          </div>
        </div>

        <div className="cluv-mt-5">
          <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">
            Tanya Skinsistant AI
          </span>
          <div className="cluv-action-tile-group cluv-mt-3">
            {prompts.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(`/chatbot?q=${encodeURIComponent(item.query)}`)}
                className="cluv-action-tile"
              >
                <span>{item.label}</span>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cluv-bento-footer">
        <Button
          variant="outline"
          size="sm"
          block
          iconLeft={<Bot size={15} />}
          iconRight={<ChevronRight size={14} />}
          to="/chatbot"
        >
          Buka Chat Skinsistant AI
        </Button>
      </div>
    </section>
  )
}
