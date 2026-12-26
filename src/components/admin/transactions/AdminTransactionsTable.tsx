import { useMemo } from 'react'
import { CheckCircle2, Clock, Eye, RotateCcw, TimerOff, User, XCircle } from 'lucide-react'
import { Badge, Button, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { formatTierDisplayName } from '@/utils/tierPromoHelpers'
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

function getStatusVariant(kind: 'paid' | 'unpaid' | 'expired' | 'refund' | 'failed'): BadgeVariant {
  switch (kind) {
    case 'paid':
      return 'teal'
    case 'unpaid':
      return 'gold'
    case 'expired':
      return 'neutral'
    case 'refund':
      return 'purple'
    default:
      return 'rose'
  }
}

function renderStatusIcon(kind: 'paid' | 'unpaid' | 'expired' | 'refund' | 'failed') {
  switch (kind) {
    case 'paid':
      return <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
    case 'unpaid':
      return <Clock className="h-3 w-3" aria-hidden="true" />
    case 'expired':
      return <TimerOff className="h-3 w-3" aria-hidden="true" />
    case 'refund':
      return <RotateCcw className="h-3 w-3" aria-hidden="true" />
    default:
      return <XCircle className="h-3 w-3" aria-hidden="true" />
  }
}

function getSettleVariant(cls: string): BadgeVariant {
  if (cls.includes('comped')) return 'teal'
  if (cls.includes('manual')) return 'purple'
  if (cls.includes('sync')) return 'info'
  return 'neutral'
}

function getPlanBadgeVariant(plan: string): BadgeVariant {
  const norm = plan.trim().toLowerCase()
  if (norm === 'comply_monthly' || norm === 'comply') return 'teal'
  if (norm === 'brand_suite_monthly' || norm === 'brand_suite') return 'purple'
  if (norm === 'glow') return 'gold'
  return 'purple'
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
  const columns = useMemo<readonly DataTableColumn<AdminInvoiceRecord>[]>(
    () => [
      {
        key: 'created_at',
        header: 'Waktu & Tanggal',
        numeric: true,
        className: 'text-muted-foreground whitespace-nowrap',
        render: (inv) => formatWibBriefDate(inv.created_at),
      },
      {
        key: 'merchant_ref',
        header: 'Invoice Ref',
        render: (inv) => (
          <div>
            <div className="font-mono text-xs font-semibold text-foreground">{inv.merchant_ref}</div>
            {inv.reference && (
              <div className="font-mono text-[11px] text-muted-foreground">
                Ref: {inv.reference}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'customer',
        header: 'Pengguna',
        render: (inv) => {
          const isDeletedUser = inv.user_id === null
          const displayName = isDeletedUser
            ? 'Akun Dihapus (UU PDP)'
            : inv.customerProfile?.full_name || 'Pelanggan Skincluv'
          const displayHandle = isDeletedUser
            ? '@deleted'
            : `@${inv.customerProfile?.username || 'user'}`
          return (
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
              >
                <User className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <span className="block truncate font-semibold text-foreground">{displayName}</span>
                <span className="block truncate text-xs text-muted-foreground">{displayHandle}</span>
              </div>
            </div>
          )
        },
      },
      {
        key: 'plan',
        header: 'Paket Akses',
        render: (inv) => (
          <Badge size="sm" variant={getPlanBadgeVariant(inv.plan)}>
            {formatTierDisplayName(inv.plan)}
          </Badge>
        ),
      },
      {
        key: 'amount',
        header: 'Nominal (Rp)',
        numeric: true,
        className: 'font-bold whitespace-nowrap',
        render: (inv) => formatIdrCurrency(inv.total_amount_idr ?? inv.amount_idr),
      },
      {
        key: 'status',
        header: 'Status',
        render: (inv) => {
          const badgeMeta = getInvoiceStatusBadgeMeta(inv.status)
          const settleMeta =
            inv.status === 'PAID' && inv.settlement_type
              ? getSettlementLabelMeta(inv.settlement_type)
              : null
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                size="sm"
                variant={getStatusVariant(badgeMeta.kind)}
                icon={renderStatusIcon(badgeMeta.kind)}
              >
                {badgeMeta.label}
              </Badge>
              {settleMeta && (
                <Badge size="sm" variant={getSettleVariant(settleMeta.className)}>
                  {settleMeta.shortLabel}
                </Badge>
              )}
            </div>
          )
        },
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap',
        render: (inv) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSelectInvoice(inv)}
            iconLeft={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Rincian
          </Button>
        ),
      },
    ],
    [onSelectInvoice]
  )

  return (
    <div className="space-y-3">
      <DataTable
        caption="Daftar tagihan Tripay"
        columns={columns}
        data={invoices}
        rowKey={(inv) => inv.id}
        loading={isLoading}
        emptyState="Tidak ada tagihan yang cocok dengan filter saat ini."
        mobileCardRender={(inv) => {
          const badgeMeta = getInvoiceStatusBadgeMeta(inv.status)
          const isDeletedUser = inv.user_id === null
          const displayName = isDeletedUser
            ? 'Akun Dihapus (UU PDP)'
            : inv.customerProfile?.full_name || 'Pelanggan Skincluv'
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-foreground">{displayName}</div>
                  <div className="font-mono text-xs text-muted-foreground">{inv.merchant_ref}</div>
                </div>
                <Badge
                  size="sm"
                  variant={getStatusVariant(badgeMeta.kind)}
                  icon={renderStatusIcon(badgeMeta.kind)}
                >
                  {badgeMeta.label}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs">
                <Badge size="sm" variant={getPlanBadgeVariant(inv.plan)}>
                  {formatTierDisplayName(inv.plan)}
                </Badge>
                <span className="font-bold text-foreground tabular-nums">
                  {formatIdrCurrency(inv.total_amount_idr ?? inv.amount_idr)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatWibBriefDate(inv.created_at)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectInvoice(inv)}
                  iconLeft={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Rincian
                </Button>
              </div>
            </div>
          )
        }}
      />

      {totalCount !== null && totalCount > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {invoices.length} dari {loadedCount} tagihan dimuat (total{' '}
            {totalCount.toLocaleString('id-ID')})
          </span>
          {hasMoreInvoices && (
            <Button variant="outline" size="sm" disabled={isLoading} onClick={onLoadMore}>
              Muat {INVOICES_PAGE_SIZE} Tagihan Lagi
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
