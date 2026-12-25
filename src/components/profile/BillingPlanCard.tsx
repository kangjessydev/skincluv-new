// src/components/profile/BillingPlanCard.tsx
// Kartu status paket akses & kuota Universal AI (0 inline styles statis, 0 limit hardcoded).

import { Activity, Crown, Zap } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'

interface BillingPlanCardProps {
  isPro: boolean
  isGlow: boolean
  isFree: boolean
  tierLabel: string
  loading: boolean
  error: string | null
  isUnlimited: boolean
  hasQuotaData: boolean
  usedPercent: number
  remainingPercent: number
  expiryDateStr: string
  onRetry: () => void
}

export function BillingPlanCard({
  isPro,
  isGlow,
  isFree,
  tierLabel,
  loading,
  error,
  isUnlimited,
  hasQuotaData,
  usedPercent,
  remainingPercent,
  expiryDateStr,
  onRetry,
}: BillingPlanCardProps) {
  const showBar = !isFree && !loading && !error && !isUnlimited && hasQuotaData
  const barWidth = showBar ? `${Math.max(usedPercent, 3)}%` : '0%'
  const barTone =
    usedPercent >= 90
      ? 'bg-destructive'
      : usedPercent >= 75
        ? 'bg-warning'
        : isPro
          ? 'bg-gold'
          : 'bg-primary'

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              isPro
                ? 'border-gold-line bg-gold-soft text-gold'
                : isGlow
                  ? 'border-brand-line bg-brand-soft text-primary'
                  : 'border-border bg-secondary text-muted-foreground'
            )}
          >
            {isPro ? (
              <Crown className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <Zap className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold text-foreground">{tierLabel}</span>
            <Badge variant={isPro ? 'gold' : 'brand'} size="sm" className="w-fit">
              {isPro || isGlow ? 'Aktif' : 'Standar'}
            </Badge>
          </div>
        </div>

        <Button variant="outline" size="sm" to="/paket">
          {isFree ? 'Lihat Paket Akses' : 'Kelola / Upgrade Paket'}
        </Button>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Activity
              className={cn(
                'h-3.5 w-3.5',
                isPro ? 'text-gold' : isGlow ? 'text-primary' : 'text-muted-foreground'
              )}
              aria-hidden="true"
            />
            <span>Kuota Universal AI Bulan Ini</span>
          </span>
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

          {isFree ? (
            <span className="text-muted-foreground">Akses Dasar &amp; Rewrite 3x/bln</span>
          ) : loading ? (
            <span className="text-muted-foreground">Memuat kuota...</span>
          ) : error ? (
            <span className="font-semibold text-destructive">Gagal memuat kuota</span>
          ) : isUnlimited ? (
            <span className={cn('font-bold tabular-nums', isPro ? 'text-gold' : 'text-primary')}>
              Tanpa Batas
            </span>
          ) : hasQuotaData ? (
            <span className={cn('font-bold tabular-nums', isPro ? 'text-gold' : 'text-primary')}>
              {remainingPercent}% Tersisa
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
