// src/components/profile/ProfileQuotaMeter.tsx
// Komponen meter kuota Universal AI keyboard-accessible untuk kartu identitas profil.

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
  const barTone = usedPercent >= 90 ? 'is-rose' : usedPercent >= 75 ? 'is-amber' : ''

  return (
    <button
      type="button"
      className="cluv-profile-quota-box"
      onClick={onOpenBilling}
      title="Klik untuk kelola kuota & tagihan"
    >
      <div className="cluv-profile-quota-header">
        <span className="cluv-profile-quota-title">Kuota Universal AI</span>
        <span className="cluv-profile-quota-val cluv-tabular-nums">{statusText}</span>
      </div>

      <div className="cluv-progress-track">
        <div className={`cluv-progress-bar ${barTone}`} style={{ width: barWidth }} />
      </div>

      <div className="cluv-profile-quota-meta">
        Masa aktif: <strong className="cluv-tabular-nums">{expiryDateStr}</strong>
      </div>
    </button>
  )
}
