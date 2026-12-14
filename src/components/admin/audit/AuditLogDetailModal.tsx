import { ShieldCheck, X } from 'lucide-react'
import type { AdminAuditLog } from '@/types/database'
import { formatWibAuditTimestamp } from './auditLogHelpers'
import { AuditActionBadge, AuditRoleBadge } from './AuditLogsTable'

interface AuditLogDetailModalProps {
  log: AdminAuditLog | null
  onClose: () => void
}

export function AuditLogDetailModal({ log, onClose }: AuditLogDetailModalProps) {
  if (!log) return null

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content aal-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="aal-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="aal-modal-title-row">
            <ShieldCheck size={20} className="aal-modal-title-icon" />
            <h2 id="aal-modal-title" className="cluv-modal-title">
              Rincian Log Audit
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal rincian audit"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <div className="aal-modal-grid">
            <div>
              <div className="aal-modal-field-label">ID Log</div>
              <div className="aal-modal-field-val aal-mono">{log.id}</div>
            </div>
            <div>
              <div className="aal-modal-field-label">Waktu Pelaksanaan (WIB)</div>
              <div className="aal-modal-field-val cluv-tabular-nums">
                {formatWibAuditTimestamp(log.created_at)}
              </div>
            </div>
            <div>
              <div className="aal-modal-field-label">Aktor (Email)</div>
              <div className="aal-modal-field-val">{log.actor_email || 'Tidak diketahui'}</div>
            </div>
            <div>
              <div className="aal-modal-field-label">Peran Aktor</div>
              <div>
                <AuditRoleBadge role={log.actor_role} />
              </div>
            </div>
            <div>
              <div className="aal-modal-field-label">Aksi</div>
              <div>
                <AuditActionBadge action={log.action} />
              </div>
            </div>
            <div>
              <div className="aal-modal-field-label">Target</div>
              <div className="aal-modal-field-val">
                {log.target_type} ({log.target_id || '-'})
              </div>
            </div>
          </div>

          <div>
            <div className="aal-modal-field-label aal-modal-json-label">
              Muatan Rincian (Raw Payload JSON)
            </div>
            <pre className="aal-code-preview">{JSON.stringify(log.details ?? {}, null, 2)}</pre>
          </div>
        </div>

        <div className="cluv-modal-footer">
          <button type="button" onClick={onClose} className="cluv-btn is-outline is-sm">
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
