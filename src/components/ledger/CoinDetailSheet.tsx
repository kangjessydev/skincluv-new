// src/components/ledger/CoinDetailSheet.tsx
// BottomSheet rincian mutasi AI Credits (Invarian 23, 0 inline styles statis).

import { ArrowDownLeft, ArrowUpRight, Coins, Copy, Minus } from 'lucide-react'
import { Badge, BottomSheet, Button } from '@/components/ui'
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
      ? 'cluv-text-teal'
      : direction === 'debit'
        ? 'cluv-text-rose'
        : 'cluv-text-muted'

  return (
    <BottomSheet
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title={
        <div className="cluv-flex-row cluv-items-center cluv-gap-2.5">
          <div className="cluv-card-icon-wrap is-sm is-gold">
            <Coins size={18} />
          </div>
          <span className="cluv-title-card is-sm cluv-m-0">Rincian Mutasi AI Credits</span>
        </div>
      }
    >
      {transaction && (
        <div className="cluv-flex-col cluv-gap-4 cluv-pt-2">
          <div className="cluv-card cluv-text-center cluv-py-4 cluv-items-center cluv-gap-1">
            <span className="cluv-caption cluv-text-muted">Jumlah Perubahan</span>
            <div className={`cluv-receipt-hero-amount ${amountColorClass}`}>
              {formatSignedCredits(transaction.amount)} AI Credits
            </div>
            <div className="cluv-mt-1">
              {direction === 'credit' ? (
                <Badge variant="teal" icon={<ArrowDownLeft size={12} />}>
                  PEMASUKAN AI CREDITS
                </Badge>
              ) : direction === 'debit' ? (
                <Badge variant="rose" icon={<ArrowUpRight size={12} />}>
                  PENGELUARAN AI CREDITS
                </Badge>
              ) : (
                <Badge variant="slate" icon={<Minus size={12} />}>
                  MUTASI NETRAL
                </Badge>
              )}
            </div>
          </div>

          <div className="cluv-receipt-box">
            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Aktivitas / Fitur</span>
              <span className="cluv-receipt-val">{getCoinActionTitle(transaction)}</span>
            </div>

            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Jenis Mutasi</span>
              <span className="cluv-receipt-val">
                {getCoinTypeLabel(transaction.type, direction)}
              </span>
            </div>

            <div className="cluv-receipt-row">
              <span className="cluv-receipt-label">Waktu Transaksi</span>
              <span className="cluv-receipt-val cluv-tabular-nums">
                {formatWibBriefDate(transaction.created_at)}
              </span>
            </div>

            <div className="cluv-receipt-stacked">
              <div className="cluv-flex-row cluv-items-center cluv-justify-between">
                <span className="cluv-receipt-label">ID Transaksi</span>
                <button
                  type="button"
                  onClick={() => onCopyId(transaction.id)}
                  className="cluv-btn is-outline cluv-receipt-copy-btn"
                  title="Salin ID Transaksi"
                  aria-label="Salin ID Transaksi"
                >
                  <Copy size={11} />
                  <span>Salin</span>
                </button>
              </div>
              <span className="cluv-receipt-code">{transaction.id}</span>
            </div>
          </div>

          <div className="cluv-flex-col cluv-gap-2 cluv-mt-2">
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
