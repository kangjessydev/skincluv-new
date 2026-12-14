import { Crown, Filter, Search, X, Zap } from 'lucide-react'
import type { AdminUsersKpis, UserRoleFilter, UserTierFilter } from './types'

interface AdminUsersFilterBarProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  tierFilter: UserTierFilter
  onTierFilterChange: (tier: UserTierFilter) => void
  roleFilter: UserRoleFilter
  onRoleFilterChange: (role: UserRoleFilter) => void
  kpis: AdminUsersKpis
}

export function AdminUsersFilterBar({
  searchQuery,
  onSearchChange,
  tierFilter,
  onTierFilterChange,
  roleFilter,
  onRoleFilterChange,
  kpis,
}: AdminUsersFilterBarProps) {
  const freeUsers = Math.max(0, kpis.total_users - kpis.active_subscribers)

  return (
    <div className="cluv-card is-compact">
      <div className="admin-users-toolbar">
        <div className="admin-user-search-wrap">
          <Search size={16} className="admin-user-search-icon" />
          <input
            type="text"
            aria-label="Cari nama pengguna, username, atau UID"
            placeholder="Cari nama pengguna, username, atau UID..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="admin-user-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="admin-user-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Bersihkan pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="admin-users-filter-row">
          <div className="cluv-chip-group" role="group" aria-label="Filter paket akses">
            <button
              type="button"
              className={`cluv-chip ${tierFilter === 'ALL' ? 'is-active' : ''}`}
              onClick={() => onTierFilterChange('ALL')}
            >
              Semua ({kpis.total_users.toLocaleString('id-ID')})
            </button>
            <button
              type="button"
              className={`cluv-chip ${tierFilter === 'PRO' ? 'is-active' : ''}`}
              onClick={() => onTierFilterChange('PRO')}
            >
              <Crown size={12} /> PRO ({kpis.pro_subscribers})
            </button>
            <button
              type="button"
              className={`cluv-chip ${tierFilter === 'GLOW' ? 'is-active' : ''}`}
              onClick={() => onTierFilterChange('GLOW')}
            >
              <Zap size={12} /> Glow ({kpis.glow_subscribers})
            </button>
            <button
              type="button"
              className={`cluv-chip ${tierFilter === 'FREE' ? 'is-active' : ''}`}
              onClick={() => onTierFilterChange('FREE')}
            >
              Free ({freeUsers.toLocaleString('id-ID')})
            </button>
          </div>

          <div className="admin-users-role-filter">
            <Filter size={14} className="cluv-text-muted" aria-hidden="true" />
            <select
              aria-label="Filter hak akses role"
              value={roleFilter}
              onChange={(e) => onRoleFilterChange(e.target.value as UserRoleFilter)}
              className="admin-select admin-select-compact"
            >
              <option value="ALL">Semua Role</option>
              <option value="CUSTOMER">Customer Biasa</option>
              <option value="SUPER">Super Admin</option>
              <option value="TECH">Tech Lead</option>
              <option value="BUSINESS">Business Lead</option>
              <option value="SUPPORT">Customer Support</option>
              <option value="CLINICAL">Formula Reviewer</option>
              <option value="ADMIN">Semua Staf</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
