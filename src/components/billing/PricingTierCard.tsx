// src/components/billing/PricingTierCard.tsx
// Reusable Cluv Pricing Tier Card driven by live subscription_tiers DB data (Invariants 15, 18, 23).

import type { ReactNode } from 'react'
import { CheckCircle2, Crown, HeartHandshake, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui'
import {
  formatTierDisplayName,
  getTierDailyPriceText,
  stripLeadingEmoji,
  type PricingTier,
} from '@/hooks/useSubscriptionTiers'

export interface PricingTierCardProps {
  tier: PricingTier
  variant?: 'app' | 'public'
  showDailyPrice?: boolean
  actionSlot: ReactNode
}

export function PricingTierCard({
  tier,
  variant = 'app',
  showDailyPrice = false,
  actionSlot,
}: PricingTierCardProps) {
  const isTierFree = tier.slug === 'free'
  const isTierGlow = tier.slug === 'glow'
  const isTierPro = tier.slug === 'premium' || tier.slug === 'pro'
  const isHighlighted = Boolean(tier.is_popular || isTierPro)

  const originalPrice =
    typeof tier.original_price_idr === 'number' &&
    tier.original_price_idr > tier.price_idr &&
    tier.original_price_idr > 0
      ? tier.original_price_idr
      : null

  const discountPct = originalPrice
    ? Math.round(((originalPrice - tier.price_idr) / originalPrice) * 100)
    : 0

  const subtitle = isTierPro
    ? 'Pendampingan komprehensif, riwayat panjang & analisis AI mendalam.'
    : isTierGlow
    ? 'Evaluasi berkala dan cek komposisi skincare secara rutin.'
    : 'Mulai mengenal sinyal kulitmu dengan akses dasar gratis.'

  const badgeText = stripLeadingEmoji(tier.promo_badge)
  const badgeIcon = isTierPro ? (
    <Crown size={12} />
  ) : variant === 'public' && isTierGlow ? (
    <HeartHandshake size={12} />
  ) : variant === 'public' && isTierFree ? (
    <Sparkles size={12} />
  ) : undefined

  const features = Array.isArray(tier.features_list) ? tier.features_list : []

  return (
    <div
      className={`cluv-card cluv-flex-col cluv-justify-between ${
        isHighlighted ? 'is-highlight' : ''
      }`}
    >
      <div>
        {badgeText && (
          <div className="cluv-mb-4">
            <Badge
              variant={isTierPro ? 'gold' : isTierFree ? 'slate' : 'teal'}
              size="sm"
              icon={badgeIcon}
            >
              {badgeText}
            </Badge>
          </div>
        )}

        <h2 className="cluv-title-card cluv-mb-2">{formatTierDisplayName(tier.slug, tier.name)}</h2>
        <p className="cluv-body cluv-pricing-desc cluv-mb-4">{subtitle}</p>

        <div className="cluv-mb-5 cluv-pb-4 cluv-border-b">
          <div className="cluv-price-discount-slot">
            {originalPrice !== null ? (
              <>
                <del className="cluv-caption cluv-text-muted cluv-tabular-nums">
                  Rp {originalPrice.toLocaleString('id-ID')}
                </del>
                <Badge
                  variant={isTierPro ? (variant === 'app' ? 'rose' : 'gold') : 'teal'}
                  size="sm"
                  className="cluv-tabular-nums"
                >
                  Hemat {discountPct}%
                </Badge>
              </>
            ) : isTierFree ? (
              <Badge variant="slate" size="sm">
                Bebas Biaya
              </Badge>
            ) : (
              <span className="cluv-caption cluv-text-muted">Harga Standar</span>
            )}
          </div>

          <div className="cluv-price-val cluv-tabular-nums">
            {tier.price_idr === 0 ? (
              <span>
                Rp 0 <span className="cluv-price-period">/ gratis selamanya</span>
              </span>
            ) : (
              <span>
                Rp {tier.price_idr.toLocaleString('id-ID')}{' '}
                <span className="cluv-price-period">/ 30 hari</span>
              </span>
            )}
          </div>

          <div
            className={`cluv-micro cluv-font-bold cluv-mt-2 cluv-tabular-nums ${
              isTierPro ? 'cluv-text-gold' : 'cluv-text-teal'
            }`}
          >
            {showDailyPrice && tier.price_idr > 0
              ? `Hanya ${getTierDailyPriceText(tier.price_idr)} per hari • Sekali bayar tanpa auto-debit`
              : isTierFree
              ? 'Tanpa syarat kartu • Pakai AI Credits dari misi harian'
              : 'Sekali bayar via QRIS / VA • Tanpa auto-debit'}
          </div>
        </div>

        {features.length > 0 && (
          <ul className="cluv-feature-list cluv-mb-6">
            {features.map((feat, idx) => (
              <li key={idx} className="cluv-feature-item">
                <CheckCircle2
                  size={16}
                  className={isTierPro ? 'cluv-text-gold' : 'cluv-text-teal'}
                />
                <span
                  className={`cluv-caption ${
                    isTierPro && idx === 0 ? 'cluv-font-bold cluv-text-dark' : 'cluv-text-dark'
                  }`}
                >
                  {feat}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="cluv-mt-auto">{actionSlot}</div>
    </div>
  )
}
