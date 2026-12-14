import { Activity, AlertCircle, RefreshCw } from 'lucide-react'
import { LogDetailModal } from '@/components/admin/ai-logs/LogDetailModal'
import { LogsStatsAndFilters } from '@/components/admin/ai-logs/LogsStatsAndFilters'
import { LogsTable } from '@/components/admin/ai-logs/LogsTable'
import { useAdminLogs } from '@/hooks/useAdminLogs'
import '@/styles/admin-logs.css'

export default function AdminLogsPage() {
  const {
    logs,
    summary,
    totalCount,
    features,
    isLoading,
    errorMessage,
    searchInput,
    setSearchInput,
    debouncedSearch,
    clearSearch,
    statusFilter,
    handleStatusChange,
    featureFilter,
    handleFeatureChange,
    includeBackground,
    handleToggleBackground,
    pageSize,
    handlePageSizeChange,
    currentPage,
    totalPages,
    setCurrentPage,
    selectedLog,
    setSelectedLog,
    reload,
  } = useAdminLogs()

  const hasActiveFilter =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    featureFilter !== 'all' ||
    includeBackground

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap is-gold">
              <Activity size={22} />
            </div>
            <h1 className="admin-page-title">Log Permintaan &amp; Metrik AI</h1>
          </div>
          <p className="admin-page-subtitle">
            Observabilitas telemetri inferensi, latensi respons, penggunaan token, dan evaluasi
            pengguna secara ter-sanitasi (UU PDP).
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            onClick={() => void reload()}
            disabled={isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={isLoading ? 'cluv-animate-spin' : ''} /> Segarkan Log
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="cluv-alert is-danger">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <LogsStatsAndFilters
        summary={summary}
        visibleCount={logs.length}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={clearSearch}
        statusFilter={statusFilter}
        onStatusChange={handleStatusChange}
        featureFilter={featureFilter}
        onFeatureChange={handleFeatureChange}
        features={features}
        includeBackground={includeBackground}
        onToggleBackground={handleToggleBackground}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
      />

      <LogsTable
        logs={logs}
        isLoading={isLoading}
        hasActiveFilter={hasActiveFilter}
        currentPage={currentPage}
        pageSize={pageSize}
        totalCount={totalCount}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onSelectLog={setSelectedLog}
      />

      <LogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  )
}
