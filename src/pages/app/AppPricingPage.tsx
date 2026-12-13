// src/pages/app/AppPricingPage.tsx
// Authenticated /paket page driven strictly by live subscription_tiers DB data (Invariants 15, 18, 23).

import { Link, useNavigate } from 'react-router-dom'
import { Crown, HelpCircle, Receipt, RefreshCw, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getDaysRemaining, isActiveGlow, isActivePremium } from '@/utils/subscriptionHelpers'
import { useSubscriptionTiers, formatTierDisplayName } from '@/hooks/useSubscriptionTiers'
import { PricingTierCard } from '@/components/billing/PricingTierCard'
import { Alert, Button, SkeletonCard } from '@/components/ui'

function formatSubscriptionExpiry(expiresAt?: string | null): string | null {
  if (!expiresAt) return null
  const d = new Date(expiresAt)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AppPricingPage() {
  const navigate = useNavigate()
  const { subscription, coinBalance } = useAuthStore()
  const { tiers, loading, error, refetch } = useSubscriptionTiers({ paidOnly: true })

  const isPro = isActivePremium(subscription)
  const isGlow = isActiveGlow(subscription)
  const hasPaid = isPro || isGlow
  const daysRemaining = getDaysRemaining(subscription)
  const formattedExpiry = formatSubscriptionExpiry(subscription?.expires_at)

  const handleSelectPlan = (planSlug: string) => {
    navigate(`/checkout?plan=${encodeURIComponent(planSlug)}`)
  }

  const statusMeta = hasPaid ? (
    formattedExpiry ? (
      <>
        Berakhir <strong>{formattedExpiry}</strong>{' '}
        <span className="cluv-text-teal cluv-font-bold cluv-tabular-nums">
          ({daysRemaining} hari tersisa)
        </span>
      </>
    ) : (
      <span className="cluv-text-teal cluv-font-bold">Akses Aktif</span>
    )
  ) : (
    <>
      Saldo: <strong className="cluv-tabular-nums">{coinBalance?.balance ?? 0} AI Credits</strong>
    </>
  )

  return (
    <div className="cluv-canvas-grid cluv-animate-fade">
      <header className="cluv-mb-5">
        <div className="cluv-badge is-teal is-sm cluv-mb-2">
          <Crown size={13} />
          <span>AKSES PRABAYAR</span>
        </div>
        <h1 className="cluv-title-section cluv-m-0">Kelola Paket &amp; Akses</h1>
        <p className="cluv-subtitle cluv-mt-1">
          Pilih paket akses 30 hari sesuai kebutuhan perawatan kulitmu. 100% prabayar, sekali bayar
          tanpa auto-debit.
        </p>
      </header>

      <div className="cluv-card is-compact cluv-mb-6">
        <div className="cluv-flex-responsive cluv-gap-3">
          <div className="cluv-flex-row cluv-items-center cluv-gap-3">
            <div
              className={`cluv-card-icon-wrap is-sm ${
                isPro ? 'is-gold' : isGlow ? 'is-teal' : 'is-slate'
              }`}
            >
              {isPro ? <Crown size={18} /> : isGlow ? <Zap size={18} /> : <Sparkles size={18} />}
            </div>
            <div className="cluv-flex-col cluv-gap-0.5">
              <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                <span className="cluv-caption cluv-font-bold cluv-text-dark">
                  {isPro
                    ? 'Skincluv PRO Aktif'
                    : isGlow
                    ? 'Skincluv GLOW Aktif'
                    : 'Tier Dasar Free Explorer'}
                </span>
                <span className="cluv-caption cluv-text-muted cluv-hide-mobile">•</span>
                <span className="cluv-caption cluv-text-muted cluv-hide-mobile">{statusMeta}</span>
              </div>
              <div className="cluv-micro cluv-text-muted cluv-hide-desktop">{statusMeta}</div>
            </div>
          </div>

          <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-w-full-mobile">
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<Receipt size={14} />}
              to="/transactions"
              className="cluv-flex-1-mobile"
            >
              Riwayat Tagihan
            </Button>
            <Button
              variant="ghost"
              size="sm"
              to="/profile/billing"
              className="cluv-flex-1-mobile"
            >
              Info Paket Akses →
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="cluv-grid cols-2 cluv-gap-6 cluv-mb-6">
          <SkeletonCard height={360} />
          <SkeletonCard height={360} />
        </div>
      ) : error ? (
        <Alert variant="danger" title="Gagal memuat daftar paket" className="cluv-mb-6">
          <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-flex-wrap cluv-gap-2">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<RefreshCw size={14} />}
              onClick={() => void refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </Alert>
      ) : (
        <div className="cluv-grid cols-2 cluv-gap-6 cluv-mb-6">
          {tiers.map((tier) => {
            const isTierPro = tier.slug === 'premium' || tier.slug === 'pro'
            const isTierGlow = tier.slug === 'glow'
            const priceText = `Rp ${tier.price_idr.toLocaleString('id-ID')}`

            let ctaButton = (
              <Button
                variant={isTierPro ? 'primary' : 'secondary'}
                size="md"
                block
                iconLeft={isTierPro ? <Crown size={15} /> : undefined}
                onClick={() => handleSelectPlan(tier.slug)}
                className="cluv-tabular-nums"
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
                  iconLeft={<Crown size={15} />}
                  onClick={() => handleSelectPlan(tier.slug)}
                  className="cluv-tabular-nums"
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
                  onClick={() => handleSelectPlan(tier.slug)}
                  className="cluv-tabular-nums"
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
                  iconLeft={<Crown size={15} />}
                  onClick={() => handleSelectPlan(tier.slug)}
                  className="cluv-tabular-nums"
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

      <div className="cluv-flex-between cluv-items-center cluv-flex-wrap cluv-gap-3 cluv-pt-2 cluv-pb-4">
        <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-micro cluv-text-muted">
          <ShieldCheck size={16} className="cluv-text-teal cluv-flex-shrink-0" />
          <span>
            100% Prabayar 30 Hari • Tanpa auto-debit • Pembayaran resmi via Tripay (QRIS &amp;
            Virtual Account)
          </span>
        </div>

        <Link to="/faq" className="cluv-micro cluv-link cluv-flex-row cluv-items-center cluv-gap-1">
          <HelpCircle size={14} />
          <span>Pusat Bantuan &amp; FAQ Tagihan →</span>
        </Link>
      </div>
    </div>
  )
}
