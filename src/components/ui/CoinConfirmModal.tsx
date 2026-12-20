// src/components/ui/CoinConfirmModal.tsx
// Modal konfirmasi penggunaan Credits & edukasi saldo kurang (Radix Modal + native button).

import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Coins, Crown, Sparkles, Trophy } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'
import '@/styles/scan-modals.css'

interface CoinConfirmModalProps {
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
        <div className="cluv-flex-row cluv-items-center cluv-gap-3">
          <div className={`coin-modal-icon ${isInsufficient ? 'insufficient' : ''}`}>
            {isInsufficient ? <AlertTriangle size={20} aria-hidden="true" /> : <Coins size={20} aria-hidden="true" />}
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
              iconLeft={<Sparkles size={15} aria-hidden="true" />}
              onClick={onConfirm}
            >
              Gunakan {coinCost} Credits
            </Button>
          )}
        </>
      }
    >
      {isInsufficient ? (
        <div className="cluv-flex-col cluv-gap-3">
          <div className="modal-badge-pill insufficient-badge">
            <Coins size={12} aria-hidden="true" />
            <span>Saldo Tidak Mencukupi</span>
          </div>
          <p className="modal-desc">
            Fitur <strong>{featureName}</strong> membutuhkan{' '}
            <span className="text-highlight cluv-tabular-nums">{coinCost} Credits</span>, sedangkan
            saldo kamu saat ini{' '}
            <span className="text-highlight cluv-tabular-nums">{currentBalance} Credits</span>.
          </p>

          <div className="insufficient-options">
            <button
              type="button"
              className="option-card mission-card"
              onClick={() => goTo('/missions')}
            >
              <div className="option-icon-box trophy-bg">
                <Trophy size={20} aria-hidden="true" />
              </div>
              <div className="option-info">
                <div className="option-title-row">
                  <h4>Kerjakan Misi Harian</h4>
                  <span className="badge-free-pill">GRATIS</span>
                </div>
                <p>Dapatkan Credits gratis setiap hari dari check-in &amp; misi skincare.</p>
              </div>
              <span className="option-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </button>

            <button
              type="button"
              className="option-card upgrade-card"
              onClick={() => goTo('/paket')}
            >
              <div className="option-icon-box crown-bg">
                <Crown size={20} aria-hidden="true" />
              </div>
              <div className="option-info">
                <div className="option-title-row">
                  <h4>Tingkatkan ke Glow / PRO</h4>
                  <span className="badge-pro-pill">KUOTA AI</span>
                </div>
                <p>Nikmati kuota bulanan AI tanpa perlu khawatir saldo Credits habis.</p>
              </div>
              <span className="option-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="cluv-flex-col cluv-gap-3">
          <p className="modal-desc">
            Kamu akan menggunakan Credits untuk mengakses <strong>{featureName}</strong>.
          </p>

          <div className="coin-breakdown">
            <div className="breakdown-row">
              <span>Biaya penggunaan</span>
              <span className="breakdown-cost cluv-tabular-nums">-{coinCost} Credits</span>
            </div>
            <div className="breakdown-row">
              <span>Saldo kamu</span>
              <span className="cluv-tabular-nums">{currentBalance} Credits</span>
            </div>
            <div className="breakdown-divider" />
            <div className="breakdown-row breakdown-result">
              <span>Sisa setelah pemotongan</span>
              <span className="text-success cluv-tabular-nums">{balanceAfter} Credits</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
