// src/components/chat/InChatProductComparisonCard.tsx
// Transparent catalog product comparison card with verified HTTP(S) store links.

import { ExternalLink, Sparkles } from 'lucide-react'
import { toSafeExternalHref } from '@/pages/app/chatbotTypes'
import type { ProductComparisonItem, ProductComparisonPayload } from './artifactTypes'

interface InChatProductComparisonCardProps {
  payload: ProductComparisonPayload
}

const LISTING_BADGE: Record<ProductComparisonItem['listing_type'], { cls: string; label: string }> = {
  endorse: { cls: 'is-purple', label: 'Disponsori' },
  affiliate: { cls: 'is-gold', label: 'Partner Affiliate' },
  organic: { cls: 'is-teal', label: 'Katalog Terkurasi' },
}

export default function InChatProductComparisonCard({ payload }: InChatProductComparisonCardProps) {
  return (
    <div className="cluv-artifact-card" role="region" aria-label={payload.title}>
      <div className="cluv-artifact-head">
        <div className="cluv-artifact-title-row">
          <span className="cluv-artifact-icon is-gold" aria-hidden="true">
            <Sparkles size={15} />
          </span>
          <h4 className="cluv-artifact-title">{payload.title}</h4>
        </div>
        {payload.skin_type && (
          <span className="cluv-artifact-badge is-teal">Cocok: {payload.skin_type}</span>
        )}
      </div>

      <div className="cluv-artifact-compare-grid">
        {payload.products.map((item) => {
          const listing = LISTING_BADGE[item.listing_type] ?? LISTING_BADGE.organic
          const safeHref = toSafeExternalHref(item.marketplace_url)
          return (
            <div key={item.id} className="cluv-artifact-compare-item">
              <div className="cluv-artifact-conflict-top">
                <span className="cluv-artifact-brand">{item.brand || item.category}</span>
                <span className={`cluv-artifact-badge ${listing.cls}`}>{listing.label}</span>
              </div>

              <h5 className="cluv-artifact-prod-name">{item.name}</h5>
              <span className="cluv-artifact-step-type">{item.category}</span>

              {item.key_ingredients.length > 0 && (
                <div className="cluv-artifact-chips">
                  {item.key_ingredients.slice(0, 4).map((ing, i) => (
                    <span key={`${item.id}-ing-${i}`} className="cluv-artifact-chip">
                      {ing}
                    </span>
                  ))}
                </div>
              )}

              {item.skin_type_fit.length > 0 && (
                <p className="cluv-artifact-step-note">
                  Tipe kulit: {item.skin_type_fit.join(', ')}
                </p>
              )}

              {item.price_estimate && (
                <span className="cluv-artifact-price">{item.price_estimate}</span>
              )}

              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cluv-artifact-link"
                >
                  <span>Official Store</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </div>
          )
        })}
      </div>

      <p className="cluv-artifact-foot">
        Disusun berdasarkan kecocokan bahan &amp; tipe kulit; label sponsor/affiliate ditampilkan transparan.
      </p>
    </div>
  )
}
