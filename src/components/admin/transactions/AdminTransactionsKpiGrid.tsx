import { CheckCircle2, Clock, DollarSign, TrendingUp } from 'lucide-react'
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
    <div className="cluv-stat-grid cols-4">
      <div className="cluv-stat-card">
        <div className="cluv-stat-header">
          <span className="cluv-stat-label">Omzet Berhasil</span>
          <div className="cluv-stat-icon is-teal">
            <DollarSign size={18} />
          </div>
        </div>
        <div className="cluv-stat-val cluv-tabular-nums">
          {formatIdrCurrency(stats.totalRevenue)}
        </div>
        <div className="cluv-stat-meta is-positive">
          Dari {stats.paidCount} transaksi lunas{sampleSuffix}
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-header">
          <span className="cluv-stat-label">Tagihan Lunas</span>
          <div className="cluv-stat-icon is-blue">
            <CheckCircle2 size={18} />
          </div>
        </div>
        <div className="cluv-stat-val cluv-tabular-nums">{stats.paidCount}</div>
        <div className="cluv-stat-meta is-positive">
          Tingkat konversi {stats.conversionRate}%{sampleSuffix}
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-header">
          <span className="cluv-stat-label">Menunggu Bayar</span>
          <div className="cluv-stat-icon is-gold">
            <Clock size={18} />
          </div>
        </div>
        <div className="cluv-stat-val cluv-tabular-nums">{stats.unpaidCount}</div>
        <div className="cluv-stat-meta">Invoice aktif menunggu pelunasan{sampleSuffix}</div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-stat-header">
          <span className="cluv-stat-label">Total Invoice</span>
          <div className="cluv-stat-icon is-purple">
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="cluv-stat-val cluv-tabular-nums">
          {stats.total.toLocaleString('id-ID')}
        </div>
        <div className="cluv-stat-meta">
          {nonPaidTerminals} expired / gagal / refund{sampleSuffix}
        </div>
      </div>
    </div>
  )
}
