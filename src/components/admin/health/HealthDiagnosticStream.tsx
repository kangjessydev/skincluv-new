import { Activity } from 'lucide-react'
import type { DiagnosticLogEntry } from './types'

interface HealthDiagnosticStreamProps {
  entries: DiagnosticLogEntry[]
}

export function HealthDiagnosticStream({ entries }: HealthDiagnosticStreamProps) {
  return (
    <div className="cluv-card ash-diag-card">
      <div className="ash-diag-header">
        <div className="ash-diag-title-row">
          <Activity size={18} className="ash-diag-icon" />
          <h3 className="ash-diag-title">Jejak Audit Diagnostik Sesi Ini</h3>
        </div>
        <span className="ash-diag-count">20 catatan pengujian terbaru</span>
      </div>

      <div className="ash-diag-body">
        {entries.length === 0 ? (
          <div className="ash-diag-empty">
            Belum ada log diagnostik tercatat pada sesi ini.
          </div>
        ) : (
          <div className="ash-diag-stream">
            {entries.map((item) => (
              <div key={item.id} className={`ash-diag-row is-${item.type}`}>
                <span className="ash-diag-time cluv-tabular-nums">{item.time}</span>
                <span className="ash-diag-msg">{item.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
