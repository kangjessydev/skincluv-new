// src/components/profile/BillingPlanCard.tsx
// Kartu status paket aktif (Comply / Brand Suite / Free) & kuota Tulis Ulang Aman (AI) bulanan.

import { Crown, Sparkles, Store, Wand2 } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { SubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'

interface BillingPlanCardProps {
  planMeta: SubscriptionBadgeMeta
  loading: boolean
  error: string | null
  hasQuotaData: boolean
  usedCount: number
  limitCount: number
  remainingCount: number
  usedPercent: number
  expiryDateStr: string
  onRetry: () => void
}

export function BillingPlanCard({
  planMeta,
  loading,
  error,
  hasQuotaData,
  usedCount,
  limitCount,
  remainingCount,
  usedPercent,
  expiryDateStr,
  onRetry,
}: BillingPlanCardProps) {
  const showBar = !loading && !error && hasQuotaData && limitCount > 0
  const barWidth = showBar ? `${usedCount > 0 ? Math.max(usedPercent, 4) : 0}%` : '0%'
  const barTone =
    usedPercent >= 90
      ? 'bg-destructive'
      : usedPercent >= 75
        ? 'bg-warning'
        : planMeta.isHighlight
          ? 'bg-gold'
          : 'bg-primary'

  const PlanIcon =
    planMeta.tier === 'brand_suite'
      ? Store
      : planMeta.isPaid
        ? Crown
        : Sparkles

  const badgeVariant = planMeta.isHighlight ? 'gold' : planMeta.isPaid ? 'brand' : 'secondary'

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              planMeta.isHighlight
                ? 'border-gold-line bg-gold-soft text-gold'
                : planMeta.isPaid
                  ? 'border-brand-line bg-brand-soft text-primary'
                  : 'border-border bg-secondary text-muted-foreground'
            )}
          >
            <PlanIcon className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold text-foreground">{planMeta.fullLabel}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={badgeVariant} size="sm" className="w-fit">
                {planMeta.shortLabel} · {planMeta.statusLabel}
              </Badge>
              {planMeta.tier === 'brand_suite' && (
                <Badge variant="secondary" size="sm" className="w-fit tabular-nums">
                  Widget Maks {planMeta.maxWidgetSkus} SKU
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Button variant="outline" size="sm" to="/paket">
          {planMeta.isPaid ? 'Kelola / Upgrade Paket' : 'Lihat Paket Akses'}
        </Button>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Wand2
              className={cn(
                'h-3.5 w-3.5',
                planMeta.isHighlight
                  ? 'text-gold'
                  : planMeta.isPaid
                    ? 'text-primary'
                    : 'text-muted-foreground'
              )}
              aria-hidden="true"
            />
            <span>Kuota Tulis Ulang Aman (AI) Bulan Ini</span>
          </span>
          {showBar && (
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              {usedCount} / {limitCount} terpakai
            </span>
          )}
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className={cn('h-full rounded-full transition-[width] duration-300', barTone)}
            style={{ width: barWidth }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <span className="text-muted-foreground">
            Masa aktif paket: <strong className="text-foreground tabular-nums">{expiryDateStr}</strong>
          </span>

          {loading ? (
            <span className="text-muted-foreground">Memuat kuota...</span>
          ) : error ? (
            <span className="font-semibold text-destructive">Gagal memuat kuota</span>
          ) : hasQuotaData ? (
            <span
              className={cn(
                'font-bold tabular-nums',
                planMeta.isHighlight ? 'text-gold' : 'text-primary'
              )}
            >
              Sisa {remainingCount}x bulan ini
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
      </div>

      {error && (
        <Alert
          variant="danger"
          compact
          action={
            <Button variant="outline" size="sm" onClick={onRetry}>
              Coba Lagi
            </Button>
          }
        >
          {error}
        </Alert>
      )}
    </Card>
  )
}
