// src/components/faq/FaqCard.tsx
// Kartu bento FAQ aksesibel (button terpisah dari area jawaban agar teks & Link dapat dipilih/diklik).

import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui'
import type { FaqItem } from '@/components/faq/appFaqData'

interface FaqCardProps {
  faq: FaqItem
  isOpen: boolean
  onToggle: (id: string) => void
}

export function FaqCard({ faq, isOpen, onToggle }: FaqCardProps) {
  const answerId = `faq-answer-${faq.id}`

  return (
    <div
      className={`cluv-card cluv-flex-col cluv-justify-between ${
        faq.isPopular ? 'is-highlight' : ''
      }`}
    >
      <div>
        <button
          type="button"
          className="cluv-faq-toggle-btn"
          aria-expanded={isOpen}
          aria-controls={answerId}
          onClick={() => onToggle(faq.id)}
        >
          <div className="cluv-flex-between cluv-items-center cluv-mb-3">
            <div className={`cluv-card-icon-wrap is-sm ${faq.isPopular ? 'is-gold' : 'is-teal'}`}>
              {faq.icon}
            </div>

            <div className="cluv-flex-row cluv-items-center cluv-gap-2">
              {faq.isPopular && (
                <Badge variant="gold" size="sm">
                  Topik Populer
                </Badge>
              )}
              <Badge variant="slate" size="sm">
                {faq.categoryLabel}
              </Badge>
            </div>
          </div>

          <h3 className="cluv-title-card cluv-m-0 cluv-mb-2">{faq.question}</h3>
        </button>

        {isOpen && (
          <div
            id={answerId}
            className="cluv-faq-answer cluv-pt-4 cluv-mt-3 cluv-border-t cluv-animate-fade"
          >
            {faq.answer}
          </div>
        )}
      </div>

      <button
        type="button"
        className="cluv-faq-toggle-btn cluv-pt-4 cluv-mt-3 cluv-border-t cluv-flex-between cluv-items-center"
        aria-expanded={isOpen}
        aria-controls={answerId}
        onClick={() => onToggle(faq.id)}
      >
        <span className={`cluv-micro cluv-font-bold ${isOpen ? 'cluv-text-muted' : 'cluv-text-teal'}`}>
          {isOpen ? 'Tutup Penjelasan' : 'Baca Penjelasan Lengkap'}
        </span>
        <ChevronDown
          size={16}
          className={`cluv-text-teal cluv-faq-chevron ${isOpen ? 'is-open' : ''}`}
        />
      </button>
    </div>
  )
}
