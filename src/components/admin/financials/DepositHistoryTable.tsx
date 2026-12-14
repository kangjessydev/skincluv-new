import { Pencil, Trash2 } from 'lucide-react'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { formatUsd } from './financialCalculations'
import type { AiProviderRecord, ProviderDepositRecord } from './types'

interface DepositHistoryTableProps {
  deposits: ProviderDepositRecord[]
  totalDepositsCount: number
  hasMoreDeposits: boolean
  isDepositsLoading: boolean
  providers: AiProviderRecord[]
  depositFilter: string
  onFilterChange: (providerId: string) => void
  onLoadMore: () => void
  onEdit: (deposit: ProviderDepositRecord) => void
  onRequestDelete: (deposit: ProviderDepositRecord) => void
}

const PINNED_TABS = ['google', 'groq', 'deepseek', 'tavily']

export function DepositHistoryTable({
  deposits,
  totalDepositsCount,
  hasMoreDeposits,
  isDepositsLoading,
  providers,
  depositFilter,
  onFilterChange,
  onLoadMore,
  onEdit,
  onRequestDelete,
}: DepositHistoryTableProps) {
  const visibleProviders = providers.filter(
    (p) => p.is_active || PINNED_TABS.includes(p.id) || depositFilter === p.id
  )

  return (
    <section className="fin-section-card" aria-label="Riwayat deposit provider">
      <div className="fin-history-head">
        <div>
          <h2 className="fin-history-title">Riwayat Deposit Provider AI &amp; Vendor Operasional</h2>
          <p className="fin-history-sub">
            Daftar transaksi penyetoran kas riil beserta kurs efektif tiap faktur (WIB).
          </p>
        </div>

        <div className="fin-filter-tabs" role="group" aria-label="Filter riwayat berdasarkan provider">
          <button
            type="button"
            className={`fin-filter-tab ${depositFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => onFilterChange('all')}
          >
            Semua
          </button>
          {visibleProviders.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`fin-filter-tab ${depositFilter === p.id ? 'is-active' : ''}`}
              onClick={() => onFilterChange(p.id)}
            >
              {p.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-card-body">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>TANGGAL DEPOSIT</th>
                <th>PROVIDER / VENDOR</th>
                <th>PEMBAYARAN (IDR)</th>
                <th>KREDIT MASUK (USD / TOKEN)</th>
                <th>KURS EFEKTIF</th>
                <th>INVOICE &amp; METODE</th>
                <th>CATATAN</th>
                <th className="admin-th-center">AKSI</th>
              </tr>
            </thead>
            <tbody>
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="admin-empty-cell">
                    {isDepositsLoading
                      ? 'Memuat riwayat deposit...'
                      : depositFilter === 'all'
                        ? 'Belum ada catatan deposit tersimpan. Klik "Catat Deposit Provider" untuk menambah data.'
                        : 'Belum ada catatan deposit untuk provider terpilih.'}
                  </td>
                </tr>
              ) : (
                deposits.map((d) => {
                  const rate =
                    d.effective_rate_idr && d.effective_rate_idr > 0
                      ? d.effective_rate_idr
                      : d.credited_amount_usd > 0
                        ? Math.round(d.amount_paid_idr / d.credited_amount_usd)
                        : null
                  const cat = d.providerMeta?.category || 'other'
                  const provName = d.providerMeta?.name || d.provider_id.toUpperCase()

                  return (
                    <tr key={d.id}>
                      <td className="cluv-tabular-nums">{formatWibBriefDate(d.deposited_at)}</td>
                      <td>
                        <span className={`fin-provider-tag is-${cat}`}>{provName}</span>
                        <div className="fin-mono-sub">{cat.toUpperCase()}</div>
                      </td>
                      <td className="cluv-tabular-nums">
                        <strong>{formatIdrCurrency(Math.round(d.amount_paid_idr))}</strong>
                      </td>
                      <td className="cluv-tabular-nums">
                        {d.credited_amount_usd > 0 && (
                          <div>
                            <strong>{formatUsd(d.credited_amount_usd)} USD</strong>
                          </div>
                        )}
                        {d.credited_tokens > 0 && (
                          <div className="fin-mono-sub">
                            +{d.credited_tokens.toLocaleString('id-ID')} tokens
                          </div>
                        )}
                      </td>
                      <td>
                        {rate !== null ? (
                          <span className="fin-rate-pill cluv-tabular-nums">
                            {formatIdrCurrency(Math.round(rate))} / $
                          </span>
                        ) : (
                          <span className="admin-td-muted">-</span>
                        )}
                      </td>
                      <td>
                        <div>{d.invoice_number || '-'}</div>
                        <div className="admin-td-muted">{d.payment_method || '-'}</div>
                      </td>
                      <td className="fin-td-note" title={d.notes || undefined}>
                        {d.notes || '-'}
                      </td>
                      <td className="admin-td-center">
                        <div className="admin-inline-actions">
                          <button
                            type="button"
                            className="fin-icon-btn is-edit"
                            onClick={() => onEdit(d)}
                            aria-label={`Edit deposit ${provName}`}
                            title="Edit catatan deposit"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="fin-icon-btn is-danger"
                            onClick={() => onRequestDelete(d)}
                            aria-label={`Hapus deposit ${provName}`}
                            title="Hapus catatan deposit"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-table-footer cluv-tabular-nums">
          <span className="admin-td-muted">
            Menampilkan {deposits.length.toLocaleString('id-ID')} dari{' '}
            {totalDepositsCount.toLocaleString('id-ID')} catatan deposit
          </span>
          {hasMoreDeposits && (
            <button
              type="button"
              className="cluv-btn is-outline is-sm"
              disabled={isDepositsLoading}
              onClick={onLoadMore}
            >
              {isDepositsLoading ? 'Memuat...' : 'Muat Lebih Banyak'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
