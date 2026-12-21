// src/components/ledger/CoinDetailSheet.tsx
// BottomSheet rincian mutasi AI Credits (Invarian 23, 0 inline styles statis).

import { ArrowDownLeft, ArrowUpRight, Coins, Copy, Minus } from 'lucide-react'
import { Badge, BottomSheet, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  formatSignedCredits,
  getCoinActionTitle,
  getCoinDirection,
  getCoinTypeLabel,
  type CoinTransactionRow,
} from '@/utils/coinLedgerHelpers'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'

interface CoinDetailSheetProps {
  transaction: CoinTransactionRow | null
  onClose: () => void
  onCopyId: (id: string) => void
}

export function CoinDetailSheet({
  transaction,
  onClose,
  onCopyId,
}: CoinDetailSheetProps) {
  const direction = transaction ? getCoinDirection(transaction.amount) : 'neutral'
  const amountColorClass =
    direction === 'credit'
      ? 'text-primary'
      : direction === 'debit'
        ? 'text-destructive'
        : 'text-muted-foreground'

  return (
    <BottomSheet
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold">
            <Coins className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Rincian Mutasi AI Credits</span>
        </span>
      }
    >
      {transaction && (
        <div className="flex flex-col gap-4 pt-1">
          <Card size="sm" className="flex flex-col items-center gap-1.5 text-center">
            <span className="text-xs text-muted-foreground">Jumlah Perubahan</span>
            <div className={cn('font-display text-2xl font-extrabold tabular-nums', amountColorClass)}>
              {formatSignedCredits(transaction.amount)} AI Credits
            </div>
            <div className="pt-1">
              {direction === 'credit' ? (
                <Badge variant="brand" icon={<ArrowDownLeft className="h-3 w-3" aria-hidden="true" />}>
                  PEMASUKAN AI CREDITS
                </Badge>
              ) : direction === 'debit' ? (
                <Badge variant="destructive" icon={<ArrowUpRight className="h-3 w-3" aria-hidden="true" />}>
                  PENGELUARAN AI CREDITS
                </Badge>
              ) : (
                <Badge variant="secondary" icon={<Minus className="h-3 w-3" aria-hidden="true" />}>
                  MUTASI NETRAL
                </Badge>
              )}
            </div>
          </Card>

          <div className="divide-y divide-border/70 rounded-2xl border border-border bg-muted/30 px-4">
            <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Aktivitas / Fitur</span>
              <span className="text-right font-semibold text-foreground">
                {getCoinActionTitle(transaction)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Jenis Mutasi</span>
              <span className="text-right font-semibold text-foreground">
                {getCoinTypeLabel(transaction.type, direction)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <span className="text-muted-foreground">Waktu Transaksi</span>
              <span className="text-right font-semibold text-foreground tabular-nums">
                {formatWibBriefDate(transaction.created_at)}
              </span>
            </div>

            <div className="space-y-1.5 py-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">ID Transaksi</span>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<Copy className="h-3 w-3" aria-hidden="true" />}
                  onClick={() => onCopyId(transaction.id)}
                  title="Salin ID Transaksi"
                  aria-label="Salin ID Transaksi"
                >
                  Salin
                </Button>
              </div>
              <span className="block break-all rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                {transaction.id}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Button variant="primary" to="/missions" block>
              Kumpulkan Lebih Banyak AI Credits
            </Button>
            <Button variant="outline" onClick={onClose} block>
              Tutup
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  )
}
