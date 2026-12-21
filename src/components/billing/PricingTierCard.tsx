// src/components/billing/PricingTierCard.tsx
// Reusable Pricing Tier Card driven by live subscription_tiers DB data (Invariants 15, 18, 23).

import type { ReactNode } from 'react'
import { CheckCircle2, Crown, HeartHandshake, Sparkles } from 'lucide-react'
import { Badge, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'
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
    <Crown className="h-3 w-3" aria-hidden="true" />
  ) : variant === 'public' && isTierGlow ? (
    <HeartHandshake className="h-3 w-3" aria-hidden="true" />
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
              variant={isTierPro ? 'gold' : isTierFree ? 'secondary' : 'brand'}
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
            {originalPrice !== null ? (
              <>
                <del className="text-xs font-medium text-muted-foreground tabular-nums">
                  Rp {originalPrice.toLocaleString('id-ID')}
                </del>
                <Badge
                  variant={isTierPro ? (variant === 'app' ? 'destructive' : 'gold') : 'brand'}
                  size="sm"
                  className="tabular-nums"
                >
                  Hemat {discountPct}%
                </Badge>
              </>
            ) : isTierFree ? (
              <Badge variant="secondary" size="sm">
                Bebas Biaya
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground">Harga Standar</span>
            )}
          </div>

          <div className="font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
            {tier.price_idr === 0 ? (
              <span>
                Rp 0{' '}
                <span className="text-sm font-semibold text-muted-foreground">
                  / gratis selamanya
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
              isTierPro ? 'text-gold' : 'text-primary'
            )}
          >
            {showDailyPrice && tier.price_idr > 0
              ? `Hanya ${getTierDailyPriceText(tier.price_idr)} per hari • Sekali bayar tanpa auto-debit`
              : isTierFree
                ? 'Tanpa syarat kartu • Pakai AI Credits dari misi harian'
                : 'Sekali bayar via QRIS / VA • Tanpa auto-debit'}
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
                    isTierPro ? 'text-gold' : 'text-primary'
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
