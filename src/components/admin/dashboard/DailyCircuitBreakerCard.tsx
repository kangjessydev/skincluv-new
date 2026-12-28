import { useEffect, useState } from 'react'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { Badge, Card, Skeleton } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  fetchDailyCircuitBreakerStatus,
  type DailyBreakerEvaluation,
} from './dailyCircuitBreakerService'

interface DailyCircuitBreakerCardProps {
  refreshToken?: number | string | null
  compact?: boolean
}

export function DailyCircuitBreakerCard({
  refreshToken,
  compact = false,
}: DailyCircuitBreakerCardProps) {
  const [status, setStatus] = useState<DailyBreakerEvaluation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setErrorMsg(null)
    fetchDailyCircuitBreakerStatus()
      .then((res) => {
        if (active) setStatus(res)
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat status circuit breaker.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshToken])

  const badgeVariant =
    status?.level === 'locked' ? 'rose' : status?.level === 'warning' ? 'gold' : 'teal'
  const barColorClass =
    status?.level === 'locked'
      ? 'bg-destructive'
      : status?.level === 'warning'
        ? 'bg-gold'
        : 'bg-primary'
  const IconComp = status?.level === 'safe' || !status ? ShieldCheck : ShieldAlert

  return (
    <Card size={compact ? 'sm' : 'md'} className="h-full" aria-label="Circuit Breaker AI Hari Ini">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
              status?.level === 'locked'
                ? 'border-destructive/30 bg-danger-soft text-destructive'
                : status?.level === 'warning'
                  ? 'border-gold-line bg-gold-soft text-gold'
                  : 'border-brand-line/70 bg-brand-soft text-primary'
            )}
          >
            <IconComp className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground">Circuit Breaker AI Hari Ini</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Seluruh status log sejak 00:00 WIB (selaras batas global Edge Function).
            </p>
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-6 w-20 rounded-full" />
        ) : status ? (
          <Badge size="sm" variant={badgeVariant} className="w-fit shrink-0">
            {status.label}
          </Badge>
        ) : null}
      </div>

      {errorMsg ? (
        <p className="mt-3 text-xs text-destructive">{errorMsg}</p>
      ) : isLoading || !status ? (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">Pengeluaran Hari Ini</span>
              <span className="font-bold text-foreground tabular-nums">
                ${status.spentUsdToday.toFixed(4)} / ${status.dailySpendCapUsd.toFixed(2)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                aria-label={`Pemakaian biaya harian ${status.spendPercent}%`}
                className={cn('h-full rounded-full transition-[width] duration-300', barColorClass)}
                style={{ width: `${Math.min(100, Math.max(0, status.spendPercent))}%` }}
              />
            </div>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              {status.spendPercent}% dari batas harian
              {status.reason === 'spend_cap_exceeded' ? ' · Panggilan AI ditahan sementara' : ''}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">Jumlah Permintaan</span>
              <span className="font-bold text-foreground tabular-nums">
                {status.requestCountToday.toLocaleString('id-ID')} /{' '}
                {status.dailyRequestCap.toLocaleString('id-ID')} req
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                aria-label={`Pemakaian permintaan harian ${status.requestPercent}%`}
                className={cn('h-full rounded-full transition-[width] duration-300', barColorClass)}
                style={{ width: `${Math.min(100, Math.max(0, status.requestPercent))}%` }}
              />
            </div>
            <span className="block text-[11px] text-muted-foreground tabular-nums">
              {status.requestPercent}% dari batas {status.dailyRequestCap} req/hari
              {status.reason === 'request_cap_exceeded' ? ' · Permintaan AI ditahan sementara' : ''}
            </span>
          </div>
        </div>
      )}
    </Card>
  )
}
