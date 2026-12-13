// src/pages/app/TransactionHistoryPage.tsx
// Halaman Riwayat Tagihan & Transaksi Tripay (<= 300 baris, 0 inline styles, 0 oxlint warning).

import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Crown, ShoppingBag } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import {
  TRANSACTION_HISTORY_LIMIT,
  useTransactionHistory,
} from '@/hooks/useTransactionHistory'
import {
  getInvoiceAmounts,
  getInvoiceEffectiveStatus,
  getInvoicePlanTitle,
  getInvoiceStatusMeta,
  matchesInvoiceFilterAndSearch,
  type InvoiceFilter,
} from '@/utils/invoiceHistoryHelpers'
import {
  formatIdrCurrency,
  formatWibShortDate,
  groupByWibMonth,
} from '@/utils/ledgerFormatters'
import { copyTextSafely, type InvoiceRecord } from '@/utils/tripayHelpers'
import { Alert, Badge, Button, Toast, type ToastVariant } from '@/components/ui'
import { InvoiceDetailSheet } from '@/components/ledger/InvoiceDetailSheet'
import { LedgerFilterControls } from '@/components/ledger/LedgerFilterControls'

export default function TransactionHistoryPage() {
  const userId = useAuthStore((s) => s.user?.id ?? s.session?.user?.id ?? null)
  const {
    invoices,
    settlementPendingIds,
    loading,
    error,
    isTruncated,
    checkingInvoiceId,
    reload,
    checkInvoiceStatus,
  } = useTransactionHistory(userId)

  const [filter, setFilter] = useState<InvoiceFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null)
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null)

  const counts = useMemo(() => {
    let unpaid = 0
    let paid = 0
    let expired = 0
    let refund = 0
    for (const inv of invoices) {
      const eff = getInvoiceEffectiveStatus(inv, settlementPendingIds[inv.id])
      if (eff === 'PAID') paid += 1
      else if (eff === 'UNPAID' || eff === 'SETTLEMENT_PENDING') unpaid += 1
      else if (eff === 'REFUND') refund += 1
      else expired += 1
    }
    return { all: invoices.length, unpaid, paid, expired, refund }
  }, [invoices, settlementPendingIds])

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((inv) =>
        matchesInvoiceFilterAndSearch(inv, filter, searchQuery, settlementPendingIds[inv.id])
      ),
    [invoices, filter, searchQuery, settlementPendingIds]
  )

  const groupedInvoices = useMemo(
    () => groupByWibMonth(filteredInvoices),
    [filteredInvoices]
  )

  const filterOptions = useMemo(
    () => [
      { key: 'all' as const, label: 'Semua', count: counts.all, dotClass: 'is-all' },
      { key: 'unpaid' as const, label: 'Belum Dibayar', count: counts.unpaid, dotClass: 'is-unpaid' },
      { key: 'paid' as const, label: 'Lunas', count: counts.paid, dotClass: 'is-paid' },
      ...(counts.expired > 0
        ? [{ key: 'expired' as const, label: 'Kedaluwarsa / Gagal', count: counts.expired, dotClass: 'is-expired' }]
        : []),
      ...(counts.refund > 0
        ? [{ key: 'refund' as const, label: 'Dana Dikembalikan', count: counts.refund, dotClass: 'is-refund' }]
        : []),
    ],
    [counts]
  )

  const handleCopyRef = async (refText: string) => {
    const ok = await copyTextSafely(refText)
    setToast({
      variant: ok ? 'success' : 'error',
      message: ok ? 'Nomor referensi berhasil disalin ke clipboard.' : 'Gagal menyalin referensi.',
    })
  }

  const handleCheckStatus = async (inv: InvoiceRecord) => {
    const outcome = await checkInvoiceStatus(inv)
    if (!outcome) return
    if (outcome.updatedInvoice) {
      const updated = outcome.updatedInvoice
      setSelectedInvoice((prev) => (prev && prev.id === inv.id ? updated : prev))
    }
    setToast({ variant: outcome.variant, message: outcome.message })
  }

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <div className="cluv-hide-mobile cluv-flex-col cluv-gap-1 cluv-mb-4">
        <h1 className="cluv-title-page">Riwayat Tagihan</h1>
        <p className="cluv-caption cluv-text-muted">
          Daftar tagihan &amp; status pembayaran paket akses kamu.
        </p>
      </div>

      <LedgerFilterControls
        options={filterOptions}
        activeKey={filter}
        defaultKey="all"
        onSelect={setFilter}
        filterAriaPrefix="Filter tagihan"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        desktopSearchPlaceholder="Cari paket atau ref..."
        mobileSearchPlaceholder="Cari tagihan..."
        searchAriaLabel="Cari tagihan atau nomor referensi"
      />

      <div className="cluv-flex-col cluv-gap-4 cluv-mt-2">
        {loading ? (
          <div className="cluv-card cluv-text-center cluv-py-8 cluv-items-center">
            <div className="cluv-spinner is-md cluv-mb-3" />
            <p className="cluv-caption cluv-text-muted">Memuat riwayat tagihan...</p>
          </div>
        ) : error ? (
          <Alert
            variant="danger"
            title="Gagal memuat riwayat tagihan"
            action={
              <Button variant="outline" size="sm" onClick={() => void reload()}>
                Coba Lagi
              </Button>
            }
          >
            {error}
          </Alert>
        ) : filteredInvoices.length === 0 ? (
          <div className="cluv-card cluv-text-center cluv-py-8 cluv-items-center">
            <div className="cluv-card-icon-wrap is-lg is-teal cluv-mb-3">
              <ShoppingBag size={28} />
            </div>
            <h3 className="cluv-title-card">Belum Ada Tagihan</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-max-w-md">
              {searchQuery
                ? `Tidak ditemukan tagihan dengan kata kunci "${searchQuery}".`
                : filter === 'all'
                  ? 'Kamu belum memiliki riwayat tagihan paket akses di Skincluv.'
                  : 'Tidak ada tagihan untuk status yang dipilih.'}
            </p>
            {searchQuery ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('')
                  setFilter('all')
                }}
                className="cluv-mt-4"
              >
                Reset Pencarian
              </Button>
            ) : filter === 'all' ? (
              <Button variant="primary" size="sm" to="/paket" className="cluv-mt-4">
                Lihat Paket Akses
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')} className="cluv-mt-4">
                Lihat Semua Tagihan
              </Button>
            )}
          </div>
        ) : (
          groupedInvoices.map((group) => (
            <div key={group.key} className="cluv-feed-group">
              <span className="cluv-feed-period">{group.label}</span>
              <div className="cluv-feed-card">
                {group.items.map((inv) => {
                  const eff = getInvoiceEffectiveStatus(inv, settlementPendingIds[inv.id])
                  const meta = getInvoiceStatusMeta(eff)
                  const planTitle = getInvoicePlanTitle(inv.plan)
                  const { primaryAmount } = getInvoiceAmounts(inv)

                  return (
                    <button
                      key={inv.id}
                      type="button"
                      className="cluv-feed-item"
                      onClick={() => setSelectedInvoice(inv)}
                      aria-label={`Rincian tagihan ${planTitle}, ${formatIdrCurrency(primaryAmount)}`}
                    >
                      <div className="cluv-feed-left">
                        <div className={`cluv-card-icon-wrap is-sm ${meta.iconTone}`}>
                          <Crown size={16} />
                        </div>
                        <div className="cluv-feed-info">
                          <h4 className="cluv-feed-title">{planTitle}</h4>
                          <span className="cluv-feed-meta cluv-tabular-nums">
                            {formatWibShortDate(inv.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="cluv-feed-right">
                        <div className="cluv-feed-price-wrap">
                          <span className="cluv-feed-amount cluv-tabular-nums">
                            {formatIdrCurrency(primaryAmount)}
                          </span>
                          <Badge
                            variant={meta.badgeVariant}
                            icon={
                              eff === 'PAID' ? (
                                <CheckCircle2 size={10} />
                              ) : eff === 'UNPAID' || eff === 'SETTLEMENT_PENDING' ? (
                                <Clock size={10} />
                              ) : undefined
                            }
                          >
                            {meta.shortLabel}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}

        {isTruncated && !loading && !error && (
          <p className="cluv-micro cluv-text-muted cluv-text-center cluv-tabular-nums">
            Menampilkan {TRANSACTION_HISTORY_LIMIT} tagihan terbaru.
          </p>
        )}
      </div>

      <InvoiceDetailSheet
        invoice={selectedInvoice}
        isSettlementPending={selectedInvoice ? Boolean(settlementPendingIds[selectedInvoice.id]) : false}
        checkingStatus={Boolean(selectedInvoice && checkingInvoiceId === selectedInvoice.id)}
        onClose={() => setSelectedInvoice(null)}
        onCopyRef={(refText) => void handleCopyRef(refText)}
        onCheckStatus={(inv) => void handleCheckStatus(inv)}
      />

      <Toast
        isOpen={Boolean(toast)}
        onClose={() => setToast(null)}
        variant={toast?.variant || 'info'}
        message={toast?.message || ''}
      />
    </div>
  )
}
