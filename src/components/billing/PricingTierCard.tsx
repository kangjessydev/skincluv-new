// src/components/billing/PricingTierCard.tsx
// Reusable Pricing Tier Card driven by live DB subscription_tiers (Invariants 15, 18 & 26).

import type { ReactNode } from 'react'
import { CheckCircle2, Crown, Sparkles, Store } from 'lucide-react'
import { Badge, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  evaluateTierPromoStatus,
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
  const s = tier.slug.toLowerCase().trim()
  const isTierFree = s === 'free'
  const isTierBrandSuite = s === 'brand_suite_monthly'
  const isTierComply = s === 'comply_monthly'
  const isTierPro = isTierBrandSuite || s === 'premium' || s === 'pro'
  const isHighlighted = Boolean(tier.is_popular || isTierBrandSuite)

  const promo = evaluateTierPromoStatus(tier)
  const isPromoActive = promo.status === 'active'
  const discountPct =
    isPromoActive && tier.original_price_idr && tier.original_price_idr > tier.price_idr
      ? Math.round(((tier.original_price_idr - tier.price_idr) / tier.original_price_idr) * 100)
      : 0

  const subtitle = isTierBrandSuite
    ? 'Untuk brand UMKM & maklon kosmetik lengkap dengan Hosted Widget /w/:brandSlug dan 30 SKU.'
    : isTierComply
      ? 'Untuk kreator & seller beauty: cek skrip anti-AHR, PerBPOM 18/2024 & kuota tulis ulang aman.'
      : s === 'glow'
        ? 'Evaluasi berkala dan cek komposisi skincare secara rutin.'
        : 'Alat bantu gratis tanpa login untuk cek naskah live & bentrok bahan INCI dasar.'

  const rawBadge = stripLeadingEmoji(tier.promo_badge)
  // Invariant 26: Hide Early Bird/promo badge once promo_ends_at has passed
  const shouldHideBadge = promo.status === 'expired' && /early bird|promo|diskon|hemat/i.test(rawBadge)
  const badgeText = shouldHideBadge ? '' : rawBadge
  const badgeIcon = isTierPro ? (
    isTierBrandSuite ? (
      <Store className="h-3 w-3" aria-hidden="true" />
    ) : (
      <Crown className="h-3 w-3" aria-hidden="true" />
    )
  ) : variant === 'public' && isTierFree ? (
    <Sparkles className="h-3 w-3" aria-hidden="true" />
  ) : undefined

  const features = Array.isArray(tier.features_list) ? tier.features_list : []

  return (
    <Card
      size="lg"
      className={cn(
        'flex h-full flex-col justify-between gap-6',
        isHighlighted && 'border-2 border-primary shadow-md ring-1 ring-primary/10'
      )}
    >
      <div className="flex flex-col">
        {badgeText && (
          <div className="mb-3">
            <Badge
              variant={isTierBrandSuite ? 'gold' : isTierFree ? 'secondary' : 'brand'}
              size="sm"
              icon={badgeIcon}
            >
              {badgeText}
            </Badge>
          </div>
        )}

        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
          {formatTierDisplayName(tier.slug, tier.name)}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>

        <div className="my-5 space-y-2">
          <div className="flex min-h-6 flex-wrap items-center gap-2">
            {isTierFree ? (
              <Badge variant="secondary" size="sm">
                Bebas Biaya
              </Badge>
            ) : isPromoActive && tier.original_price_idr ? (
              <>
                <span className="text-xs font-semibold text-muted-foreground line-through tabular-nums">
                  Rp {tier.original_price_idr.toLocaleString('id-ID')}
                </span>
                <Badge variant="rose" size="sm" className="tabular-nums">
                  Hemat {discountPct}%
                </Badge>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">Harga Resmi Transparan</span>
            )}
          </div>

          <div className="font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
            {tier.price_idr === 0 ? (
              <span>
                Rp 0{' '}
                <span className="text-sm font-semibold text-muted-foreground">
                  / gratis tanpa login
                </span>
              </span>
            ) : (
              <span>
                Rp {tier.price_idr.toLocaleString('id-ID')}{' '}
                <span className="text-sm font-semibold text-muted-foreground">/ 30 hari</span>
              </span>
            )}
          </div>

          <p
            className={cn(
              'text-xs font-bold tabular-nums',
              isTierBrandSuite ? 'text-gold' : 'text-primary'
            )}
          >
            {isPromoActive && promo.endsAtLabel && tier.original_price_idr
              ? `Berakhir ${promo.endsAtLabel} WIB • Normal Rp ${tier.original_price_idr.toLocaleString('id-ID')}/30 hari`
              : showDailyPrice && tier.price_idr > 0
                ? `Hanya ${getTierDailyPriceText(tier.price_idr)} per hari • Sekali bayar tanpa auto-debit`
                : isTierFree
                  ? 'Tanpa kartu kredit • Cek aturan Lapis 0 (Rp 0 AI)'
                  : tier.price_idr > 0 && tier.price_idr < 50_000
                    ? 'Pembayaran < Rp 50.000 via QRIS & e-wallet • Tanpa auto-debit'
                    : 'Sekali bayar via QRIS / e-wallet / VA • Tanpa auto-debit'}
          </p>
        </div>

        <Separator className="mb-5" />

        {features.length > 0 && (
          <ul className="space-y-2.5">
            {features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2
                  className={cn(
                    'mt-0.5 h-4 w-4 shrink-0',
                    isTierBrandSuite ? 'text-gold' : 'text-primary'
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'leading-snug text-foreground',
                    isTierPro && idx === 0 && 'font-bold'
                  )}
                >
                  {feat}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto pt-2">{actionSlot}</div>
    </Card>
  )
}
