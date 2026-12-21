import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Coins, Loader2, Minus, Sparkles, Zap } from 'lucide-react'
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
import { Alert, Button, Card, Toast, type ToastVariant } from '@/components/ui'
import { CoinDetailSheet } from '@/components/ledger/CoinDetailSheet'
import { LedgerFilterControls } from '@/components/ledger/LedgerFilterControls'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 15

export function CoinHistoryTab() {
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

  const filtered = useMemo(
    () =>
      transactions.filter((t) => {
        const dir = getCoinDirection(t.amount)
        if (filter === 'CREDIT') return dir === 'credit'
        if (filter === 'DEBIT') return dir === 'debit'
        return true
      }),
    [transactions, filter]
  )

  const visibleTransactions = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit])
  const groupedTransactions = useMemo(() => groupByWibMonth(visibleTransactions), [visibleTransactions])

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
    <div className="space-y-4">
      <Card variant="tinted" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>Total Saldo AI Credits</span>
            </span>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-3xl font-extrabold tracking-tight text-foreground">
                {(coinBalance?.balance ?? 0).toLocaleString('id-ID')}
              </span>
              <span className="text-sm font-semibold text-muted-foreground">Credits</span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            to="/missions"
            radius="pill"
            iconLeft={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            + Dapatkan Credits
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-brand-line/60 pt-3">
          <div className="space-y-0.5">
            <span className="block text-xs text-muted-foreground">Total Diperoleh</span>
            <span className="block text-sm font-bold text-brand-foreground tabular-nums">
              +{totalIncome.toLocaleString('id-ID')} Credits
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="block text-xs text-muted-foreground">Total Digunakan</span>
            <span className="block text-sm font-bold text-destructive tabular-nums">
              -{totalExpense.toLocaleString('id-ID')} Credits
            </span>
          </div>
        </div>
      </Card>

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

      <div className="flex flex-col gap-4">
        {loading ? (
          <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
            <p className="text-xs text-muted-foreground sm:text-sm">Memuat riwayat mutasi...</p>
          </Card>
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
          <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-soft text-gold">
              <Coins className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">Belum Ada Mutasi AI Credits</h3>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {filter === 'ALL'
                  ? 'Riwayat perolehan atau penggunaan AI Credits kamu akan tampil di sini.'
                  : 'Tidak ada mutasi untuk jenis yang dipilih.'}
              </p>
            </div>
            {filter === 'ALL' ? (
              <Button variant="primary" size="sm" to="/missions">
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
              >
                Lihat Semua Mutasi
              </Button>
            )}
          </Card>
        ) : (
          groupedTransactions.map((group) => (
            <div key={group.key} className="space-y-2">
              <span className="block px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </span>
              <Card size="none" className="divide-y divide-border overflow-hidden">
                {group.items.map((item) => {
                  const dir = getCoinDirection(item.amount)
                  const signedText = formatSignedCredits(item.amount)
                  const actionTitle = getCoinActionTitle(item)

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedTransaction(item)}
                      aria-label={`Rincian mutasi ${actionTitle}, ${signedText} Credits`}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                            dir === 'credit'
                              ? 'bg-brand-soft text-brand-foreground'
                              : dir === 'debit'
                                ? 'bg-danger-soft text-destructive'
                                : 'bg-secondary text-secondary-foreground'
                          )}
                        >
                          {dir === 'credit' ? (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          ) : dir === 'debit' ? (
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-foreground">{actionTitle}</h4>
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {formatWibShortDate(item.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span
                          className={cn(
                            'text-sm font-bold tabular-nums',
                            dir === 'credit'
                              ? 'text-brand-foreground'
                              : dir === 'debit'
                                ? 'text-destructive'
                                : 'text-muted-foreground'
                          )}
                        >
                          {signedText} Credits
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {getCoinTypeLabel(item.type, dir)}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </Card>
            </div>
          ))
        )}
      </div>

      {visibleLimit < filtered.length && (
        <div className="flex justify-center pt-1">
          <Button
            variant="outline"
            size="md"
            radius="pill"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
            className="tabular-nums"
          >
            Muat Lebih Banyak ({filtered.length - visibleLimit} tersisa)
          </Button>
        </div>
      )}

      {isTruncated && !loading && !error && (
        <p className="text-center text-xs text-muted-foreground tabular-nums">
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
