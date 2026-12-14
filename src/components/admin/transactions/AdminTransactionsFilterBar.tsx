import { CheckCircle2, Clock, Filter, RotateCcw, Search, TimerOff, X, XCircle } from 'lucide-react'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import type { AdminTransactionsStats, InvoiceStatusFilter } from './types'

interface AdminTransactionsFilterBarProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  statusFilter: InvoiceStatusFilter
  onStatusFilterChange: (status: InvoiceStatusFilter) => void
  planFilter: string
  onPlanFilterChange: (plan: string) => void
  paidTiers: PricingTier[]
  stats: AdminTransactionsStats
}

export function AdminTransactionsFilterBar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  planFilter,
  onPlanFilterChange,
  paidTiers,
  stats,
}: AdminTransactionsFilterBarProps) {
  return (
    <div className="cluv-card is-compact admin-tx-filter-card">
      <div className="admin-tx-filter-row">
        <div className="admin-tx-search-wrap">
          <Search size={16} className="admin-tx-search-icon" />
          <input
            type="text"
            aria-label="Cari nomor invoice, nama pembeli, atau username"
            className="admin-tx-search-input"
            placeholder="Cari nomor invoice, nama pembeli, atau username..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="admin-tx-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Bersihkan pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="admin-tx-filter-group">
          <div className="cluv-chip-group" role="group" aria-label="Filter status tagihan">
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'ALL' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('ALL')}
            >
              Semua ({stats.total.toLocaleString('id-ID')})
            </button>
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'PAID' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('PAID')}
            >
              <CheckCircle2 size={13} /> Lunas ({stats.paidCount})
            </button>
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'UNPAID' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('UNPAID')}
            >
              <Clock size={13} /> Pending ({stats.unpaidCount})
            </button>
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'EXPIRED' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('EXPIRED')}
            >
              <TimerOff size={13} /> Kedaluwarsa ({stats.expiredCount})
            </button>
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'FAILED' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('FAILED')}
            >
              <XCircle size={13} /> Gagal ({stats.failedCount})
            </button>
            <button
              type="button"
              className={`cluv-chip ${statusFilter === 'REFUND' ? 'is-active' : ''}`}
              onClick={() => onStatusFilterChange('REFUND')}
            >
              <RotateCcw size={13} /> Refund ({stats.refundCount})
            </button>
          </div>

          <div className="cluv-flex cluv-items-center cluv-gap-2">
            <Filter size={14} className="cluv-text-muted" aria-hidden="true" />
            <select
              aria-label="Filter paket akses"
              value={planFilter}
              onChange={(e) => onPlanFilterChange(e.target.value)}
              className="admin-select admin-select-compact"
            >
              <option value="ALL">Semua Paket</option>
              {paidTiers.length > 0 ? (
                paidTiers.map((tier) => (
                  <option key={tier.slug} value={tier.slug.toUpperCase()}>
                    {formatTierDisplayName(tier.slug, tier.name)}
                  </option>
                ))
              ) : (
                <>
                  <option value="GLOW">Skincluv GLOW</option>
                  <option value="PRO">Skincluv PRO</option>
                </>
              )}
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
