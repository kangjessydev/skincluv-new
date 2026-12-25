import { Link } from 'react-router-dom'
import { Crown, HelpCircle, Receipt, RefreshCw, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import type { Subscription } from '@/types/database'
import { getDaysRemaining, isActiveGlow, isActivePremium } from '@/utils/subscriptionHelpers'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import { PricingComingSoonState } from '@/components/billing/PricingComingSoonState'
import { PricingTierCard } from '@/components/billing/PricingTierCard'
import { Alert, Badge, Button, Card, PageHeader, SkeletonCard } from '@/components/ui'

function formatSubscriptionExpiry(expiresAt?: string | null): string | null {
  if (!expiresAt) return null
  const d = new Date(expiresAt)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export interface AppPricingViewProps {
  subscription: Subscription | null
  coinBalanceValue: number
  tiers: PricingTier[]
  loading: boolean
  error: string | null
  onRefetch: () => void
  onSelectPlan: (planSlug: string) => void
}

export function AppPricingView({
  subscription,
  coinBalanceValue,
  tiers,
  loading,
  error,
  onRefetch,
  onSelectPlan,
}: AppPricingViewProps) {
  const isPro = isActivePremium(subscription)
  const isGlow = isActiveGlow(subscription)
  const hasPaid = isPro || isGlow
  const daysRemaining = getDaysRemaining(subscription)
  const formattedExpiry = formatSubscriptionExpiry(subscription?.expires_at)

  const statusMeta = hasPaid ? (
    formattedExpiry ? (
      <>
        Berakhir <strong>{formattedExpiry}</strong>{' '}
        <span className="font-bold text-primary tabular-nums">({daysRemaining} hari tersisa)</span>
      </>
    ) : (
      <span className="font-bold text-primary">Akses Aktif</span>
    )
  ) : (
    <>
      Saldo: <strong className="tabular-nums">{coinBalanceValue} AI Credits</strong>
    </>
  )

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <PageHeader
        hideTitleOnMobile
        title="Kelola Paket & Akses"
        subtitle="Pilih paket akses 30 hari sesuai kebutuhan perawatan kulitmu. 100% prabayar, sekali bayar tanpa auto-debit."
        badge={
          <Badge variant="brand" size="sm" icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}>
            AKSES PRABAYAR
          </Badge>
        }
      />

      <Card size="sm" className="mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className={
                isPro
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold'
                  : isGlow
                    ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-foreground'
                    : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground'
              }
            >
              {isPro ? (
                <Crown className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : isGlow ? (
                <Zap className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                <span className="font-bold text-foreground">
                  {isPro ? 'Skincluv PRO Aktif' : isGlow ? 'Skincluv GLOW Aktif' : 'Tier Dasar Free Explorer'}
                </span>
                <span className="hidden text-muted-foreground sm:inline">•</span>
                <span className="hidden text-muted-foreground sm:inline">{statusMeta}</span>
              </div>
              <div className="text-xs text-muted-foreground sm:hidden">{statusMeta}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<Receipt className="h-3.5 w-3.5" aria-hidden="true" />}
              to="/profile/billing?tab=tagihan"
              className="flex-1 sm:flex-none"
            >
              Riwayat Tagihan
            </Button>
            <Button variant="ghost" size="sm" to="/profile/billing" className="flex-1 sm:flex-none">
              Info Paket Akses →
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <SkeletonCard height={360} />
          <SkeletonCard height={360} />
        </div>
      ) : error ? (
        <Alert variant="danger" title="Gagal memuat daftar paket" className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onRefetch}
            >
              Coba Lagi
            </Button>
          </div>
        </Alert>
      ) : tiers.length === 0 ? (
        <div className="mb-6">
          <PricingComingSoonState />
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {tiers.map((tier) => {
            const isTierPro = tier.slug === 'premium' || tier.slug === 'pro'
            const isTierGlow = tier.slug === 'glow'
            const priceText = `Rp ${tier.price_idr.toLocaleString('id-ID')}`

            let ctaButton = (
              <Button
                variant={isTierPro ? 'primary' : 'secondary'}
                size="md"
                block
                iconLeft={isTierPro ? <Crown className="h-4 w-4" aria-hidden="true" /> : undefined}
                onClick={() => onSelectPlan(tier.slug)}
                className="tabular-nums"
              >
                Pilih {formatTierDisplayName(tier.slug, tier.name)} ({priceText})
              </Button>
            )

            if (isPro && isTierPro) {
              ctaButton = (
                <Button
                  variant="primary"
                  size="md"
                  block
                  iconLeft={<Crown className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => onSelectPlan(tier.slug)}
                  className="tabular-nums"
                >
                  Perpanjang PRO ({priceText})
                </Button>
              )
            } else if (isPro && isTierGlow) {
              ctaButton = (
                <Button variant="secondary" size="md" block disabled>
                  Sudah Termasuk di PRO
                </Button>
              )
            } else if (isGlow && isTierGlow) {
              ctaButton = (
                <Button
                  variant="secondary"
                  size="md"
                  block
                  onClick={() => onSelectPlan(tier.slug)}
                  className="tabular-nums"
                >
                  Perpanjang GLOW ({priceText})
                </Button>
              )
            } else if (isGlow && isTierPro) {
              ctaButton = (
                <Button
                  variant="primary"
                  size="md"
                  block
                  iconLeft={<Crown className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => onSelectPlan(tier.slug)}
                  className="tabular-nums"
                >
                  Upgrade ke PRO ({priceText})
                </Button>
              )
            }

            return (
              <PricingTierCard
                key={tier.slug}
                tier={tier}
                variant="app"
                showDailyPrice={true}
                actionSlot={ctaButton}
              />
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            100% Prabayar 30 Hari • Tanpa auto-debit • Pembayaran resmi via Tripay (QRIS &amp; Virtual Account)
          </span>
        </div>
        <Link to="/faq" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pusat Bantuan &amp; FAQ Tagihan →</span>
        </Link>
      </div>
    </div>
  )
}
