import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import { ESTIMATED_USD_TO_IDR, parseLogDiagnostics } from './logDiagnostics'
import { LogStatusBadge } from './LogsTable'
import type { AiTelemetryLogItem } from './types'

interface LogDetailModalProps {
  log: AiTelemetryLogItem | null
  onClose: () => void
}

export function LogDetailModal({ log, onClose }: LogDetailModalProps) {
  if (!log) return null

  const diag = parseLogDiagnostics(log)
  const enrichments = log.diagnostics.background_enrichments
  const estIdr =
    log.cost_usd !== null
      ? (log.cost_usd * ESTIMATED_USD_TO_IDR).toLocaleString('id-ID', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 2,
        })
      : '0'

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content alogs-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="alogs-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="alogs-modal-title" className="cluv-modal-title">
              Detail Log Telemetri AI
            </h2>
            <p className="cluv-modal-subtitle">
              Log ID: <code className="alogs-req-id">{log.id}</code> •{' '}
              <span className="cluv-tabular-nums">{formatWibBriefDate(log.created_at)}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal detail log"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <div className="alogs-modal-stats-grid">
            <div>
              <div className="alogs-modal-stat-label">Fitur AI</div>
              <div className="alogs-modal-feature-title">
                {log.feature_name || log.feature_slug || 'Sistem / Tes Koneksi'}
              </div>
              <div className="alogs-version-sub">
                {log.model_name || log.provider_id || log.model_provider || 'LLM Model'}
                {log.prompt_version !== null ? ` • Prompt v${log.prompt_version}` : ''}
              </div>
            </div>

            <div>
              <div className="alogs-modal-stat-label">Latensi</div>
              <div className="alogs-modal-stat-val cluv-tabular-nums">
                {log.latency_ms !== null ? `${log.latency_ms.toLocaleString('id-ID')} ms` : '-'}
              </div>
            </div>

            <div>
              <div className="alogs-modal-stat-label">Penggunaan Token</div>
              <div className="alogs-modal-stat-val cluv-tabular-nums">
                {log.tokens_used !== null ? log.tokens_used.toLocaleString('id-ID') : '-'}
              </div>
              {(log.input_tokens !== null || log.output_tokens !== null) && (
                <div className="alogs-stat-sub cluv-tabular-nums">
                  in: {log.input_tokens?.toLocaleString('id-ID') ?? 0} • out:{' '}
                  {log.output_tokens?.toLocaleString('id-ID') ?? 0}
                </div>
              )}
            </div>

            <div>
              <div className="alogs-modal-stat-label">Status</div>
              <div className="alogs-modal-status-wrap">
                <LogStatusBadge status={log.status} />
              </div>
            </div>
          </div>

          <div className="cluv-stat-grid cols-2">
            <div className="alogs-modal-stat-box">
              <div className="alogs-modal-stat-label">Biaya Token API</div>
              <div className="alogs-modal-cost-row">
                <span className="alogs-modal-cost-usd cluv-tabular-nums">
                  {log.cost_usd !== null ? `$${log.cost_usd.toFixed(5)}` : '$0.00000'}
                </span>
                <span className="cluv-badge is-success cluv-tabular-nums">≈ Rp {estIdr}</span>
              </div>
              <div className="alogs-modal-cost-note">
                Nilai tagihan API: USD • Acuan estimasi tampilan: $1 = Rp{' '}
                {ESTIMATED_USD_TO_IDR.toLocaleString('id-ID')}
              </div>
            </div>

            <div className="alogs-modal-stat-box">
              <div className="alogs-modal-stat-label">Feedback Pengguna</div>
              <div className="alogs-modal-feedback-wrap">
                {log.feedback === 1 ? (
                  <span className="cluv-badge is-success">
                    <ThumbsUp size={12} /> Puas (Positif)
                  </span>
                ) : log.feedback === -1 ? (
                  <span className="cluv-badge is-danger">
                    <ThumbsDown size={12} /> Kurang (Negatif)
                  </span>
                ) : (
                  <span className="alogs-modal-no-rating">Belum Ada Rating</span>
                )}
              </div>
            </div>
          </div>

          <div className="cluv-alert is-success">
            <ShieldCheck size={22} className="alogs-pdp-icon" />
            <div>
              <div className="alogs-pdp-title">
                Privasi Data Pengguna Terlindungi (UU PDP No. 27/2022)
              </div>
              <p className="alogs-pdp-desc">
                Isi percakapan Skinsistant AI, ringkasan input/output pengguna, serta data foto wajah
                disaring langsung di RPC server dan tidak pernah dikirim ke browser admin.
              </p>
            </div>
          </div>

          {enrichments.length > 0 && (
            <div className="alogs-enrichment-card">
              <div className="alogs-enrichment-header">
                <div className="alogs-enrichment-icon-wrap">
                  <Database size={16} />
                </div>
                <div>
                  <div className="alogs-enrichment-title">
                    Otomatisasi Kamus Bahan ({enrichments.length} Bahan Baru)
                  </div>
                  <div className="alogs-enrichment-sub">
                    Bahan didaftarkan di latar belakang tanpa memotong AI Credits pengguna.
                  </div>
                </div>
              </div>

              <div className="alogs-enrichment-list">
                {enrichments.map((item, position) => (
                  <div
                    key={`${item.name}-${item.tokens_used ?? 0}-${position}`}
                    className="alogs-enrichment-item"
                  >
                    <div className="alogs-enrichment-info">
                      <CheckCircle2 size={13} className="alogs-enrichment-check" />
                      <span className="alogs-enrichment-name">{item.name}</span>
                      {item.category && <span className="cluv-badge is-neutral">{item.category}</span>}
                      {item.safety_rating && (
                        <span className="cluv-badge is-success">{item.safety_rating}</span>
                      )}
                    </div>
                    <div className="alogs-enrichment-meta cluv-tabular-nums">
                      {item.tokens_used !== null ? `${item.tokens_used} tk` : ''}
                      {item.latency_ms !== null ? ` • ${item.latency_ms} ms` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {diag && (
            <div className="alogs-diag-card">
              <div className="alogs-diag-header">
                <div className="alogs-diag-icon-wrap">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <div className="alogs-diag-title">Diagnostik Kegagalan &amp; Root Cause</div>
                  <div className="alogs-diag-subtitle">
                    {diag.label} • Kode: <code>{diag.code}</code>
                  </div>
                </div>
              </div>

              <div className="alogs-diag-grid">
                <div className="alogs-diag-item">
                  <div className="alogs-diag-label">HTTP / Provider Status</div>
                  <div className="alogs-diag-value cluv-tabular-nums">HTTP {diag.httpStatus}</div>
                </div>

                <div className="alogs-diag-item">
                  <div className="alogs-diag-label">Model yang Dieksekusi</div>
                  <div className="alogs-diag-value">{diag.modelAttempted}</div>
                </div>

                <div className="alogs-diag-item">
                  <div className="alogs-diag-label">Status Saldo Pengguna</div>
                  <div className="alogs-diag-value">
                    {diag.creditStatus === 'RELEASED' ? (
                      <span className="cluv-badge is-success">Aman (Di-Refund Otomatis)</span>
                    ) : (
                      <span className="cluv-badge is-warning">{diag.creditStatus}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="alogs-diag-detail-box">
                <div className="alogs-diag-label">Detail Pesan Penyedia (Terbatas 300 Karakter):</div>
                <pre className="alogs-diag-pre">{diag.details}</pre>
              </div>

              <div className="alogs-diag-solution-box">
                <div className="alogs-diag-label">Saran Tindakan Admin:</div>
                <p className="alogs-diag-solution-text">{diag.recommendation}</p>
              </div>
            </div>
          )}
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
