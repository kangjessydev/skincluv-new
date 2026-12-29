// src/components/widget/InChatProductComparisonCard.tsx
// Transparent catalog product comparison card with verified HTTP(S) store links.

import { ExternalLink, Sparkles } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { getSkinTypeLabel } from '@/constants/skinTypes'
import {
  toSafeExternalHref,
  type ProductComparisonItem,
  type ProductComparisonPayload,
} from './artifactTypes'

interface InChatProductComparisonCardProps {
  payload: ProductComparisonPayload
  onDemoLinkClick?: (productName: string) => void
}

const LISTING_BADGE: Record<
  ProductComparisonItem['listing_type'],
  { variant: 'purple' | 'gold' | 'brand'; label: string }
> = {
  endorse: { variant: 'purple', label: 'Disponsori' },
  affiliate: { variant: 'gold', label: 'Partner Affiliate' },
  organic: { variant: 'brand', label: 'Katalog Terkurasi' },
}

export default function InChatProductComparisonCard({
  payload,
  onDemoLinkClick,
}: InChatProductComparisonCardProps) {
  return (
    <Card size="sm" role="region" aria-label={payload.title} className="space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-gold"
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <h4 className="truncate text-sm font-bold text-foreground">{payload.title}</h4>
        </div>
        {payload.skin_type && (
          <Badge variant="brand" size="sm">
            Cocok: {payload.skin_type}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {payload.products.map((item) => {
          const listing = LISTING_BADGE[item.listing_type] ?? LISTING_BADGE.organic
          const safeHref = toSafeExternalHref(item.marketplace_url)
          return (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {item.brand || item.category}
                </span>
                <Badge variant={listing.variant} size="sm">
                  {listing.label}
                </Badge>
              </div>

              <div>
                <h5 className="text-sm font-bold leading-snug text-foreground">{item.name}</h5>
                <span className="text-[11px] font-medium text-muted-foreground">{item.category}</span>
              </div>

              {item.key_ingredients.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.key_ingredients.slice(0, 4).map((ing, i) => (
                    <span
                      key={`${item.id}-ing-${i}`}
                      className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground/85"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              )}

              {item.skin_type_fit.length > 0 && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Tipe kulit:{' '}
                  {item.skin_type_fit
                    .map((st) => getSkinTypeLabel(st, { short: true, fallback: st }))
                    .join(', ')}
                </p>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                {item.price_estimate ? (
                  <span className="text-xs font-bold text-foreground tabular-nums">
                    {item.price_estimate}
                  </span>
                ) : (
                  <span />
                )}

                {safeHref &&
                  (onDemoLinkClick ? (
                    <button
                      type="button"
                      onClick={() => onDemoLinkClick(item.name)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-line bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-foreground transition-colors hover:bg-brand-soft/80"
                    >
                      <span>Beli di Toko Resmi (Contoh)</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-line bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-foreground transition-colors hover:bg-brand-soft/80"
                    >
                      <span>Beli di Toko Resmi</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ))}
              </div>
            </div>
          )
        })}
      </div>

      <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
        Disusun berdasarkan kecocokan bahan &amp; tipe kulit; label sponsor/affiliate ditampilkan
        transparan.
      </p>
    </Card>
  )
}
