import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Coins, Crown, Sparkles, Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from './Badge'
import { Button } from './Button'
import { Modal } from './Modal'

export interface CoinConfirmModalProps {
  isOpen: boolean
  coinCost: number
  currentBalance: number
  featureName?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function CoinConfirmModal({
  isOpen,
  coinCost,
  currentBalance,
  featureName = 'fitur ini',
  onConfirm,
  onCancel,
}: CoinConfirmModalProps) {
  const navigate = useNavigate()

  const balanceAfter = currentBalance - coinCost
  const isInsufficient = balanceAfter < 0

  const goTo = (path: string) => {
    onCancel()
    navigate(path)
  }

  return (
    <Modal
      open={isOpen}
      onClose={onCancel}
      size="sm"
      title={
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              isInsufficient
                ? 'border-destructive/25 bg-danger-soft text-destructive'
                : 'border-gold-line bg-gold-soft text-gold'
            )}
          >
            {isInsufficient ? (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Coins className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <span>{isInsufficient ? 'Credits Kamu Tidak Cukup' : 'Gunakan Credits'}</span>
        </div>
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onCancel}>
            {isInsufficient ? 'Nanti Saja' : 'Batal'}
          </Button>
          {!isInsufficient && (
            <Button
              variant="primary"
              size="sm"
              iconLeft={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onConfirm}
            >
              Gunakan {coinCost} Credits
            </Button>
          )}
        </>
      }
    >
      {isInsufficient ? (
        <div className="flex flex-col gap-3">
          <Badge variant="destructive" size="sm" className="w-fit" icon={<Coins className="h-3 w-3" aria-hidden="true" />}>
            Saldo Tidak Mencukupi
          </Badge>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Fitur <strong className="text-foreground">{featureName}</strong> membutuhkan{' '}
            <span className="font-bold text-foreground tabular-nums">{coinCost} Credits</span>,
            sedangkan saldo kamu saat ini{' '}
            <span className="font-bold text-foreground tabular-nums">{currentBalance} Credits</span>.
          </p>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => goTo('/missions')}
              className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-brand-line hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-foreground">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h4 className="text-sm font-bold text-foreground">Kerjakan Misi Harian</h4>
                  <Badge variant="success" size="sm">
                    GRATIS
                  </Badge>
                </div>
                <p className="text-xs leading-snug text-muted-foreground">
                  Dapatkan Credits gratis setiap hari dari check-in &amp; misi skincare.
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => goTo('/paket')}
              className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-gold-line bg-gold-soft/50 p-3 text-left transition-colors hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold ring-1 ring-gold-line">
                <Crown className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h4 className="text-sm font-bold text-foreground">Tingkatkan ke Glow / PRO</h4>
                  <Badge variant="gold" size="sm">
                    KUOTA AI
                  </Badge>
                </div>
                <p className="text-xs leading-snug text-muted-foreground">
                  Nikmati kuota bulanan AI tanpa perlu khawatir saldo Credits habis.
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Kamu akan menggunakan Credits untuk mengakses{' '}
            <strong className="text-foreground">{featureName}</strong>.
          </p>

          <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              <span>Biaya penggunaan</span>
              <span className="font-semibold text-destructive tabular-nums">-{coinCost} Credits</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              <span>Saldo kamu</span>
              <span className="font-semibold text-foreground tabular-nums">
                {currentBalance} Credits
              </span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between gap-2 font-bold text-foreground">
              <span>Sisa setelah pemotongan</span>
              <span className="text-brand-foreground tabular-nums">{balanceAfter} Credits</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
