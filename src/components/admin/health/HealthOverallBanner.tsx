import { AlertTriangle, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import type { ServiceDisplayStatus } from './types'

interface HealthOverallBannerProps {
  overallStatus: {
    status: ServiceDisplayStatus
    label: string
    desc: string
  }
  lastCheckedAt: string | null
}

export function HealthOverallBanner({ overallStatus, lastCheckedAt }: HealthOverallBannerProps) {
  return (
    <div className={`ash-status-banner is-${overallStatus.status}`}>
      <div className="ash-banner-left">
        {overallStatus.status === 'operational' && (
          <CheckCircle2 size={24} className="ash-banner-icon" />
        )}
        {(overallStatus.status === 'degraded' || overallStatus.status === 'unconfigured') && (
          <AlertTriangle size={24} className="ash-banner-icon" />
        )}
        {overallStatus.status === 'down' && <XCircle size={24} className="ash-banner-icon" />}
        {overallStatus.status === 'testing' && (
          <RefreshCw size={24} className="cluv-animate-spin ash-banner-icon" />
        )}
        <div>
          <h2 className="ash-banner-heading">{overallStatus.label}</h2>
          <p className="ash-banner-desc">{overallStatus.desc}</p>
        </div>
      </div>

      <div className="ash-banner-right">
        <span className="ash-banner-last-checked cluv-tabular-nums">
          <Clock size={13} />
          <span>
            Diperbarui: {lastCheckedAt ? formatWibBriefDate(lastCheckedAt) : 'Belum diperiksa'}
          </span>
        </span>
      </div>
    </div>
  )
}
