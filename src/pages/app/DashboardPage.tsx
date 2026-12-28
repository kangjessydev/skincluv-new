import { useState } from 'react'
import { AlertTriangle, Clock, Crown, FileSearch, Store, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
  getDaysRemaining,
  getSubscriptionBadgeMeta,
  hasPaidAiQuota,
} from '@/utils/subscriptionHelpers'
import { cn } from '@/lib/utils'
import { Badge, Button, buttonVariants } from '@/components/ui'
import { BrandWidgetManagerPanel } from '@/components/dashboard/BrandWidgetManagerPanel'

export default function DashboardPage() {
  const { subscription } = useAuthStore()
  const [showExpiryBanner, setShowExpiryBanner] = useState(true)

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const planBadge = getSubscriptionBadgeMeta(subscription)
  const hasPaidTier = hasPaidAiQuota(subscription)
  const daysRemaining = getDaysRemaining(subscription)
  const showExpiryAlert = showExpiryBanner && hasPaidTier && daysRemaining > 0 && daysRemaining <= 3
  const formattedExpiry = subscription?.expires_at
    ? new Date(subscription.expires_at).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
      })
    : 'segera'

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-6 lg:space-y-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="hidden lg:block">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
            Workspace Brand &amp; Kreator
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{todayFormatted}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            to="/"
            iconLeft={<FileSearch className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Cek Skrip &amp; Bahan INCI
          </Button>
          <Button
            variant="outline"
            size="sm"
            to="/w/demo-glowlab"
            iconLeft={<Store className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Demo Widget
          </Button>
          <Button
            variant="ghost"
            size="sm"
            to="/paket"
            iconLeft={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            <span>Paket:</span>
            <Badge
              variant={planBadge.isHighlight ? 'gold' : planBadge.isPaid ? 'brand' : 'secondary'}
              size="sm"
            >
              {planBadge.shortLabel}
            </Badge>
          </Button>
        </div>
      </header>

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
                Masa Aktif {planBadge.fullLabel} Segera Berakhir
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Paket kamu tersisa <strong className="tabular-nums">{daysRemaining} hari</strong> (
                {formattedExpiry}). Perpanjang agar fitur tetap aktif tanpa jeda.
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

      <BrandWidgetManagerPanel />
    </div>
  )
}
