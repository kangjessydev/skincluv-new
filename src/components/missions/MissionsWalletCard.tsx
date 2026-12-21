// src/components/missions/MissionsWalletCard.tsx
// Wallet summary card displaying AI Credits balance, earned total & daily progress (zero inline styles).

import { Calendar, Zap } from 'lucide-react'
import { Badge, Card } from '@/components/ui'

export interface MissionsWalletCardProps {
  currentBalanceDisplay: number
  readyCount: number
  totalEarned: number
  completedDailyCount: number
  totalDailyCount: number
  dailyPercent: number
}

export function MissionsWalletCard({
  currentBalanceDisplay,
  readyCount,
  totalEarned,
  completedDailyCount,
  totalDailyCount,
  dailyPercent,
}: MissionsWalletCardProps) {
  return (
    <Card variant="tinted" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-foreground">
            <Zap className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Total Saldo AI Credits</span>
          </span>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {currentBalanceDisplay.toLocaleString('id-ID')}
            </span>
            <span className="text-sm font-bold text-muted-foreground">Credits</span>
          </div>
        </div>

        {readyCount > 0 ? (
          <Badge
            variant="brand"
            dot
            pulse
            icon={<Zap className="h-3 w-3" aria-hidden="true" />}
            className="tabular-nums"
          >
            {readyCount} Siap Klaim
          </Badge>
        ) : (
          <Badge
            variant="secondary"
            size="sm"
            icon={<Calendar className="h-3 w-3" aria-hidden="true" />}
          >
            Reset 00:00 WIB
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-brand-line/70 pt-3.5">
        <div className="space-y-0.5">
          <span className="block text-xs text-muted-foreground">Total Diperoleh</span>
          <span className="block text-sm font-extrabold text-primary tabular-nums sm:text-base">
            +{totalEarned.toLocaleString('id-ID')} Credits
          </span>
        </div>

        <div className="space-y-0.5">
          <span className="block text-xs text-muted-foreground">Progres Misi Hari Ini</span>
          <span className="block text-sm font-extrabold text-foreground tabular-nums sm:text-base">
            {completedDailyCount} dari {totalDailyCount} ({dailyPercent}%)
          </span>
        </div>
      </div>
    </Card>
  )
}
