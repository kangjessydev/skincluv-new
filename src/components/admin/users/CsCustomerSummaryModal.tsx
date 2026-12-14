import { useId } from 'react'
import { AlertCircle, Coins, RefreshCw, UserCheck, X, Zap } from 'lucide-react'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { getCsSubStatusMeta, type AdminUserItem, type CsCustomerSummary } from './types'

interface CsCustomerSummaryModalProps {
  user: AdminUserItem | null
  summary: CsCustomerSummary | null
  isLoading: boolean
  errorMessage: string | null
  onClose: () => void
}

function getInvoiceBadgeClass(status: string): string {
  switch (status) {
    case 'PAID':
      return 'is-teal'
    case 'UNPAID':
      return 'is-gold'
    case 'REFUND':
      return 'is-purple'
    case 'EXPIRED':
      return 'is-neutral'
    default:
      return 'is-rose'
  }
}

export function CsCustomerSummaryModal({
  user,
  summary,
  isLoading,
  errorMessage,
  onClose,
}: CsCustomerSummaryModalProps) {
  const titleId = useId()
  if (!user) return null

  const subMeta = getCsSubStatusMeta(summary?.subscription.status)

  return (
    <div
      className="cluv-modal-overlay"
      onClick={() => {
        if (!isLoading) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cluv-modal-box is-lg admin-modal-box-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <UserCheck size={18} className="cluv-text-teal" />
            <div>
              <h3 id={titleId} className="cluv-modal-title">
                Ringkasan Bantuan CS
              </h3>
              <p className="cluv-modal-subtitle">
                Akses Data Terisolasi CS (Invarian 16 &amp; UU PDP No. 27/2022)
              </p>
            </div>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Tutup ringkasan pelanggan"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          {isLoading ? (
            <div className="admin-cs-loading">
              <RefreshCw size={24} className="cluv-animate-spin cluv-text-teal" />
              <span className="cluv-caption cluv-text-muted">Memuat data aman pelanggan...</span>
            </div>
          ) : summary ? (
            <div className="admin-cs-stack">
              <div className="admin-user-target-banner">
                <div className="admin-user-avatar sm" aria-hidden="true">
                  {summary.full_name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="admin-cs-user-meta">
                  <span className="admin-user-name">
                    {summary.full_name || 'Pelanggan Skincluv'}
                  </span>
                  <span className="cluv-caption cluv-text-muted">
                    @{summary.username || 'user'} · Terdaftar sejak{' '}
                    {summary.registered_at
                      ? new Date(summary.registered_at).toLocaleDateString('id-ID', {
                          dateStyle: 'medium',
                        })
                      : '-'}
                  </span>
                </div>
                <div className="admin-cs-sub-col">
                  <span className="admin-cs-sub-label">Status Paket:</span>
                  <div className="cluv-flex cluv-items-center cluv-gap-2">
                    <span className="admin-cs-sub-tier">{summary.subscription.tier_name}</span>
                    <span className={`cluv-badge is-sm ${subMeta.badgeClass}`}>
                      {subMeta.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="admin-cs-summary-grid">
                <div className="admin-cs-box is-gold">
                  <div className="admin-cs-box-label">
                    <Coins size={15} /> Saldo AI Credits
                  </div>
                  <div className="admin-cs-box-val cluv-tabular-nums">
                    {summary.coin_balance.toLocaleString('id-ID')}{' '}
                    <span className="admin-cs-box-unit">Credits</span>
                  </div>
                </div>
                <div className="admin-cs-box is-teal">
                  <div className="admin-cs-box-label">
                    <Zap size={15} /> Masa Berlaku Paket
                  </div>
                  <div className="admin-cs-box-sub cluv-tabular-nums">
                    {summary.subscription.expires_at
                      ? new Date(summary.subscription.expires_at).toLocaleDateString('id-ID', {
                          dateStyle: 'medium',
                        })
                      : 'Tidak ada batas'}
                  </div>
                </div>
              </div>

              {summary.quota_summary.length > 0 && (
                <div>
                  <h4 className="admin-cs-section-title">Pemakaian Kuota Paket Aktif</h4>
                  <div className="admin-cs-quota-grid">
                    {summary.quota_summary.map((q) => (
                      <div key={q.feature_slug} className="admin-cs-quota-chip cluv-tabular-nums">
                        <strong>{q.feature_name}:</strong>
                        <span>{q.used_count}x dipakai</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="admin-cs-section-title">
                  Riwayat Tagihan Tripay (Maks 10 Terakhir)
                </h4>
                {summary.recent_invoices.length > 0 ? (
                  <div className="admin-table-container admin-cs-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Ref / Invoice</th>
                          <th>Paket</th>
                          <th className="admin-th-right">Nominal</th>
                          <th className="admin-th-center">Status</th>
                          <th className="admin-th-right">Tanggal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.recent_invoices.map((inv, idx) => (
                          <tr
                            key={`${inv.merchant_ref || inv.reference || 'inv'}-${inv.created_at}-${idx}`}
                            className="admin-table-row"
                          >
                            <td className="admin-mono">
                              {inv.reference || inv.tripay_reference || inv.merchant_ref || '-'}
                            </td>
                            <td>{inv.plan}</td>
                            <td className="admin-td-right cluv-tabular-nums">
                              {formatIdrCurrency(inv.amount_idr)}
                            </td>
                            <td className="admin-td-center">
                              <span
                                className={`cluv-badge is-sm ${getInvoiceBadgeClass(inv.status)}`}
                              >
                                {inv.status}
                              </span>
                            </td>
                            <td className="admin-td-right admin-td-muted cluv-tabular-nums">
                              {new Date(inv.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-cs-empty">Belum ada riwayat tagihan Tripay.</p>
                )}
              </div>

              <div>
                <h4 className="admin-cs-section-title">Riwayat Mutasi AI Credits Terakhir</h4>
                {summary.recent_coin_transactions.length > 0 ? (
                  <div className="admin-table-container admin-cs-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Jumlah</th>
                          <th>Tipe</th>
                          <th>Keterangan</th>
                          <th className="admin-th-right">Tanggal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.recent_coin_transactions.map((tx, idx) => (
                          <tr
                            key={`${tx.type}-${tx.created_at}-${idx}`}
                            className="admin-table-row"
                          >
                            <td
                              className={`cluv-tabular-nums ${
                                tx.amount > 0
                                  ? 'admin-cs-amount-pos'
                                  : tx.amount < 0
                                    ? 'admin-cs-amount-neg'
                                    : 'admin-cs-amount-neutral'
                              }`}
                            >
                              {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                            </td>
                            <td>{tx.type}</td>
                            <td className="admin-td-muted">{tx.notes || '-'}</td>
                            <td className="admin-td-right admin-td-muted cluv-tabular-nums">
                              {new Date(tx.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-cs-empty">Belum ada mutasi AI Credits tercatat.</p>
                )}
              </div>

              <div className="admin-notice-box">
                <strong>Privasi Data Terjamin:</strong> Foto wajah biometrik, hasil analisis kulit,
                dan isi percakapan Skinsistant AI pengguna diisolasi dari antarmuka ini demi
                kepatuhan UU PDP No. 27/2022.
              </div>
            </div>
          ) : (
            <div className="admin-cs-error-empty">
              <AlertCircle size={28} className="cluv-text-gold" />
              <strong>Gagal memuat ringkasan pelanggan</strong>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                {errorMessage ||
                  'Tidak ada data ringkasan yang dapat ditampilkan. Pastikan Anda memiliki wewenang Customer Support atau Administrator.'}
              </p>
            </div>
          )}
        </div>

        <div className="cluv-modal-footer">
          <button type="button" className="cluv-btn is-outline is-sm" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
