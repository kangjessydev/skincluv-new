import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  KeyRound,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react'
import type { AdminAuditLog } from '@/types/database'
import {
  formatWibAuditTimestamp,
  getAuditActionMeta,
  getAuditRoleMeta,
  summarizeAuditDetails,
} from './auditLogHelpers'

export function AuditActionBadge({ action }: { action: string }) {
  const meta = getAuditActionMeta(action)
  return (
    <span className={`cluv-badge ${meta.badgeClass}`}>
      {meta.tone === 'add' && <UserCheck size={11} />}
      {meta.tone === 'remove' && <UserX size={11} />}
      {meta.tone === 'credits' && <Coins size={11} />}
      {meta.tone === 'vault' && <KeyRound size={11} />}
      {(meta.tone === 'settlement' || meta.tone === 'config') && <Settings size={11} />}
      {meta.label}
    </span>
  )
}

export function AuditRoleBadge({ role }: { role: string | null }) {
  const meta = getAuditRoleMeta(role)
  return <span className={`cluv-badge ${meta.badgeClass}`}>{meta.label}</span>
}

interface AuditLogsTableProps {
  logs: AdminAuditLog[]
  filteredTotal: number
  pageSize: number
  currentPage: number
  totalPages: number
  isLoading: boolean
  onPageChange: (page: number) => void
  onSelectLog: (log: AdminAuditLog) => void
}

export function AuditLogsTable({
  logs,
  filteredTotal,
  pageSize,
  currentPage,
  totalPages,
  isLoading,
  onPageChange,
  onSelectLog,
}: AuditLogsTableProps) {
  const startRow = (currentPage - 1) * pageSize + 1
  const endRow = Math.min(currentPage * pageSize, filteredTotal)

  return (
    <div className="cluv-card aal-table-card">
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="aal-th-time">Waktu Pelaksanaan (WIB)</th>
              <th>Aktor &amp; Peran</th>
              <th className="aal-th-action">Aksi</th>
              <th>Target Mutasi</th>
              <th>Ringkasan Rincian</th>
              <th className="aal-th-detail">Detail</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="aal-empty-cell">
                  <RefreshCw size={24} className="cluv-animate-spin aal-empty-icon" />
                  <div>Memuat riwayat audit log...</div>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="aal-empty-cell">
                  <ShieldCheck size={36} className="aal-empty-icon is-muted" />
                  <div className="aal-empty-title">Tidak ada log audit yang cocok</div>
                  <div className="aal-empty-sub">
                    Ubah parameter filter atau kata kunci pencarian.
                  </div>
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <div className="aal-time-cell cluv-tabular-nums">
                      <Clock size={13} className="aal-time-icon" />
                      <span>{formatWibAuditTimestamp(log.created_at)}</span>
                    </div>
                  </td>
                  <td>
                    <div className="aal-actor-cell">
                      <span className="aal-actor-email">
                        {log.actor_email || 'Sistem / Otomatis'}
                      </span>
                      <div>
                        <AuditRoleBadge role={log.actor_role} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <AuditActionBadge action={log.action} />
                  </td>
                  <td>
                    <div className="aal-target-wrap">
                      <span className="aal-target-type">{log.target_type}</span>
                      {log.target_id && (
                        <span className="aal-target-id" title={log.target_id}>
                          {log.target_id.length > 22
                            ? `${log.target_id.slice(0, 18)}...`
                            : log.target_id}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div
                      className="aal-details-preview"
                      title={summarizeAuditDetails(log.details)}
                    >
                      {summarizeAuditDetails(log.details)}
                    </div>
                  </td>
                  <td className="aal-td-center">
                    <button
                      type="button"
                      onClick={() => onSelectLog(log)}
                      className="cluv-btn is-outline is-sm aal-detail-btn"
                      title="Lihat Rincian JSON Lengkap"
                      aria-label={`Lihat rincian log audit ${log.id.slice(0, 8)}`}
                    >
                      <Eye size={13} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filteredTotal > pageSize && (
        <div className="aal-pagination">
          <span className="aal-pagination-info cluv-tabular-nums">
            Menampilkan {startRow}–{endRow} dari {filteredTotal.toLocaleString('id-ID')} entri
          </span>

          <div className="aal-pagination-controls">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="aal-page-btn"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="aal-pagination-label cluv-tabular-nums">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="aal-page-btn"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
