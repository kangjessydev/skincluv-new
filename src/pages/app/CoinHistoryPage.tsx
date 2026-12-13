// src/pages/app/CoinHistoryPage.tsx
// Halaman Riwayat Mutasi AI Credits (<= 300 baris, WIB-safe, tanda amount akurat, 0 oxlint warning).

import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Coins, Minus, Sparkles, Zap } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { COIN_HISTORY_LIMIT, useCoinHistory } from '@/hooks/useCoinHistory'
import {
  formatSignedCredits,
  getCoinActionTitle,
  getCoinDirection,
  getCoinTypeLabel,
  type CoinFilter,
  type CoinTransactionRow,
} from '@/utils/coinLedgerHelpers'
import { formatWibShortDate, groupByWibMonth } from '@/utils/ledgerFormatters'
import { copyTextSafely } from '@/utils/tripayHelpers'
import { Alert, Button, Toast, type ToastVariant } from '@/components/ui'
import { CoinDetailSheet } from '@/components/ledger/CoinDetailSheet'
import { LedgerFilterControls } from '@/components/ledger/LedgerFilterControls'

const PAGE_SIZE = 15

export default function CoinHistoryPage() {
  const userId = useAuthStore((s) => s.user?.id ?? s.session?.user?.id ?? null)
  const coinBalance = useAuthStore((s) => s.coinBalance)
  const {
    transactions,
    loading,
    error,
    isTruncated,
    totalIncome,
    totalExpense,
    creditCount,
    debitCount,
    reload,
  } = useCoinHistory(userId)

  const [filter, setFilter] = useState<CoinFilter>('ALL')
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE)
  const [selectedTransaction, setSelectedTransaction] = useState<CoinTransactionRow | null>(null)
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null)

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const dir = getCoinDirection(t.amount)
      if (filter === 'CREDIT') return dir === 'credit'
      if (filter === 'DEBIT') return dir === 'debit'
      return true
    })
  }, [transactions, filter])

  const visibleTransactions = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  )

  const groupedTransactions = useMemo(
    () => groupByWibMonth(visibleTransactions),
    [visibleTransactions]
  )

  const filterOptions = useMemo(
    () => [
      { key: 'ALL' as const, label: 'Semua', count: transactions.length, dotClass: 'is-all' },
      { key: 'CREDIT' as const, label: 'Pemasukan (+)', count: creditCount, dotClass: 'is-paid' },
      { key: 'DEBIT' as const, label: 'Pengeluaran (-)', count: debitCount, dotClass: 'is-expired' },
    ],
    [transactions.length, creditCount, debitCount]
  )

  const handleCopyId = async (id: string) => {
    const ok = await copyTextSafely(id)
    setToast({
      variant: ok ? 'success' : 'error',
      message: ok ? 'ID mutasi berhasil disalin ke clipboard.' : 'Gagal menyalin ID mutasi.',
    })
  }

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <div className="cluv-hide-mobile cluv-mb-5">
        <h1 className="cluv-title-page">Riwayat Mutasi AI Credits</h1>
        <p className="cluv-caption cluv-text-muted">
          Rincian perolehan dan penggunaan AI Credits Skincluv kamu.
        </p>
      </div>

      {/* Bento Wallet Card */}
      <div className="cluv-bento-wallet is-compact cluv-w-full cluv-mb-5">
        <div className="cluv-bento-wallet-top">
          <div className="cluv-bento-wallet-balance-wrap">
            <span className="cluv-bento-wallet-tag">
              <Zap size={13} className="cluv-text-gold" />
              <span>Total Saldo AI Credits</span>
            </span>
            <div className="cluv-bento-wallet-val cluv-tabular-nums">
              <span>{(coinBalance?.balance ?? 0).toLocaleString('id-ID')}</span>
              <span className="cluv-bento-wallet-unit">Credits</span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            to="/missions"
            radius="pill"
            iconLeft={<Sparkles size={14} />}
            className="cluv-hide-mobile"
          >
            + Dapatkan Credits
          </Button>
        </div>

        <div className="cluv-bento-wallet-stats">
          <div className="cluv-bento-wallet-stat-item">
            <span className="cluv-bento-wallet-stat-label">Total Diperoleh</span>
            <span className="cluv-bento-wallet-stat-val is-income cluv-tabular-nums">
              +{totalIncome.toLocaleString('id-ID')} Credits
            </span>
          </div>

          <div className="cluv-bento-wallet-stat-item">
            <span className="cluv-bento-wallet-stat-label">Total Digunakan</span>
            <span className="cluv-bento-wallet-stat-val is-expense cluv-tabular-nums">
              -{totalExpense.toLocaleString('id-ID')} Credits
            </span>
          </div>
        </div>
      </div>

      <LedgerFilterControls
        options={filterOptions}
        activeKey={filter}
        defaultKey="ALL"
        onSelect={(key) => {
          setFilter(key)
          setVisibleLimit(PAGE_SIZE)
        }}
        filterAriaPrefix="Filter mutasi"
        mobileTitle="Riwayat Mutasi AI Credits"
      />

      <div className="cluv-flex-col cluv-gap-4 cluv-mt-2">
        {loading ? (
          <div className="cluv-card cluv-text-center cluv-py-8 cluv-items-center">
            <div className="cluv-spinner is-md cluv-mb-3" />
            <p className="cluv-caption cluv-text-muted">Memuat riwayat mutasi...</p>
          </div>
        ) : error ? (
          <Alert
            variant="danger"
            title="Gagal memuat mutasi AI Credits"
            action={
              <Button variant="outline" size="sm" onClick={() => void reload()}>
                Coba Lagi
              </Button>
            }
          >
            {error}
          </Alert>
        ) : filtered.length === 0 ? (
          <div className="cluv-card cluv-text-center cluv-py-8 cluv-items-center">
            <div className="cluv-card-icon-wrap is-lg is-gold cluv-mb-3">
              <Coins size={28} />
            </div>
            <h3 className="cluv-title-card">Belum Ada Mutasi AI Credits</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-max-w-md">
              {filter === 'ALL'
                ? 'Riwayat perolehan atau penggunaan AI Credits kamu akan tampil di sini.'
                : 'Tidak ada mutasi untuk jenis yang dipilih.'}
            </p>
            {filter === 'ALL' ? (
              <Button variant="primary" size="sm" to="/missions" className="cluv-mt-4">
                Selesaikan Misi
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('ALL')
                  setVisibleLimit(PAGE_SIZE)
                }}
                className="cluv-mt-4"
              >
                Lihat Semua Mutasi
              </Button>
            )}
          </div>
        ) : (
          groupedTransactions.map((group) => (
            <div key={group.key} className="cluv-feed-group">
              <span className="cluv-feed-period">{group.label}</span>
              <div className="cluv-feed-card">
                {group.items.map((item) => {
                  const dir = getCoinDirection(item.amount)
                  const signedText = formatSignedCredits(item.amount)
                  const actionTitle = getCoinActionTitle(item)

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="cluv-feed-item"
                      onClick={() => setSelectedTransaction(item)}
                      aria-label={`Rincian mutasi ${actionTitle}, ${signedText} Credits`}
                    >
                      <div className="cluv-feed-left">
                        <div
                          className={`cluv-card-icon-wrap is-sm ${
                            dir === 'credit' ? 'is-teal' : dir === 'debit' ? 'is-rose' : 'is-slate'
                          }`}
                        >
                          {dir === 'credit' ? (
                            <ArrowDownLeft size={16} />
                          ) : dir === 'debit' ? (
                            <ArrowUpRight size={16} />
                          ) : (
                            <Minus size={16} />
                          )}
                        </div>
                        <div className="cluv-feed-info">
                          <h4 className="cluv-feed-title">{actionTitle}</h4>
                          <span className="cluv-feed-meta cluv-tabular-nums">
                            {formatWibShortDate(item.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="cluv-feed-right">
                        <div className="cluv-feed-price-wrap">
                          <span
                            className={`cluv-feed-amount cluv-tabular-nums ${
                              dir === 'credit'
                                ? 'cluv-text-teal'
                                : dir === 'debit'
                                  ? 'cluv-text-rose'
                                  : 'cluv-text-muted'
                            }`}
                          >
                            {signedText} Credits
                          </span>
                          <span className="cluv-micro cluv-text-muted">
                            {getCoinTypeLabel(item.type, dir)}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {visibleLimit < filtered.length && (
        <div className="cluv-flex cluv-justify-center cluv-mt-5 cluv-mb-3">
          <Button
            variant="outline"
            size="md"
            radius="pill"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
            className="cluv-tabular-nums"
          >
            Muat Lebih Banyak ({filtered.length - visibleLimit} tersisa)
          </Button>
        </div>
      )}

      {isTruncated && !loading && !error && (
        <p className="cluv-micro cluv-text-muted cluv-text-center cluv-mt-2 cluv-tabular-nums">
          Ringkasan dibatasi {COIN_HISTORY_LIMIT} mutasi terbaru.
        </p>
      )}

      <CoinDetailSheet
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        onCopyId={(id) => void handleCopyId(id)}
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
