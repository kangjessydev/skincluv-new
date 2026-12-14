import { Coins, Search, Settings, ShieldCheck, UserCheck, X } from 'lucide-react'
import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_ROLE_OPTIONS,
  AUDIT_TARGET_OPTIONS,
} from './auditLogHelpers'

interface AuditLogsStatsAndToolbarProps {
  stats: {
    totalLoaded: number
    roleChanges: number
    financialAndCreditOps: number
    uniqueActors: number
  }
  serverTotalCount: number
  searchQuery: string
  onSearchChange: (value: string) => void
  actionFilter: string
  onActionChange: (value: string) => void
  targetFilter: string
  onTargetChange: (value: string) => void
  roleFilter: string
  onRoleChange: (value: string) => void
  pageSize: number
  onPageSizeChange: (size: number) => void
}

export function AuditLogsStatsAndToolbar({
  stats,
  serverTotalCount,
  searchQuery,
  onSearchChange,
  actionFilter,
  onActionChange,
  targetFilter,
  onTargetChange,
  roleFilter,
  onRoleChange,
  pageSize,
  onPageSizeChange,
}: AuditLogsStatsAndToolbarProps) {
  return (
    <>
      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Log Dimuat</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {stats.totalLoaded.toLocaleString('id-ID')}
            </div>
            <div className="aal-stat-sub cluv-tabular-nums">
              {serverTotalCount > stats.totalLoaded
                ? `Dari ${serverTotalCount.toLocaleString('id-ID')} total entri (maks. 300)`
                : 'Seluruh entri yang cocok dimuat'}
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-rose">
            <UserCheck size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Mutasi Peran / Akses</div>
            <div className="cluv-stat-value cluv-tabular-nums aal-stat-val-teal">
              {stats.roleChanges.toLocaleString('id-ID')}
            </div>
            <div className="aal-stat-sub">Assign &amp; Revoke Role</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Coins size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Kredit &amp; Settlement</div>
            <div className="cluv-stat-value cluv-tabular-nums aal-stat-val-gold">
              {stats.financialAndCreditOps.toLocaleString('id-ID')}
            </div>
            <div className="aal-stat-sub">Credits &amp; pass manual</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-neutral">
            <Settings size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Staf Aktor Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {stats.uniqueActors.toLocaleString('id-ID')}
            </div>
            <div className="aal-stat-sub">Akun unik pelaksana</div>
          </div>
        </div>
      </div>

      <div className="cluv-card aal-toolbar-card">
        <div className="aal-search-wrap">
          <Search size={16} className="aal-search-icon" />
          <input
            type="text"
            placeholder="Cari email aktor, aksi, target tabel, atau rincian..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="aal-search-input"
            aria-label="Cari log audit admin"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="aal-filter-group">
          <select
            value={actionFilter}
            onChange={(e) => onActionChange(e.target.value)}
            className="aal-filter-select"
            aria-label="Filter aksi audit"
          >
            {AUDIT_ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={targetFilter}
            onChange={(e) => onTargetChange(e.target.value)}
            className="aal-filter-select"
            aria-label="Filter target tabel audit"
          >
            {AUDIT_TARGET_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => onRoleChange(e.target.value)}
            className="aal-filter-select"
            aria-label="Filter peran aktor"
          >
            {AUDIT_ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="aal-filter-select"
            aria-label="Jumlah entri per halaman"
          >
            <option value={15}>15 baris</option>
            <option value={25}>25 baris</option>
            <option value={50}>50 baris</option>
            <option value={100}>100 baris</option>
          </select>
        </div>
      </div>
    </>
  )
}
