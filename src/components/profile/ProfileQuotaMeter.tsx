// src/components/profile/ProfileQuotaMeter.tsx
// Komponen meter kuota Tulis Ulang Aman (AI) bulanan keyboard-accessible untuk kartu identitas profil.

import { cn } from '@/lib/utils'

interface ProfileQuotaMeterProps {
  loading: boolean
  error: string | null
  hasQuotaData: boolean
  usedCount: number
  limitCount: number
  remainingCount: number
  usedPercent: number
  expiryDateStr: string
  onOpenBilling: () => void
}

export function ProfileQuotaMeter({
  loading,
  error,
  hasQuotaData,
  usedCount,
  limitCount,
  remainingCount,
  usedPercent,
  expiryDateStr,
  onOpenBilling,
}: ProfileQuotaMeterProps) {
  let statusText = '—'
  if (loading) {
    statusText = 'Memuat...'
  } else if (error) {
    statusText = 'Gagal memuat'
  } else if (hasQuotaData) {
    statusText = `Sisa ${remainingCount}/${limitCount} bln ini`
  }

  const showBar = !loading && !error && hasQuotaData && limitCount > 0
  const barWidth = showBar ? `${usedCount > 0 ? Math.max(usedPercent, 4) : 0}%` : '0%'
  const barTone =
    usedPercent >= 90 ? 'bg-destructive' : usedPercent >= 75 ? 'bg-warning' : 'bg-primary'

  return (
    <button
      type="button"
      onClick={onOpenBilling}
      title="Klik untuk kelola paket & tagihan"
      className="flex w-full cursor-pointer flex-col gap-2 rounded-xl border border-border bg-muted/40 p-3 text-left transition-colors hover:border-brand-line hover:bg-brand-soft/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">Tulis Ulang Aman (AI)</span>
        <span className="font-bold text-primary tabular-nums">{statusText}</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300', barTone)}
          style={{ width: barWidth }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Masa aktif: <strong className="text-foreground tabular-nums">{expiryDateStr}</strong>
        </span>
        {showBar && (
          <span className="tabular-nums">
            Terpakai {usedCount}x
          </span>
        )}
      </div>
    </button>
  )
}
