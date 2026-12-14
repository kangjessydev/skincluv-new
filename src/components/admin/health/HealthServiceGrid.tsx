import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  CreditCard,
  Database,
  Globe,
  HardDrive,
  RefreshCw,
  Server,
  XCircle,
  Zap,
} from 'lucide-react'
import { formatServiceDetailsSummary } from './systemHealthService'
import type { HealthServiceId, ServiceDisplayStatus, ServiceHealthItem } from './types'

interface HealthServiceGridProps {
  services: ServiceHealthItem[]
  isDiagnosingAll: boolean
  onProbeService: (serviceId: HealthServiceId) => void
}

function renderStatusBadge(status: ServiceDisplayStatus) {
  switch (status) {
    case 'operational':
      return (
        <span className="cluv-badge is-success">
          <CheckCircle2 size={11} /> OPERASIONAL
        </span>
      )
    case 'degraded':
      return (
        <span className="cluv-badge is-warning">
          <AlertTriangle size={11} /> LAMBAT
        </span>
      )
    case 'unconfigured':
      return (
        <span className="cluv-badge is-warning">
          <AlertTriangle size={11} /> BELUM KONFIGURASI
        </span>
      )
    case 'down':
      return (
        <span className="cluv-badge is-danger">
          <XCircle size={11} /> GANGGUAN
        </span>
      )
    case 'testing':
      return (
        <span className="cluv-badge is-neutral">
          <RefreshCw size={11} className="cluv-animate-spin" /> MENGUJI...
        </span>
      )
  }
}

function renderCategoryIcon(category: ServiceHealthItem['category']) {
  switch (category) {
    case 'database':
      return <Database size={18} />
    case 'storage':
      return <HardDrive size={18} />
    case 'ai':
      return <Cpu size={18} />
    case 'search':
      return <Globe size={18} />
    case 'payment':
      return <CreditCard size={18} />
    default:
      return <Server size={18} />
  }
}

function getLatencyClass(latencyMs: number | null): string {
  if (latencyMs === null) return 'is-none'
  if (latencyMs < 300) return 'is-fast'
  if (latencyMs < 1000) return 'is-medium'
  return 'is-slow'
}

export function HealthServiceGrid({
  services,
  isDiagnosingAll,
  onProbeService,
}: HealthServiceGridProps) {
  return (
    <div className="ash-service-grid">
      {services.map((svc) => {
        const detailPills = formatServiceDetailsSummary(svc)
        return (
          <div key={svc.id} className="cluv-card ash-service-card">
            <div className="ash-service-card-header">
              <div className="ash-service-meta">
                <div className="ash-service-icon-box">{renderCategoryIcon(svc.category)}</div>
                <div>
                  <h3 className="ash-service-name">{svc.name}</h3>
                  <span className="ash-service-provider">
                    {svc.provider}
                    {svc.probeMode ? ` • ${svc.probeMode}` : ''}
                  </span>
                </div>
              </div>
              <div>{renderStatusBadge(svc.status)}</div>
            </div>

            <p className="ash-service-desc">{svc.description}</p>

            {svc.message && <div className="ash-service-message">{svc.message}</div>}

            {detailPills.length > 0 && (
              <div className="ash-detail-pills">
                {detailPills.map((pill) => (
                  <span key={pill} className="ash-detail-pill">
                    {pill}
                  </span>
                ))}
              </div>
            )}

            <div className="ash-endpoint-box">
              <span className="ash-endpoint-label">Endpoint:</span>
              <span className="ash-endpoint-val" title={svc.endpoint}>
                {svc.endpoint}
              </span>
            </div>

            <div className="ash-service-card-footer">
              <div className="ash-latency-indicator">
                <Zap size={14} className="ash-latency-icon" />
                <span className="ash-latency-label">Latensi:</span>
                <span
                  className={`ash-latency-val cluv-tabular-nums ${getLatencyClass(svc.latencyMs)}`}
                >
                  {svc.latencyMs !== null ? `${svc.latencyMs.toLocaleString('id-ID')} ms` : '-'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onProbeService(svc.id)}
                disabled={svc.status === 'testing' || isDiagnosingAll}
                className="cluv-btn is-outline is-sm ash-ping-btn"
                title={`Kirim probe mandiri ke ${svc.name}`}
                aria-label={`Uji ping ${svc.name}`}
              >
                <RefreshCw
                  size={12}
                  className={svc.status === 'testing' ? 'cluv-animate-spin' : ''}
                />
                <span>Uji Ping</span>
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
