import { useEffect, useId, useState } from 'react'
import { Coins } from 'lucide-react'
import { Alert, Button, Field, Input, Modal } from '@/components/ui'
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
  const formId = useId()
  const amountFieldId = useId()
  const reasonFieldId = useId()

  useEffect(() => {
    if (user) {
      setAmountInput('5')
      setReason('Kompensasi / Penyesuaian CS')
    }
  }, [user])

  const trimmed = amountInput.trim()
  const parsedAmount = /^-?\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null
  const isZeroOrInvalid = parsedAmount === null || parsedAmount === 0
  const isZeroFloorBlocked = Boolean(user && user.balance === 0 && parsedAmount !== null && parsedAmount < 0)
  const simulatedBalance = user
    ? parsedAmount !== null
      ? Math.max(0, user.balance + parsedAmount)
      : user.balance
    : 0

  const handleStep = (delta: number) => {
    const base = parsedAmount ?? 0
    setAmountInput(String(base + delta))
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || isZeroOrInvalid || isZeroFloorBlocked || parsedAmount === null) return
    await onSubmit(user, parsedAmount, reason)
  }

  return (
    <Modal
      open={Boolean(user)}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      closeOnOutsideClick={!isSubmitting}
      size="sm"
      title={
        <span className="admin-modal-header-title">
          <Coins size={18} className="cluv-text-gold" aria-hidden="true" />
          <span>Koreksi Saldo AI Credits</span>
        </span>
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={isSubmitting}
            disabled={isZeroOrInvalid || isZeroFloorBlocked}
          >
            Terapkan Penyesuaian
          </Button>
        </>
      }
    >
      {user && (
        <form id={formId} onSubmit={handleFormSubmit} className="cluv-flex-col cluv-gap-4">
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

          <Field
            id={amountFieldId}
            label="Jumlah AI Credits Ditambahkan / Dikurangkan"
            hint="Gunakan angka positif untuk menambah, atau awalan minus (-) untuk mengurangi."
          >
            <div className="admin-amount-input-wrap">
              <button
                type="button"
                className="admin-amount-quick-btn is-neg"
                onClick={() => handleStep(-5)}
                disabled={isSubmitting}
              >
                -5
              </button>
              <Input
                id={amountFieldId}
                type="text"
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => {
                  const val = e.target.value
                  if (/^-?\d*$/.test(val)) setAmountInput(val)
                }}
                placeholder="Contoh: 10 atau -5"
                className="admin-credits-input cluv-tabular-nums"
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
          </Field>

          <Field id={reasonFieldId} label="Alasan Penyesuaian">
            <Input
              id={reasonFieldId}
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Kompensasi scan gagal"
            />
          </Field>

          <div className="admin-calc-preview">
            <span>Simulasi Saldo Akhir:</span>
            <strong className="cluv-tabular-nums">
              {simulatedBalance.toLocaleString('id-ID')} AI Credits
            </strong>
          </div>
        </form>
      )}
    </Modal>
  )
}
