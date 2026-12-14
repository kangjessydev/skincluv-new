import { AlertCircle, Download, RefreshCw, Server } from 'lucide-react'
import { HealthDiagnosticStream } from '@/components/admin/health/HealthDiagnosticStream'
import { HealthOverallBanner } from '@/components/admin/health/HealthOverallBanner'
import { HealthServiceGrid } from '@/components/admin/health/HealthServiceGrid'
import { HealthTelemetryGrid } from '@/components/admin/health/HealthTelemetryGrid'
import { useAdminSystemHealth } from '@/hooks/useAdminSystemHealth'
import '@/styles/admin-system-health.css'

export default function AdminSystemHealthPage() {
  const {
    services,
    telemetry,
    lastCheckedAt,
    isDiagnosingAll,
    errorMessage,
    diagnosticHistory,
    overallStatus,
    runDiagnosticForService,
    runAllDiagnostics,
    handleExportReport,
  } = useAdminSystemHealth()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap">
              <Server size={22} />
            </div>
            <h1 className="admin-page-title">Status Layanan &amp; Kesehatan Sistem</h1>
          </div>
          <p className="admin-page-subtitle">
            Probe konektivitas server-side dan telemetri 24 jam via Edge Function{' '}
            <code>admin-system-health</code> (Supabase PostgreSQL, Cloud Storage, Gemini AI, Tavily
            Search, Tripay Gateway).
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            onClick={handleExportReport}
            className="cluv-btn is-outline is-sm"
            title="Unduh laporan status diagnostik format JSON"
          >
            <Download size={14} />
            <span>Ekspor Laporan</span>
          </button>
          <button
            type="button"
            onClick={() => void runAllDiagnostics()}
            disabled={isDiagnosingAll}
            className="cluv-btn is-primary is-sm"
          >
            <RefreshCw size={14} className={isDiagnosingAll ? 'cluv-animate-spin' : ''} />
            <span>Uji Semua Layanan</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="cluv-alert is-danger ash-error-alert">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <HealthOverallBanner overallStatus={overallStatus} lastCheckedAt={lastCheckedAt} />

      <HealthTelemetryGrid telemetry={telemetry} />

      <HealthServiceGrid
        services={services}
        isDiagnosingAll={isDiagnosingAll}
        onProbeService={(serviceId) => void runDiagnosticForService(serviceId)}
      />

      <HealthDiagnosticStream entries={diagnosticHistory} />
    </div>
  )
}
