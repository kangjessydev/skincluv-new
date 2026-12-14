import { CheckCircle2, Clock, Eye, RefreshCw, RotateCcw, TimerOff, User, XCircle } from 'lucide-react'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { INVOICES_PAGE_SIZE } from '@/hooks/useAdminTransactions'
import {
  getInvoiceStatusBadgeMeta,
  getSettlementLabelMeta,
  type AdminInvoiceRecord,
} from './types'

interface AdminTransactionsTableProps {
  invoices: AdminInvoiceRecord[]
  loadedCount: number
  totalCount: number | null
  hasMoreInvoices: boolean
  isLoading: boolean
  onLoadMore: () => void
  onSelectInvoice: (invoice: AdminInvoiceRecord) => void
}

function renderStatusIcon(kind: 'paid' | 'unpaid' | 'expired' | 'refund' | 'failed') {
  switch (kind) {
    case 'paid':
      return <CheckCircle2 size={12} />
    case 'unpaid':
      return <Clock size={12} />
    case 'expired':
      return <TimerOff size={12} />
    case 'refund':
      return <RotateCcw size={12} />
    default:
      return <XCircle size={12} />
  }
}

export function AdminTransactionsTable({
  invoices,
  loadedCount,
  totalCount,
  hasMoreInvoices,
  isLoading,
  onLoadMore,
  onSelectInvoice,
}: AdminTransactionsTableProps) {
  return (
    <div className="cluv-card admin-table-card-body">
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>WAKTU &amp; TANGGAL</th>
              <th>INVOICE REF</th>
              <th>PENGGUNA</th>
              <th>PAKET AKSES</th>
              <th>NOMINAL (RP)</th>
              <th>STATUS</th>
              <th className="admin-th-right">AKSI</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="admin-loading-cell">
                  <RefreshCw size={20} className="cluv-animate-spin cluv-text-teal" />
                  <div className="cluv-mt-2">Memuat daftar tagihan...</div>
                </td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-empty-cell">
                  Tidak ada tagihan yang cocok dengan filter saat ini.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => {
                const isGlow = inv.plan.toUpperCase() === 'GLOW'
                const badgeMeta = getInvoiceStatusBadgeMeta(inv.status)
                const settleMeta =
                  inv.status === 'PAID' && inv.settlement_type
                    ? getSettlementLabelMeta(inv.settlement_type)
                    : null
                const isDeletedUser = inv.user_id === null
                const displayName = isDeletedUser
                  ? 'Akun Dihapus (UU PDP)'
                  : inv.customerProfile?.full_name || 'Pelanggan Skincluv'
                const displayHandle = isDeletedUser
                  ? '@deleted'
                  : `@${inv.customerProfile?.username || 'user'}`

                return (
                  <tr key={inv.id} className="admin-table-row">
                    <td className="admin-td-muted cluv-tabular-nums">
                      {formatWibBriefDate(inv.created_at)}
                    </td>
                    <td>
                      <div className="admin-mono">{inv.merchant_ref}</div>
                      {inv.reference && (
                        <div className="admin-mono-xs">Ref: {inv.reference}</div>
                      )}
                    </td>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-avatar-mini" aria-hidden="true">
                          <User size={13} />
                        </div>
                        <div>
                          <span className="admin-user-name">{displayName}</span>
                          <span className="admin-user-handle">{displayHandle}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`admin-plan-badge ${isGlow ? 'is-glow' : 'is-pro'}`}>
                        {inv.plan}
                      </span>
                    </td>
                    <td>
                      <span className="admin-tx-amount-val cluv-tabular-nums">
                        {formatIdrCurrency(inv.total_amount_idr ?? inv.amount_idr)}
                      </span>
                    </td>
                    <td>
                      <div className="admin-tx-status-cell">
                        <span className={`admin-status-badge ${badgeMeta.className}`}>
                          {renderStatusIcon(badgeMeta.kind)}
                          {badgeMeta.label}
                        </span>
                        {settleMeta && (
                          <span className={`admin-settle-badge ${settleMeta.className}`}>
                            {settleMeta.shortLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="admin-td-right">
                      <button
                        type="button"
                        className="cluv-btn is-outline is-sm admin-btn-compact"
                        onClick={() => onSelectInvoice(inv)}
                      >
                        <Eye size={13} />
                        <span>Rincian</span>
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalCount !== null && totalCount > 0 && (
        <div className="admin-table-footer">
          <span className="cluv-caption cluv-text-muted cluv-tabular-nums">
            Menampilkan {invoices.length} dari {loadedCount} tagihan dimuat (total{' '}
            {totalCount.toLocaleString('id-ID')})
          </span>
          {hasMoreInvoices && (
            <button
              type="button"
              className="cluv-btn is-outline is-sm"
              disabled={isLoading}
              onClick={onLoadMore}
            >
              Muat {INVOICES_PAGE_SIZE} Tagihan Lagi
            </button>
          )}
        </div>
      )}
    </div>
  )
}
