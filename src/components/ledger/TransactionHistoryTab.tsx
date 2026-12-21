import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Crown, Loader2, ShoppingBag } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { TRANSACTION_HISTORY_LIMIT, useTransactionHistory } from '@/hooks/useTransactionHistory'
import {
  getInvoiceAmounts,
  getInvoiceEffectiveStatus,
  getInvoicePlanTitle,
  getInvoiceStatusMeta,
  matchesInvoiceFilterAndSearch,
  type InvoiceFilter,
} from '@/utils/invoiceHistoryHelpers'
import { formatIdrCurrency, formatWibShortDate, groupByWibMonth } from '@/utils/ledgerFormatters'
import { copyTextSafely, type InvoiceRecord } from '@/utils/tripayHelpers'
import { Alert, Badge, Button, Card, Toast, type ToastVariant } from '@/components/ui'
import { InvoiceDetailSheet } from '@/components/ledger/InvoiceDetailSheet'
import { LedgerFilterControls } from '@/components/ledger/LedgerFilterControls'
import { cn } from '@/lib/utils'

const ICON_TONE_CLASSES: Record<string, string> = {
  'is-teal': 'bg-brand-soft text-brand-foreground',
  'is-gold': 'bg-gold-soft text-gold',
  'is-rose': 'bg-danger-soft text-destructive',
  'is-slate': 'bg-secondary text-secondary-foreground',
}

export function TransactionHistoryTab() {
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

  const groupedInvoices = useMemo(() => groupByWibMonth(filteredInvoices), [filteredInvoices])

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
    <div className="space-y-4">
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

      <div className="flex flex-col gap-4">
        {loading ? (
          <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
            <p className="text-xs text-muted-foreground sm:text-sm">Memuat riwayat tagihan...</p>
          </Card>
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
          <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-foreground">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">Belum Ada Tagihan</h3>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {searchQuery
                  ? `Tidak ditemukan tagihan dengan kata kunci "${searchQuery}".`
                  : filter === 'all'
                    ? 'Kamu belum memiliki riwayat tagihan paket akses di Skincluv.'
                    : 'Tidak ada tagihan untuk status yang dipilih.'}
              </p>
            </div>
            {searchQuery ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('')
                  setFilter('all')
                }}
              >
                Reset Pencarian
              </Button>
            ) : filter === 'all' ? (
              <Button variant="primary" size="sm" to="/paket">
                Lihat Paket Akses
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                Lihat Semua Tagihan
              </Button>
            )}
          </Card>
        ) : (
          groupedInvoices.map((group) => (
            <div key={group.key} className="space-y-2">
              <span className="block px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </span>
              <Card size="none" className="divide-y divide-border overflow-hidden">
                {group.items.map((inv) => {
                  const eff = getInvoiceEffectiveStatus(inv, settlementPendingIds[inv.id])
                  const meta = getInvoiceStatusMeta(eff)
                  const planTitle = getInvoicePlanTitle(inv.plan)
                  const { primaryAmount } = getInvoiceAmounts(inv)

                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      aria-label={`Rincian tagihan ${planTitle}, ${formatIdrCurrency(primaryAmount)}`}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                            ICON_TONE_CLASSES[meta.iconTone] ?? 'bg-secondary text-secondary-foreground'
                          )}
                        >
                          <Crown className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-foreground">{planTitle}</h4>
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {formatWibShortDate(inv.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {formatIdrCurrency(primaryAmount)}
                        </span>
                        <Badge
                          variant={meta.badgeVariant}
                          size="sm"
                          icon={
                            eff === 'PAID' ? (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            ) : eff === 'UNPAID' || eff === 'SETTLEMENT_PENDING' ? (
                              <Clock className="h-3 w-3" aria-hidden="true" />
                            ) : undefined
                          }
                        >
                          {meta.shortLabel}
                        </Badge>
                      </div>
                    </button>
                  )
                })}
              </Card>
            </div>
          ))
        )}

        {isTruncated && !loading && !error && (
          <p className="text-center text-xs text-muted-foreground tabular-nums">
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
