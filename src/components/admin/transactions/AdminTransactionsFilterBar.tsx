import { CheckCircle2, Clock, Filter, RotateCcw, Search, TimerOff, X, XCircle } from 'lucide-react'
import { Card, Input, Select } from '@/components/ui'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import { cn } from '@/lib/utils'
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
  const chipClass = (active: boolean) =>
    cn(
      'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active
        ? 'border-brand-line bg-brand-soft text-brand-foreground'
        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
    )

  return (
    <Card size="sm">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Input
              type="text"
              aria-label="Cari nomor invoice, nama pembeli, atau username"
              placeholder="Cari nomor invoice, nama pembeli, atau username..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Select
              aria-label="Filter paket akses"
              value={planFilter}
              onChange={(e) => onPlanFilterChange(e.target.value)}
              className="h-9 min-w-[165px] text-xs font-medium"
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
                  <option value="COMPLY_MONTHLY">Skincluv Comply</option>
                  <option value="BRAND_SUITE_MONTHLY">Skincluv Brand Suite</option>
                </>
              )}
            </Select>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter status tagihan"
        >
          <button
            type="button"
            className={chipClass(statusFilter === 'ALL')}
            onClick={() => onStatusFilterChange('ALL')}
          >
            Semua ({stats.total.toLocaleString('id-ID')})
          </button>
          <button
            type="button"
            className={chipClass(statusFilter === 'PAID')}
            onClick={() => onStatusFilterChange('PAID')}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Lunas ({stats.paidCount})
          </button>
          <button
            type="button"
            className={chipClass(statusFilter === 'UNPAID')}
            onClick={() => onStatusFilterChange('UNPAID')}
          >
            <Clock className="h-3 w-3" aria-hidden="true" /> Pending ({stats.unpaidCount})
          </button>
          <button
            type="button"
            className={chipClass(statusFilter === 'EXPIRED')}
            onClick={() => onStatusFilterChange('EXPIRED')}
          >
            <TimerOff className="h-3 w-3" aria-hidden="true" /> Kedaluwarsa ({stats.expiredCount})
          </button>
          <button
            type="button"
            className={chipClass(statusFilter === 'FAILED')}
            onClick={() => onStatusFilterChange('FAILED')}
          >
            <XCircle className="h-3 w-3" aria-hidden="true" /> Gagal ({stats.failedCount})
          </button>
          <button
            type="button"
            className={chipClass(statusFilter === 'REFUND')}
            onClick={() => onStatusFilterChange('REFUND')}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Refund ({stats.refundCount})
          </button>
        </div>
      </div>
    </Card>
  )
}
