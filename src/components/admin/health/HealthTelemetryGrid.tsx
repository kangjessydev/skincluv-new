import { CheckCircle2, Clock, Cpu, CreditCard } from 'lucide-react'
import type { Telemetry24h } from './types'

interface HealthTelemetryGridProps {
  telemetry: Telemetry24h
}

export function HealthTelemetryGrid({ telemetry }: HealthTelemetryGridProps) {
  const rejectionTotal = telemetry.rejected_no_face_calls + telemetry.rejected_no_quota_calls

  return (
    <div className="cluv-stat-grid cols-4">
      <div className="cluv-stat-card">
        <div className="cluv-stat-icon-wrap is-teal">
          <CheckCircle2 size={20} />
        </div>
        <div>
          <div className="cluv-stat-label">Keberhasilan AI (24 Jam)</div>
          <div className="cluv-stat-value cluv-tabular-nums ash-stat-val-teal">
            {telemetry.success_rate !== null ? `${telemetry.success_rate}%` : '—'}
          </div>
          <div className="ash-stat-sub cluv-tabular-nums">
            {telemetry.success_calls.toLocaleString('id-ID')} sukses •{' '}
            {telemetry.error_calls.toLocaleString('id-ID')} error
          </div>
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-icon-wrap is-neutral">
          <Clock size={20} />
        </div>
        <div>
          <div className="cluv-stat-label">Rata-Rata Latensi AI</div>
          <div className="cluv-stat-value cluv-tabular-nums">
            {telemetry.avg_latency_ms > 0
              ? `${(telemetry.avg_latency_ms / 1000).toFixed(2)}s`
              : '—'}
          </div>
          <div className="ash-stat-sub">Roundtrip inferensi sukses (&gt; 0 ms)</div>
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-icon-wrap is-teal">
          <Cpu size={20} />
        </div>
        <div>
          <div className="cluv-stat-label">Pemanggilan AI (24 Jam)</div>
          <div className="cluv-stat-value cluv-tabular-nums">
            {telemetry.total_ai_calls.toLocaleString('id-ID')}
          </div>
          <div className="ash-stat-sub cluv-tabular-nums">
            {telemetry.active_models} model aktif • {telemetry.search_cache_entries} cache search
            {rejectionTotal > 0 ? ` • ${rejectionTotal} ditolak` : ''}
          </div>
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-icon-wrap is-gold">
          <CreditCard size={20} />
        </div>
        <div>
          <div className="cluv-stat-label">Transaksi Tripay (24 Jam)</div>
          <div className="cluv-stat-value cluv-tabular-nums ash-stat-val-gold">
            {telemetry.paid_invoices_24h.toLocaleString('id-ID')}
          </div>
          <div className="ash-stat-sub cluv-tabular-nums">
            Faktur PAID • {telemetry.unpaid_invoices_24h.toLocaleString('id-ID')} UNPAID aktif
          </div>
        </div>
      </div>
    </div>
  )
}
