import { Pencil, Trash2 } from 'lucide-react'
import { Badge, Button, Card, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { cn } from '@/lib/utils'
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

function getCatVariant(cat: string): BadgeVariant {
  if (cat === 'llm') return 'teal'
  if (cat === 'search') return 'info'
  if (cat === 'infra') return 'purple'
  return 'neutral'
}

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

  const chipClass = (active: boolean) =>
    cn(
      'inline-flex h-7.5 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active
        ? 'border-brand-line bg-brand-soft text-brand-foreground'
        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
    )

  const columns: readonly DataTableColumn<ProviderDepositRecord>[] = [
    {
      key: 'deposited_at',
      header: 'Tanggal Deposit',
      numeric: true,
      className: 'whitespace-nowrap',
      render: (d) => formatWibBriefDate(d.deposited_at),
    },
    {
      key: 'provider',
      header: 'Provider / Vendor',
      render: (d) => {
        const cat = d.providerMeta?.category || 'other'
        const provName = d.providerMeta?.name || d.provider_id.toUpperCase()
        return (
          <div className="space-y-0.5">
            <Badge size="sm" variant={getCatVariant(cat)}>
              {provName}
            </Badge>
            <div className="font-mono text-[10px] text-muted-foreground">{cat.toUpperCase()}</div>
          </div>
        )
      },
    },
    {
      key: 'amount_paid_idr',
      header: 'Pembayaran (IDR)',
      numeric: true,
      className: 'whitespace-nowrap',
      render: (d) => <strong>{formatIdrCurrency(Math.round(d.amount_paid_idr))}</strong>,
    },
    {
      key: 'credited',
      header: 'Kredit Masuk',
      numeric: true,
      render: (d) => (
        <div>
          {d.credited_amount_usd > 0 && (
            <div className="font-semibold">{formatUsd(d.credited_amount_usd)} USD</div>
          )}
          {d.credited_tokens > 0 && (
            <div className="font-mono text-[11px] text-muted-foreground">
              +{d.credited_tokens.toLocaleString('id-ID')} tokens
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'rate',
      header: 'Kurs Efektif',
      numeric: true,
      className: 'whitespace-nowrap',
      render: (d) => {
        const rate =
          d.effective_rate_idr && d.effective_rate_idr > 0
            ? d.effective_rate_idr
            : d.credited_amount_usd > 0
              ? Math.round(d.amount_paid_idr / d.credited_amount_usd)
              : null
        return rate !== null ? (
          <Badge size="sm" variant="neutral" className="tabular-nums">
            {formatIdrCurrency(Math.round(rate))} / $
          </Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      },
    },
    {
      key: 'invoice',
      header: 'Invoice & Metode',
      render: (d) => (
        <div>
          <div className="text-xs font-medium text-foreground">{d.invoice_number || '-'}</div>
          <div className="text-[11px] text-muted-foreground">{d.payment_method || '-'}</div>
        </div>
      ),
    },
    {
      key: 'notes',
      header: 'Catatan',
      className: 'max-w-[180px] truncate text-xs text-muted-foreground',
      render: (d) => <span title={d.notes || undefined}>{d.notes || '-'}</span>,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (d) => {
        const provName = d.providerMeta?.name || d.provider_id.toUpperCase()
        return (
          <div className="flex flex-row items-center justify-end gap-1.5 whitespace-nowrap">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onEdit(d)}
              aria-label={`Edit deposit ${provName}`}
              title="Edit catatan deposit"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              variant="danger-outline"
              size="icon-sm"
              onClick={() => onRequestDelete(d)}
              aria-label={`Hapus deposit ${provName}`}
              title="Hapus catatan deposit"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <Card size="none" className="overflow-hidden" aria-label="Riwayat deposit provider">
      <div className="flex flex-col gap-3 border-b border-border p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Riwayat Deposit Provider AI &amp; Vendor Operasional
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Daftar transaksi penyetoran kas riil beserta kurs efektif tiap faktur (WIB).
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter riwayat berdasarkan provider"
        >
          <button
            type="button"
            className={chipClass(depositFilter === 'all')}
            onClick={() => onFilterChange('all')}
          >
            Semua
          </button>
          {visibleProviders.map((p) => (
            <button
              key={p.id}
              type="button"
              className={chipClass(depositFilter === p.id)}
              onClick={() => onFilterChange(p.id)}
            >
              {p.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3">
        <DataTable
          caption="Riwayat deposit provider"
          columns={columns}
          data={deposits}
          rowKey={(d) => d.id}
          loading={isDepositsLoading && deposits.length === 0}
          emptyState={
            depositFilter === 'all'
              ? 'Belum ada catatan deposit tersimpan. Klik "Catat Deposit Provider" untuk menambah data.'
              : 'Belum ada catatan deposit untuk provider terpilih.'
          }
          mobileCardRender={(d) => {
            const provName = d.providerMeta?.name || d.provider_id.toUpperCase()
            const cat = d.providerMeta?.category || 'other'
            return (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <Badge size="sm" variant={getCatVariant(cat)}>
                      {provName}
                    </Badge>
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      {formatWibBriefDate(d.deposited_at)}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-foreground">
                      {formatIdrCurrency(Math.round(d.amount_paid_idr))}
                    </div>
                    {d.credited_amount_usd > 0 && (
                      <div className="text-[11px] text-muted-foreground">
                        {formatUsd(d.credited_amount_usd)} USD
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(d)}
                    iconLeft={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="sm"
                    onClick={() => onRequestDelete(d)}
                    iconLeft={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            )
          }}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {deposits.length.toLocaleString('id-ID')} dari{' '}
            {totalDepositsCount.toLocaleString('id-ID')} catatan deposit
          </span>
          {hasMoreDeposits && (
            <Button
              variant="outline"
              size="sm"
              loading={isDepositsLoading}
              onClick={onLoadMore}
            >
              Muat Lebih Banyak
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
