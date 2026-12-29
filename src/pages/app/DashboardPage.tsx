// src/pages/app/DashboardPage.tsx
// 3-Layer Mobile-First Home `/dashboard`: Summary Card, 2x2 Quick Menu Grid, Contextual Store Card.

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Clock,
  Crown,
  FileSearch,
  FlaskConical,
  Receipt,
  Sparkles,
  Store,
  Wand2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { fetchOwnerBrandWidget } from '@/lib/brandWidgetApi'
import type { BrandWidget } from '@/types/database'
import {
  canManageBrandWidget,
  getDaysRemaining,
  getSubscriptionBadgeMeta,
  hasPaidAiQuota,
} from '@/utils/subscriptionHelpers'
import { cn } from '@/lib/utils'
import { Badge, buttonVariants, Card, Skeleton } from '@/components/ui'
import { DashboardContextualCard } from '@/components/dashboard/DashboardContextualCard'

const MENU_SHORTCUTS = [
  {
    to: '/#alat-gratis',
    title: 'Cek Skrip Aman',
    desc: 'Cek naskah LIVE & caption sebelum tayang',
    icon: FileSearch,
    toneClass: 'bg-brand-soft text-primary',
  },
  {
    to: '/?tab=inci#alat-gratis',
    title: 'Cek Bentrok Bahan',
    desc: 'Cek kombinasi bahan aktif & batas BPOM',
    icon: FlaskConical,
    toneClass: 'bg-info-soft text-info',
  },
  {
    to: '/dashboard/toko',
    title: 'Link Konsultasi Toko',
    desc: 'Atur katalog & QR untuk bio IG dan WA CS',
    icon: Store,
    toneClass: 'bg-gold-soft text-gold',
  },
  {
    to: '/profile/billing',
    title: 'Paket & Tagihan',
    desc: 'Cek masa aktif paket & riwayat bayar',
    icon: Receipt,
    toneClass: 'bg-secondary text-foreground',
  },
] as const

export default function DashboardPage() {
  const { user, profile, subscription, isAdmin } = useAuthStore()
  const [showExpiryBanner, setShowExpiryBanner] = useState(true)
  const [storeInfo, setStoreInfo] = useState<{ widget: BrandWidget | null; count: number } | null>(null)
  const [storeLoading, setStoreLoading] = useState(true)

  const quota = useUniversalQuotaUsage({
    userId: profile?.id ?? user?.id,
    subscription,
  })

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setStoreLoading(false)
      return
    }
    setStoreLoading(true)
    void fetchOwnerBrandWidget(user.id)
      .then((res) => {
        if (active) setStoreInfo({ widget: res.widget, count: res.products.length })
      })
      .catch(() => {
        if (active) setStoreInfo({ widget: null, count: 0 })
      })
      .finally(() => {
        if (active) setStoreLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.id])

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'Kak'
  const planBadge = getSubscriptionBadgeMeta(subscription)
  const hasPaidTier = hasPaidAiQuota(subscription)
  const isBrandSuite = canManageBrandWidget(subscription, isAdmin)
  const daysRemaining = getDaysRemaining(subscription)
  const showExpiryAlert = showExpiryBanner && hasPaidTier && daysRemaining > 0 && daysRemaining <= 3
  const formattedExpiry = subscription?.expires_at
    ? new Date(subscription.expires_at).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
      })
    : 'segera'
  const planLabel = planBadge.shortLabel === 'Free' ? 'Gratis' : planBadge.shortLabel

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 pt-4 pb-6 lg:space-y-5 lg:px-8 lg:py-8">
      {showExpiryAlert && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-gold-line bg-gold-soft p-4 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            {daysRemaining === 1 ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            )}
            <div>
              <p className="font-bold text-foreground">
                Masa aktif {planBadge.fullLabel} segera berakhir
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Tersisa <strong className="tabular-nums">{daysRemaining} hari</strong> (
                {formattedExpiry}). Perpanjang supaya semua fitur tetap aktif tanpa jeda.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link to="/paket" className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}>
              Perpanjang
            </Link>
            <button
              type="button"
              onClick={() => setShowExpiryBanner(false)}
              aria-label="Tutup peringatan masa aktif"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-card/80 hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Lapis 1: Kartu Ringkasan Singkat */}
      <Card className="space-y-3 border-brand-line/70 bg-gradient-to-br from-brand-soft/60 via-card to-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Siap ngonten &amp; jualan hari ini?</p>
            <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Halo, {firstName}!
            </h1>
          </div>

          <Link
            to="/paket"
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge
              variant={planBadge.isHighlight ? 'gold' : planBadge.isPaid ? 'brand' : 'secondary'}
              size="sm"
              icon={
                planBadge.tier === 'brand_suite' ? (
                  <Store className="h-3 w-3" aria-hidden="true" />
                ) : planBadge.isPaid ? (
                  <Crown className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                )
              }
            >
              Paket {planLabel}
            </Badge>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3.5 py-2.5">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm">
            <Wand2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Tulis Ulang Aman (AI)</span>
          </span>
          {quota.loading ? (
            <Skeleton className="h-4 w-28" />
          ) : quota.hasQuotaData ? (
            <span className="text-xs font-bold text-primary tabular-nums sm:text-sm">
              {quota.remainingCount}/{quota.limitCount} tersisa bulan ini
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      </Card>

      {/* Lapis 2: Katalog Menu Utama (Grid 2x2) */}
      <section aria-label="Menu Utama" className="grid grid-cols-2 gap-3 sm:gap-4">
        {MENU_SHORTCUTS.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-brand-line hover:bg-brand-soft/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  item.toneClass
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold leading-snug text-foreground group-hover:text-primary sm:text-base">
                  {item.title}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            </Link>
          )
        })}
      </section>

      {/* Lapis 3: Kartu Kontekstual Bawah */}
      <DashboardContextualCard
        loading={storeLoading}
        isBrandSuite={isBrandSuite}
        ownedWidget={storeInfo?.widget ?? null}
        productCount={storeInfo?.count ?? 0}
      />
    </div>
  )
}
