// src/components/profile/ProfileQuotaMeter.tsx
// Komponen meter kuota Universal AI keyboard-accessible untuk kartu identitas profil.

import { cn } from '@/lib/utils'

interface ProfileQuotaMeterProps {
  isFree: boolean
  loading: boolean
  error: string | null
  isUnlimited: boolean
  hasQuotaData: boolean
  usedPercent: number
  remainingPercent: number
  expiryDateStr: string
  onOpenBilling: () => void
}

export function ProfileQuotaMeter({
  isFree,
  loading,
  error,
  isUnlimited,
  hasQuotaData,
  usedPercent,
  remainingPercent,
  expiryDateStr,
  onOpenBilling,
}: ProfileQuotaMeterProps) {
  let statusText = '—'
  if (isFree) {
    statusText = 'Gratis'
  } else if (loading) {
    statusText = 'Memuat...'
  } else if (error) {
    statusText = 'Gagal memuat'
  } else if (isUnlimited) {
    statusText = 'Tanpa Batas'
  } else if (hasQuotaData) {
    statusText = `${remainingPercent}% Tersisa`
  }

  const showBar = !isFree && !loading && !error && !isUnlimited && hasQuotaData
  const barWidth = showBar ? `${Math.max(usedPercent, 2)}%` : '0%'
  const barTone =
    usedPercent >= 90 ? 'bg-destructive' : usedPercent >= 75 ? 'bg-warning' : 'bg-primary'

  return (
    <button
      type="button"
      onClick={onOpenBilling}
      title="Klik untuk kelola kuota & tagihan"
      className="flex w-full flex-col gap-2 rounded-xl border border-border bg-muted/40 p-3 text-left transition-colors hover:border-brand-line hover:bg-brand-soft/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">Kuota Universal AI</span>
        <span className="font-bold text-primary tabular-nums">{statusText}</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300', barTone)}
          style={{ width: barWidth }}
        />
      </div>

      <div className="text-[11px] text-muted-foreground">
        Masa aktif: <strong className="text-foreground tabular-nums">{expiryDateStr}</strong>
      </div>
    </button>
  )
}
