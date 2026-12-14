import { Activity, CheckCircle2, Clock, Coins, Search, X } from 'lucide-react'
import { ESTIMATED_USD_TO_IDR } from './logDiagnostics'
import type { AiTelemetrySummary, LogFeatureOption, LogStatusFilter } from './types'

interface LogsStatsAndFiltersProps {
  summary: AiTelemetrySummary
  visibleCount: number
  searchInput: string
  onSearchChange: (value: string) => void
  onClearSearch: () => void
  statusFilter: LogStatusFilter
  onStatusChange: (value: LogStatusFilter) => void
  featureFilter: string
  onFeatureChange: (value: string) => void
  features: LogFeatureOption[]
  includeBackground: boolean
  onToggleBackground: (checked: boolean) => void
  pageSize: number
  onPageSizeChange: (size: number) => void
}

export function LogsStatsAndFilters({
  summary,
  visibleCount,
  searchInput,
  onSearchChange,
  onClearSearch,
  statusFilter,
  onStatusChange,
  featureFilter,
  onFeatureChange,
  features,
  includeBackground,
  onToggleBackground,
  pageSize,
  onPageSizeChange,
}: LogsStatsAndFiltersProps) {
  const hasCalls = summary.total_matching > 0
  const successRate = hasCalls
    ? Math.round((summary.success_count / summary.total_matching) * 1000) / 10
    : null
  const totalCostIDR = summary.total_cost_usd * ESTIMATED_USD_TO_IDR

  return (
    <>
      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Activity size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Total Permintaan</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {summary.total_matching.toLocaleString('id-ID')}
            </div>
            <div className="alogs-stat-sub cluv-tabular-nums">
              Halaman ini: {visibleCount} entri • {includeBackground ? 'Termasuk [BG:]' : 'Tanpa [BG:]'}
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Clock size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Rata-rata Latensi Sukses</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {summary.avg_latency_ms > 0 ? `${summary.avg_latency_ms.toLocaleString('id-ID')} ms` : '—'}
            </div>
            <div className="alogs-stat-sub">Agregasi inferensi berhasil (&gt; 0 ms)</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Coins size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Total Token &amp; Estimasi Biaya</div>
            <div className="alogs-stat-row">
              <div className="cluv-stat-value cluv-tabular-nums">
                {summary.total_tokens.toLocaleString('id-ID')}
              </div>
              {summary.total_cost_usd > 0 && (
                <div className="alogs-stat-cost-inline cluv-tabular-nums">
                  ${summary.total_cost_usd.toFixed(4)} (≈ Rp{' '}
                  {totalCostIDR.toLocaleString('id-ID', { maximumFractionDigits: 0 })})
                </div>
              )}
            </div>
            {(summary.total_input_tokens > 0 || summary.total_output_tokens > 0) && (
              <div className="alogs-stat-sub cluv-tabular-nums">
                {summary.total_input_tokens.toLocaleString('id-ID')} in •{' '}
                {summary.total_output_tokens.toLocaleString('id-ID')} out
              </div>
            )}
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-rose">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Tingkat Keberhasilan</div>
            <div
              className={`cluv-stat-value cluv-tabular-nums ${
                successRate === null || successRate >= 95
                  ? 'alogs-stat-val-good'
                  : 'alogs-stat-val-alert'
              }`}
            >
              {successRate !== null ? `${successRate}%` : '—'}
            </div>
            <div className="alogs-stat-sub cluv-tabular-nums">
              {summary.success_count.toLocaleString('id-ID')} sukses •{' '}
              {summary.error_count.toLocaleString('id-ID')} error
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-card alogs-filter-card">
        <div className="alogs-search-wrap">
          <Search size={16} className="alogs-search-icon" />
          <input
            type="text"
            placeholder="Cari fitur, model, provider, kode error, atau ID log..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="alogs-search-input"
            aria-label="Cari log permintaan AI"
          />
          {searchInput && (
            <button
              type="button"
              onClick={onClearSearch}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="alogs-filter-controls">
          <select
            value={featureFilter}
            onChange={(e) => onFeatureChange(e.target.value)}
            className="alogs-filter-select"
            aria-label="Filter fitur AI"
          >
            <option value="all">Semua Fitur</option>
            {features.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as LogStatusFilter)}
            className="alogs-filter-select"
            aria-label="Filter status log AI"
          >
            <option value="all">Semua Status</option>
            <option value="success">Sukses</option>
            <option value="error">Error</option>
            <option value="rejected_no_face">Ditolak: Bukan Wajah</option>
            <option value="rejected_no_quota">Ditolak: Kuota / Credits</option>
          </select>

          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="alogs-filter-select"
            aria-label="Jumlah entri per halaman"
          >
            <option value={25}>25 baris</option>
            <option value={50}>50 baris</option>
            <option value={100}>100 baris</option>
          </select>

          <label htmlFor="alogs-bg-toggle" className="alogs-bg-toggle">
            <input
              id="alogs-bg-toggle"
              type="checkbox"
              checked={includeBackground}
              onChange={(e) => onToggleBackground(e.target.checked)}
            />
            <span>Tampilkan tugas latar [BG:]</span>
          </label>
        </div>
      </div>
    </>
  )
}
