import {
  Activity,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Eye,
  RefreshCw,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  XCircle,
} from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import { ESTIMATED_USD_TO_IDR, getLogStatusMeta, parseLogDiagnostics } from './logDiagnostics'
import type { AiTelemetryLogItem } from './types'

interface LogsTableProps {
  logs: AiTelemetryLogItem[]
  isLoading: boolean
  hasActiveFilter: boolean
  currentPage: number
  pageSize: number
  totalCount: number
  totalPages: number
  onPageChange: (page: number) => void
  onSelectLog: (log: AiTelemetryLogItem) => void
}

function renderLatencyBadge(ms: number | null) {
  if (ms === null || ms === undefined) return <span className="alogs-muted-dash">-</span>
  if (ms < 1500) return <span className="cluv-badge is-success cluv-tabular-nums">{ms} ms</span>
  if (ms < 3500) return <span className="cluv-badge is-warning cluv-tabular-nums">{ms} ms</span>
  return <span className="cluv-badge is-danger cluv-tabular-nums">{ms} ms</span>
}

export function LogStatusBadge({ status }: { status: string }) {
  const meta = getLogStatusMeta(status)
  return (
    <span className={`cluv-badge ${meta.badgeClass}`}>
      {status === 'success' && <CheckCircle2 size={11} />}
      {status === 'error' && <XCircle size={11} />}
      {(status === 'rejected_no_face' || status === 'rejected_no_quota') && (
        <ShieldAlert size={11} />
      )}
      {meta.label}
    </span>
  )
}

export function LogsTable({
  logs,
  isLoading,
  hasActiveFilter,
  currentPage,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onSelectLog,
}: LogsTableProps) {
  const startRow = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const endRow = Math.min(currentPage * pageSize, totalCount)

  return (
    <div className="cluv-card alogs-table-card">
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="alogs-th-left">Fitur AI</th>
              <th className="alogs-th-left">Model &amp; Versi</th>
              <th className="alogs-th-left">Permintaan ID</th>
              <th className="alogs-th-center">Latensi</th>
              <th className="alogs-th-center">Token &amp; Biaya</th>
              <th className="alogs-th-center">Status</th>
              <th className="alogs-th-center">Feedback</th>
              <th className="alogs-th-left">Waktu (WIB)</th>
              <th className="alogs-th-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={9} className="alogs-empty-cell">
                  <RefreshCw size={24} className="cluv-animate-spin alogs-empty-icon" />
                  <div>Memuat log telemetri AI...</div>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={9} className="alogs-empty-cell">
                  <Activity size={32} className="alogs-empty-icon is-muted" />
                  <div className="alogs-empty-title">Tidak ada log ditemukan</div>
                  <div className="alogs-empty-sub">
                    {hasActiveFilter
                      ? 'Coba ubah kata kunci atau filter pencarian.'
                      : 'Belum ada permintaan AI yang tercatat.'}
                  </div>
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const diag = log.status === 'error' ? parseLogDiagnostics(log) : null
                const enrichments = log.diagnostics.background_enrichments
                return (
                  <tr key={log.id}>
                    <td>
                      <span className="cluv-badge is-neutral">
                        {log.feature_name || log.feature_slug || 'Sistem / Tes Koneksi'}
                      </span>
                      {log.job_tag !== 'user_request' && (
                        <div>
                          <span className="alogs-job-pill">
                            {log.job_tag === 'background' ? 'Tugas Latar [BG]' : 'Probe Admin'}
                          </span>
                        </div>
                      )}
                      {enrichments.length > 0 && (
                        <div>
                          <span
                            className="alogs-bg-badge-pill"
                            title={`${enrichments.length} bahan baru didaftarkan ke kamus di latar belakang`}
                          >
                            <Database size={10} /> +{enrichments.length} bahan baru DB
                          </span>
                        </div>
                      )}
                    </td>

                    <td>
                      <div className="alogs-model-wrap">
                        <Cpu size={13} className="alogs-model-icon" />
                        <span className="alogs-model-name">
                          {log.model_name || log.provider_id || log.model_provider || 'LLM Model'}
                        </span>
                      </div>
                      {log.prompt_version !== null && (
                        <div className="alogs-version-sub">Prompt v{log.prompt_version}</div>
                      )}
                    </td>

                    <td>
                      <code className="alogs-req-id">#{log.id.slice(0, 8)}</code>
                    </td>

                    <td className="alogs-td-center">{renderLatencyBadge(log.latency_ms)}</td>

                    <td className="alogs-td-center">
                      <div className="alogs-token-val cluv-tabular-nums">
                        {log.tokens_used !== null ? log.tokens_used.toLocaleString('id-ID') : '-'}
                        <span className="alogs-token-unit">tk</span>
                      </div>
                      {(log.input_tokens !== null || log.output_tokens !== null) && (
                        <div className="alogs-token-split cluv-tabular-nums">
                          <span title="Input Tokens">
                            in: {log.input_tokens?.toLocaleString('id-ID') ?? 0}
                          </span>
                          <span className="alogs-token-sep">|</span>
                          <span title="Output Tokens">
                            out: {log.output_tokens?.toLocaleString('id-ID') ?? 0}
                          </span>
                        </div>
                      )}
                      {log.cost_usd !== null && log.cost_usd > 0 && (
                        <div className="alogs-cost-idr cluv-tabular-nums">
                          ${log.cost_usd.toFixed(5)} (≈ Rp{' '}
                          {(log.cost_usd * ESTIMATED_USD_TO_IDR).toLocaleString('id-ID', {
                            maximumFractionDigits: 1,
                          })}
                          )
                        </div>
                      )}
                    </td>

                    <td className="alogs-td-center">
                      <LogStatusBadge status={log.status} />
                      {diag && (
                        <span className="alogs-error-sub-label" title={diag.details}>
                          {diag.label}
                        </span>
                      )}
                    </td>

                    <td className="alogs-td-center">
                      {log.feedback === 1 ? (
                        <span className="cluv-badge is-success">
                          <ThumbsUp size={11} /> Puas
                        </span>
                      ) : log.feedback === -1 ? (
                        <span className="cluv-badge is-danger">
                          <ThumbsDown size={11} /> Kurang
                        </span>
                      ) : (
                        <span className="alogs-muted-dash">-</span>
                      )}
                    </td>

                    <td className="alogs-td-time cluv-tabular-nums">
                      {formatWibShortDate(log.created_at)}
                    </td>

                    <td className="alogs-td-right">
                      <button
                        type="button"
                        onClick={() => onSelectLog(log)}
                        className="cluv-btn is-outline is-sm"
                        aria-label={`Lihat detail log ${log.id.slice(0, 8)}`}
                      >
                        <Eye size={13} /> Detail
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalCount > 0 && (
        <div className="alogs-pagination">
          <span className="alogs-pagination-info cluv-tabular-nums">
            Menampilkan {startRow}–{endRow} dari {totalCount.toLocaleString('id-ID')} entri
          </span>
          <div className="alogs-pagination-controls">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="alogs-page-btn"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="alogs-pagination-label cluv-tabular-nums">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages || isLoading}
              className="alogs-page-btn"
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
