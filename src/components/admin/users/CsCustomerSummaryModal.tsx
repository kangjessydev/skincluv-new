import { AlertCircle, Coins, Loader2, UserCheck, Zap } from 'lucide-react'
import { Alert, Badge, Button, DataTable, Modal, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { formatSignedCredits, getCoinDirection, getCoinTypeLabel } from '@/utils/coinLedgerHelpers'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import {
  getCsSubStatusMeta,
  type AdminUserItem,
  type CsCoinTxItem,
  type CsCustomerSummary,
  type CsInvoiceItem,
} from './types'

interface CsCustomerSummaryModalProps {
  user: AdminUserItem | null
  summary: CsCustomerSummary | null
  isLoading: boolean
  errorMessage: string | null
  onClose: () => void
}

function getInvoiceBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'PAID':
      return 'teal'
    case 'UNPAID':
      return 'gold'
    case 'REFUND':
      return 'purple'
    case 'EXPIRED':
      return 'neutral'
    default:
      return 'rose'
  }
}

function mapSubStatusVariant(badgeClass: string): BadgeVariant {
  if (badgeClass.includes('teal')) return 'teal'
  if (badgeClass.includes('gold')) return 'gold'
  if (badgeClass.includes('rose')) return 'rose'
  return 'neutral'
}

const invoiceColumns: readonly DataTableColumn<CsInvoiceItem>[] = [
  {
    key: 'ref',
    header: 'Ref / Invoice',
    className: 'font-mono text-xs whitespace-nowrap',
    render: (inv) => inv.reference || inv.tripay_reference || inv.merchant_ref || '-',
  },
  { key: 'plan', header: 'Paket', render: (inv) => inv.plan },
  {
    key: 'amount',
    header: 'Nominal',
    align: 'right',
    numeric: true,
    className: 'whitespace-nowrap',
    render: (inv) => formatIdrCurrency(inv.amount_idr),
  },
  {
    key: 'status',
    header: 'Status',
    align: 'center',
    render: (inv) => (
      <Badge size="sm" variant={getInvoiceBadgeVariant(inv.status)}>
        {inv.status}
      </Badge>
    ),
  },
  {
    key: 'created_at',
    header: 'Tanggal',
    align: 'right',
    numeric: true,
    className: 'text-muted-foreground whitespace-nowrap',
    render: (inv) =>
      new Date(inv.created_at).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
      }),
  },
]

const coinTxColumns: readonly DataTableColumn<CsCoinTxItem>[] = [
  {
    key: 'amount',
    header: 'Jumlah',
    numeric: true,
    className: 'font-bold whitespace-nowrap',
    render: (tx) => (
      <span
        className={
          tx.amount > 0
            ? 'text-brand-foreground'
            : tx.amount < 0
              ? 'text-destructive'
              : 'text-muted-foreground'
        }
      >
        {formatSignedCredits(tx.amount)}
      </span>
    ),
  },
  { key: 'type', header: 'Tipe', render: (tx) => getCoinTypeLabel(tx.type, getCoinDirection(tx.amount)) },
  {
    key: 'notes',
    header: 'Keterangan',
    className: 'text-muted-foreground',
    render: (tx) => tx.notes || '-',
  },
  {
    key: 'created_at',
    header: 'Tanggal',
    align: 'right',
    numeric: true,
    className: 'text-muted-foreground whitespace-nowrap',
    render: (tx) =>
      new Date(tx.created_at).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
      }),
  },
]

export function CsCustomerSummaryModal({
  user,
  summary,
  isLoading,
  errorMessage,
  onClose,
}: CsCustomerSummaryModalProps) {
  const subMeta = getCsSubStatusMeta(summary?.subscription.status)

  return (
    <Modal
      open={Boolean(user)}
      onClose={() => {
        if (!isLoading) onClose()
      }}
      closeOnOutsideClick={!isLoading}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <UserCheck className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>Ringkasan Bantuan CS</span>
        </span>
      }
      description="Ringkasan pembayaran, paket, dan saldo tanpa menampilkan foto wajah atau hasil scan."
      footer={
        <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
          Tutup
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          <span className="text-xs text-muted-foreground">Memuat data ringkasan pelanggan…</span>
        </div>
      ) : summary ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-foreground"
              >
                {summary.full_name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-foreground">
                  {summary.full_name || 'Pelanggan Skincluv'}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  @{summary.username || 'user'} · Terdaftar sejak{' '}
                  {summary.registered_at
                    ? new Date(summary.registered_at).toLocaleDateString('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        dateStyle: 'medium',
                      })
                    : '-'}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span className="text-[11px] font-medium text-muted-foreground">Status Paket:</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-foreground">
                  {summary.subscription.tier_name}
                </span>
                <Badge size="sm" variant={mapSubStatusVariant(subMeta.badgeClass)}>
                  {subMeta.label}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-gold-line bg-gold-soft/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gold">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" /> Saldo AI Credits
              </div>
              <div className="mt-1 text-xl font-bold text-foreground tabular-nums">
                {summary.coin_balance.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-medium text-muted-foreground">Credits</span>
              </div>
            </div>
            <div className="rounded-xl border border-brand-line bg-brand-soft/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-foreground">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Masa Berlaku Paket
              </div>
              <div className="mt-1 text-base font-bold text-foreground tabular-nums">
                {summary.subscription.expires_at
                  ? new Date(summary.subscription.expires_at).toLocaleDateString('id-ID', {
                      timeZone: 'Asia/Jakarta',
                      dateStyle: 'medium',
                    })
                  : 'Tidak ada batas'}
              </div>
            </div>
          </div>

          {summary.quota_summary.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Pemakaian Kuota Paket Aktif
              </h4>
              <div className="flex flex-wrap gap-2">
                {summary.quota_summary.map((q) => (
                  <div
                    key={q.feature_slug}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5 text-xs tabular-nums"
                  >
                    <strong className="font-semibold text-foreground">{q.feature_name}:</strong>
                    <span className="text-muted-foreground">{q.used_count}x dipakai</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Riwayat Tagihan Tripay (Maks 10 Terakhir)
            </h4>
            {summary.recent_invoices.length > 0 ? (
              <DataTable
                columns={invoiceColumns}
                data={summary.recent_invoices}
                rowKey={(inv) =>
                  `${inv.merchant_ref || inv.reference || 'inv'}-${inv.created_at}`
                }
              />
            ) : (
              <p className="text-xs text-muted-foreground">Belum ada riwayat tagihan Tripay.</p>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Riwayat Mutasi AI Credits Terakhir
            </h4>
            {summary.recent_coin_transactions.length > 0 ? (
              <DataTable
                columns={coinTxColumns}
                data={summary.recent_coin_transactions}
                rowKey={(tx) => `${tx.type}-${tx.created_at}-${tx.amount}`}
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                Belum ada mutasi AI Credits tercatat.
              </p>
            )}
          </div>

          <Alert variant="info" compact>
            <strong>Privasi Terjaga:</strong> Foto wajah, hasil scan kulit, dan isi percakapan AI
            pengguna tidak ditampilkan di layar CS sesuai perlindungan data pribadi (UU PDP No.
            27/2022).
          </Alert>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <AlertCircle className="h-7 w-7 text-gold" aria-hidden="true" />
          <strong className="text-sm font-bold text-foreground">
            Gagal memuat ringkasan pelanggan
          </strong>
          <p className="max-w-sm text-xs text-muted-foreground">
            {errorMessage ||
              'Tidak ada data ringkasan yang dapat ditampilkan. Pastikan Anda memiliki akses Customer Support atau Administrator.'}
          </p>
        </div>
      )}
    </Modal>
  )
}
