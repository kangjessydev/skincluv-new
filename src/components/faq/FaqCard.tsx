// src/components/faq/FaqCard.tsx
// Kartu bento FAQ aksesibel (Tailwind CSS v4 + unified @/components/ui).

import { ChevronDown } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import type { FaqItem } from '@/components/faq/appFaqData'
import { cn } from '@/lib/utils'

interface FaqCardProps {
  faq: FaqItem
  isOpen: boolean
  onToggle: (id: string) => void
}

export function FaqCard({ faq, isOpen, onToggle }: FaqCardProps) {
  const answerId = `faq-answer-${faq.id}`

  return (
    <Card
      variant={faq.isPopular ? 'tinted' : 'default'}
      className="flex flex-col justify-between gap-3"
    >
      <div>
        <button
          type="button"
          className="w-full cursor-pointer rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={isOpen}
          aria-controls={answerId}
          onClick={() => onToggle(faq.id)}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                faq.isPopular
                  ? 'bg-gold-soft text-gold'
                  : 'bg-brand-soft text-brand-foreground'
              )}
            >
              {faq.icon}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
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

          <h3 className="text-sm font-bold leading-snug text-foreground sm:text-base">
            {faq.question}
          </h3>
        </button>

        {isOpen && (
          <div
            id={answerId}
            className="mt-3 border-t border-border/80 pt-3.5 animate-in fade-in duration-150"
          >
            {faq.answer}
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between border-t border-border/80 pt-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        aria-expanded={isOpen}
        aria-controls={answerId}
        onClick={() => onToggle(faq.id)}
      >
        <span
          className={cn(
            'text-xs font-bold',
            isOpen ? 'text-muted-foreground' : 'text-primary'
          )}
        >
          {isOpen ? 'Tutup Penjelasan' : 'Baca Penjelasan Lengkap'}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-primary transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>
    </Card>
  )
}
