// src/components/profile/BillingPlanCard.tsx
// Kartu status paket akses & kuota Universal AI (0 inline styles statis, 0 limit hardcoded).

import { Activity, Crown, Zap } from 'lucide-react'
import { Alert, Button } from '@/components/ui'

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
      ? 'is-rose'
      : usedPercent >= 75
        ? 'is-amber'
        : isPro
          ? 'is-gold'
          : ''

  return (
    <div className="cluv-card cluv-flex-col cluv-gap-4">
      <div className="cluv-flex-between cluv-items-center cluv-gap-3 cluv-flex-wrap">
        <div className="cluv-flex-row cluv-items-center cluv-gap-3">
          <div
            className={`cluv-card-icon-wrap is-sm ${isPro ? 'is-gold' : isGlow ? 'is-teal' : ''}`}
          >
            {isPro ? <Crown size={16} /> : <Zap size={16} />}
          </div>
          <div className="cluv-flex-col cluv-gap-1">
            <span className="cluv-title-card is-sm cluv-m-0">{tierLabel}</span>
            <span className="cluv-badge is-sm is-teal cluv-self-start">
              {isPro || isGlow ? 'Aktif' : 'Standar'}
            </span>
          </div>
        </div>

        <Button variant="outline" size="sm" to="/paket">
          {isFree ? 'Lihat Paket Akses' : 'Kelola / Upgrade Paket'}
        </Button>
      </div>

      <div className="cluv-flex-col cluv-gap-2 cluv-pt-2">
        <div className="cluv-flex-between cluv-items-center">
          <span className="cluv-caption cluv-font-bold cluv-flex-row cluv-items-center cluv-gap-1.5">
            <Activity
              size={14}
              className={isPro ? 'cluv-text-gold' : isGlow ? 'cluv-text-teal' : 'cluv-text-muted'}
            />
            <span>Kuota Universal AI Bulan Ini</span>
          </span>
        </div>

        <div className="cluv-progress-track">
          <div className={`cluv-progress-bar ${barTone}`} style={{ width: barWidth }} />
        </div>

        <div className="cluv-flex-between cluv-items-center cluv-mt-1 cluv-gap-2">
          <span className="cluv-micro cluv-text-muted">
            Masa aktif paket: <strong className="cluv-tabular-nums">{expiryDateStr}</strong>
          </span>

          {isFree ? (
            <span className="cluv-micro cluv-text-muted">Gratis via Credits Misi</span>
          ) : loading ? (
            <span className="cluv-micro cluv-text-muted">Memuat kuota...</span>
          ) : error ? (
            <span className="cluv-micro cluv-text-danger">Gagal memuat kuota</span>
          ) : isUnlimited ? (
            <span
              className={`cluv-micro cluv-font-bold cluv-tabular-nums ${
                isPro ? 'cluv-text-gold' : 'cluv-text-teal'
              }`}
            >
              Tanpa Batas
            </span>
          ) : hasQuotaData ? (
            <span
              className={`cluv-micro cluv-font-bold cluv-tabular-nums ${
                isPro ? 'cluv-text-gold' : 'cluv-text-teal'
              }`}
            >
              {remainingPercent}% Tersisa
            </span>
          ) : (
            <span className="cluv-micro cluv-text-muted">—</span>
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
    </div>
  )
}
