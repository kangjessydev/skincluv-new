import { CheckCircle2, Clock, DollarSign, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import type { AdminTransactionsStats } from './types'

interface AdminTransactionsKpiGridProps {
  stats: AdminTransactionsStats
  hasMoreInvoices: boolean
}

export function AdminTransactionsKpiGrid({
  stats,
  hasMoreInvoices,
}: AdminTransactionsKpiGridProps) {
  const sampleSuffix = hasMoreInvoices ? ` (dari ${stats.loadedCount} dimuat)` : ''
  const nonPaidTerminals = stats.expiredCount + stats.failedCount + stats.refundCount

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card size="sm" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Omzet Berhasil</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-line/70 bg-brand-soft text-brand-foreground"
          >
            <DollarSign className="h-4 w-4" />
          </span>
        </div>
        <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {formatIdrCurrency(stats.totalRevenue)}
        </div>
        <div className="text-xs font-medium text-brand-foreground">
          Dari {stats.paidCount} transaksi lunas{sampleSuffix}
        </div>
      </Card>

      <Card size="sm" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Tagihan Lunas</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-info/25 bg-info-soft text-info"
          >
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {stats.paidCount}
        </div>
        <div className="text-xs font-medium text-brand-foreground">
          Tingkat konversi {stats.conversionRate}%{sampleSuffix}
        </div>
      </Card>

      <Card size="sm" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Menunggu Bayar</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-line bg-gold-soft text-gold"
          >
            <Clock className="h-4 w-4" />
          </span>
        </div>
        <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {stats.unpaidCount}
        </div>
        <div className="text-xs text-muted-foreground">
          Invoice aktif menunggu pelunasan{sampleSuffix}
        </div>
      </Card>

      <Card size="sm" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Total Invoice</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple/25 bg-purple-soft text-purple"
          >
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {stats.total.toLocaleString('id-ID')}
        </div>
        <div className="text-xs text-muted-foreground">
          {nonPaidTerminals} expired / gagal / refund{sampleSuffix}
        </div>
      </Card>
    </div>
  )
}
