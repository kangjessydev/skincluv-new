import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, CreditCard } from 'lucide-react'
import { Badge, Button, Modal, type BadgeVariant } from '@/components/ui'
import { formatIdrCurrency, formatWibBriefDate } from '@/utils/ledgerFormatters'
import { formatTierDisplayName } from '@/utils/tierPromoHelpers'
import { isSafeTripayUrl } from '@/utils/tripayHelpers'
import { InvoiceResolutionBox } from './InvoiceResolutionBox'
import {
  getInvoiceStatusBadgeMeta,
  getSettlementLabelMeta,
  type ActionNotice,
  type AdminInvoiceRecord,
} from './types'

interface InvoiceDetailModalProps {
  invoice: AdminInvoiceRecord | null
  actionNotice: ActionNotice | null
  showSettleConfirm: boolean
  settleNotes: string
  isSyncingTripay: boolean
  isSubmittingSettle: boolean
  onClose: () => void
  onSyncTripay: () => void
  onToggleSettleConfirm: () => void
  onSettleNotesChange: (val: string) => void
  onCancelSettleConfirm: () => void
  onSubmitManualSettle: () => void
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

function getSettleVariant(cls: string): BadgeVariant {
  if (cls.includes('comped')) return 'teal'
  if (cls.includes('manual')) return 'purple'
  if (cls.includes('sync')) return 'info'
  return 'neutral'
}

export function InvoiceDetailModal({
  invoice,
  actionNotice,
  showSettleConfirm,
  settleNotes,
  isSyncingTripay,
  isSubmittingSettle,
  onClose,
  onSyncTripay,
  onToggleSettleConfirm,
  onSettleNotesChange,
  onCancelSettleConfirm,
  onSubmitManualSettle,
}: InvoiceDetailModalProps) {
  const [copiedText, setCopiedText] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setCopiedText(false)
  }, [invoice?.id])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const badgeMeta = invoice ? getInvoiceStatusBadgeMeta(invoice.status) : null
  const settleMeta =
    invoice && invoice.status === 'PAID' && invoice.settlement_type
      ? getSettlementLabelMeta(invoice.settlement_type)
      : null
  const isBusy = isSyncingTripay || isSubmittingSettle
  const isDeletedUser = invoice ? invoice.user_id === null : false
  const safeCheckoutUrl =
    invoice && isSafeTripayUrl(invoice.checkout_url) ? invoice.checkout_url : null

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedText(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedText(false), 2000)
    } catch {
      setCopiedText(false)
    }
  }

  return (
    <Modal
      open={Boolean(invoice)}
      onClose={() => {
        if (!isBusy) onClose()
      }}
      closeOnOutsideClick={!isBusy}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <CreditCard className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>Detail Tagihan Transaksi</span>
        </span>
      }
      footer={
        <Button variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
          Tutup
        </Button>
      }
    >
      {invoice && badgeMeta && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">Status Invoice</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge size="sm" variant={getStatusVariant(badgeMeta.kind)}>
                  {badgeMeta.label}
                </Badge>
                {settleMeta && (
                  <Badge size="sm" variant={getSettleVariant(settleMeta.className)}>
                    {settleMeta.longLabel}
                  </Badge>
                )}
              </div>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Total Tagihan:</span>
              <div className="mt-0.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {formatIdrCurrency(invoice.total_amount_idr ?? invoice.amount_idr)}
              </div>
            </div>
          </div>

          <InvoiceResolutionBox
            invoice={invoice}
            actionNotice={actionNotice}
            showSettleConfirm={showSettleConfirm}
            settleNotes={settleNotes}
            isSyncingTripay={isSyncingTripay}
            isSubmittingSettle={isSubmittingSettle}
            onSyncTripay={onSyncTripay}
            onToggleSettleConfirm={onToggleSettleConfirm}
            onSettleNotesChange={onSettleNotesChange}
            onCancelSettleConfirm={onCancelSettleConfirm}
            onSubmitManualSettle={onSubmitManualSettle}
          />

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Merchant Ref (Invoice ID)
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-semibold text-foreground break-all">
                  {invoice.merchant_ref}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(invoice.merchant_ref)}
                  title="Salin Merchant Ref"
                  aria-label="Salin Merchant Ref"
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {copiedText ? (
                    <Check className="h-3.5 w-3.5 text-brand-foreground" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Tripay Ref
              </span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {invoice.reference || '-'}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Nama Pelanggan
              </span>
              <span className="text-sm font-semibold text-foreground">
                {isDeletedUser
                  ? 'Akun Dihapus (UU PDP)'
                  : invoice.customerProfile?.full_name || '-'}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Username
              </span>
              <span className="text-sm text-muted-foreground">
                {isDeletedUser ? '@deleted' : `@${invoice.customerProfile?.username || '-'}`}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Paket Akses
              </span>
              <span className="text-sm font-bold text-brand-foreground">
                {formatTierDisplayName(invoice.plan)}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Waktu Dibuat
              </span>
              <span className="text-sm text-foreground tabular-nums">
                {formatWibBriefDate(invoice.created_at)}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Terakhir Diperbarui
              </span>
              <span className="text-sm text-foreground tabular-nums">
                {formatWibBriefDate(invoice.updated_at)}
              </span>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                User UID
              </span>
              <span className="font-mono text-[11px] text-muted-foreground break-all">
                {invoice.user_id || 'NULL (Akun Dihapus)'}
              </span>
            </div>
          </div>

          {safeCheckoutUrl && invoice.status === 'UNPAID' && (
            <Button
              href={safeCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="sm"
              block
              iconLeft={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Buka Halaman Checkout Tripay
            </Button>
          )}
        </div>
      )}
    </Modal>
  )
}
