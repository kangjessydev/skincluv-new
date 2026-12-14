import { AlertCircle, Download, RefreshCw, ShieldCheck } from 'lucide-react'
import { AuditLogDetailModal } from '@/components/admin/audit/AuditLogDetailModal'
import { AuditLogsStatsAndToolbar } from '@/components/admin/audit/AuditLogsStatsAndToolbar'
import { AuditLogsTable } from '@/components/admin/audit/AuditLogsTable'
import { useAdminAuditLogs } from '@/hooks/useAdminAuditLogs'
import '@/styles/admin-audit-logs.css'

export default function AdminAuditLogsPage() {
  const {
    serverTotalCount,
    filteredLogs,
    paginatedLogs,
    stats,
    isLoading,
    errorMessage,
    searchQuery,
    setSearchQuery,
    actionFilter,
    setActionFilter,
    targetFilter,
    setTargetFilter,
    roleFilter,
    setRoleFilter,
    pageSize,
    setPageSize,
    currentPage,
    totalPages,
    setCurrentPage,
    selectedLog,
    setSelectedLog,
    handleExportJson,
    reload,
  } = useAdminAuditLogs()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap">
              <ShieldCheck size={22} />
            </div>
            <h1 className="admin-page-title">Log Audit Tata Kelola Admin</h1>
          </div>
          <p className="admin-page-subtitle">
            Rekam jejak mutasi peran akses, penyesuaian AI Credits, settlement manual, Vault secret,
            dan trigger perubahan 14 tabel tata kelola sesuai UU PDP No. 27/2022.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredLogs.length === 0}
            className="cluv-btn is-outline is-sm"
            title="Unduh log terfilter dalam format JSON"
          >
            <Download size={14} />
            <span>Ekspor JSON</span>
          </button>
          <button
            type="button"
            onClick={() => void reload()}
            disabled={isLoading}
            className="cluv-btn is-primary is-sm"
          >
            <RefreshCw size={14} className={isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      <AuditLogsStatsAndToolbar
        stats={stats}
        serverTotalCount={serverTotalCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        actionFilter={actionFilter}
        onActionChange={setActionFilter}
        targetFilter={targetFilter}
        onTargetChange={setTargetFilter}
        roleFilter={roleFilter}
        onRoleChange={setRoleFilter}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
      />

      {errorMessage && (
        <div className="cluv-alert is-danger aal-error-alert">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <AuditLogsTable
        logs={paginatedLogs}
        filteredTotal={filteredLogs.length}
        pageSize={pageSize}
        currentPage={currentPage}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={setCurrentPage}
        onSelectLog={setSelectedLog}
      />

      <AuditLogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  )
}
