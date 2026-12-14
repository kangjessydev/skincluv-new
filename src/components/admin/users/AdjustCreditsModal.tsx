import { useEffect, useId, useState } from 'react'
import { Coins, X } from 'lucide-react'
import { Alert } from '@/components/ui'
import type { AdminUserItem } from './types'

interface AdjustCreditsModalProps {
  user: AdminUserItem | null
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (user: AdminUserItem, amount: number, reason: string) => Promise<boolean>
}

export function AdjustCreditsModal({
  user,
  isSubmitting,
  onClose,
  onSubmit,
}: AdjustCreditsModalProps) {
  const [amountInput, setAmountInput] = useState('5')
  const [reason, setReason] = useState('Kompensasi / Penyesuaian CS')
  const titleId = useId()
  const amountFieldId = useId()
  const reasonFieldId = useId()

  useEffect(() => {
    if (user) {
      setAmountInput('5')
      setReason('Kompensasi / Penyesuaian CS')
    }
  }, [user])

  if (!user) return null

  const trimmed = amountInput.trim()
  const parsedAmount = /^-?\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null
  const isZeroOrInvalid = parsedAmount === null || parsedAmount === 0
  const isZeroFloorBlocked = user.balance === 0 && parsedAmount !== null && parsedAmount < 0
  const simulatedBalance =
    parsedAmount !== null ? Math.max(0, user.balance + parsedAmount) : user.balance

  const handleStep = (delta: number) => {
    const base = parsedAmount ?? 0
    setAmountInput(String(base + delta))
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isZeroOrInvalid || isZeroFloorBlocked || parsedAmount === null) return
    await onSubmit(user, parsedAmount, reason)
  }

  return (
    <div
      className="cluv-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cluv-modal-box is-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <Coins size={18} className="cluv-text-gold" />
            <h3 id={titleId} className="cluv-modal-title">
              Koreksi Saldo AI Credits
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup modal koreksi saldo"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="cluv-modal-body">
            <div className="admin-user-target-banner">
              <div className="admin-user-avatar sm" aria-hidden="true">
                {user.full_name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <span className="admin-user-name">
                  {user.full_name || user.username || 'Pelanggan Skincluv'}
                </span>
                <span className="cluv-caption cluv-text-muted">
                  Saldo saat ini:{' '}
                  <strong className="cluv-text-teal cluv-tabular-nums">
                    {user.balance.toLocaleString('id-ID')} AI Credits
                  </strong>
                </span>
              </div>
            </div>

            {isZeroFloorBlocked && (
              <Alert variant="warning" compact>
                Saldo pengguna sudah 0 AI Credits dan tidak dapat dikurangi lagi.
              </Alert>
            )}

            <div className="cluv-field">
              <label htmlFor={amountFieldId} className="admin-field-label">
                Jumlah AI Credits Ditambahkan / Dikurangkan:
              </label>
              <div className="admin-amount-input-wrap">
                <button
                  type="button"
                  className="admin-amount-quick-btn is-neg"
                  onClick={() => handleStep(-5)}
                  disabled={isSubmitting}
                >
                  -5
                </button>
                <input
                  id={amountFieldId}
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => {
                    const val = e.target.value
                    if (/^-?\d*$/.test(val)) setAmountInput(val)
                  }}
                  placeholder="Contoh: 10 atau -5"
                  className="cluv-input admin-credits-input cluv-tabular-nums"
                />
                <button
                  type="button"
                  className="admin-amount-quick-btn is-pos"
                  onClick={() => handleStep(5)}
                  disabled={isSubmitting}
                >
                  +5
                </button>
              </div>
              <span className="admin-field-help">
                Gunakan angka positif untuk menambah, atau awalan minus (-) untuk mengurangi AI Credits.
              </span>
            </div>

            <div className="cluv-field">
              <label htmlFor={reasonFieldId} className="admin-field-label">
                Alasan Penyesuaian (Audit Log):
              </label>
              <input
                id={reasonFieldId}
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Kompensasi scan gagal / Bonus loyalitas"
                className="cluv-input"
              />
            </div>

            <div className="admin-calc-preview">
              <span>Simulasi Saldo Akhir:</span>
              <strong className="cluv-tabular-nums">
                {simulatedBalance.toLocaleString('id-ID')} AI Credits
              </strong>
            </div>
          </div>

          <div className="cluv-modal-footer">
            <button
              type="button"
              className="cluv-btn is-outline is-sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="cluv-btn is-primary is-sm"
              disabled={isSubmitting || isZeroOrInvalid || isZeroFloorBlocked}
            >
              {isSubmitting ? 'Menyimpan...' : 'Terapkan Penyesuaian'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
