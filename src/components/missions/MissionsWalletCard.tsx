// src/components/missions/MissionsWalletCard.tsx
// Cluv wallet summary card displaying AI Credits balance, earned total & daily progress (zero inline styles).

import { Calendar, Zap } from 'lucide-react'
import { Badge } from '@/components/ui'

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
    <div className="cluv-bento-wallet is-compact cluv-mb-4">
      <div className="cluv-bento-wallet-top">
        <div className="cluv-bento-wallet-balance-wrap">
          <span className="cluv-bento-wallet-tag">
            <Zap size={13} className="cluv-text-gold" />
            <span>TOTAL SALDO AI CREDITS</span>
          </span>
          <div className="cluv-bento-wallet-val cluv-tabular-nums">
            <span>{currentBalanceDisplay.toLocaleString('id-ID')}</span>
            <span className="cluv-bento-wallet-unit">Credits</span>
          </div>
        </div>

        {readyCount > 0 ? (
          <Badge variant="teal" dot pulse icon={<Zap size={12} />} className="cluv-tabular-nums">
            {readyCount} Siap Klaim
          </Badge>
        ) : (
          <Badge variant="slate" size="sm" icon={<Calendar size={12} />}>
            Reset 00:00 WIB
          </Badge>
        )}
      </div>

      <div className="cluv-bento-wallet-stats">
        <div className="cluv-bento-wallet-stat-item">
          <span className="cluv-bento-wallet-stat-label">Total Diperoleh</span>
          <span className="cluv-bento-wallet-stat-val is-income cluv-tabular-nums">
            +{totalEarned.toLocaleString('id-ID')} Credits
          </span>
        </div>

        <div className="cluv-bento-wallet-stat-item">
          <span className="cluv-bento-wallet-stat-label">Progres Misi Hari Ini</span>
          <span className="cluv-bento-wallet-stat-val cluv-text-teal cluv-tabular-nums">
            {completedDailyCount} dari {totalDailyCount} ({dailyPercent}%)
          </span>
        </div>
      </div>
    </div>
  )
}
