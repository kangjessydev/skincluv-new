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
  const isZeroFloorBlocked = Boolean(
    user && user.balance === 0 && parsedAmount !== null && parsedAmount < 0
  )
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
        <span className="inline-flex items-center gap-2">
          <Coins className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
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
        <form id={formId} onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-3">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-foreground"
            >
              {user.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold text-foreground">
                {user.full_name || user.username || 'Pelanggan Skincluv'}
              </span>
              <span className="block text-xs text-muted-foreground">
                Saldo saat ini:{' '}
                <strong className="font-semibold text-brand-foreground tabular-nums">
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
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStep(-5)}
                disabled={isSubmitting}
                className="h-10 shrink-0 border-destructive/30 px-3 text-destructive hover:bg-danger-soft"
              >
                -5
              </Button>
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
                className="text-center font-bold tabular-nums"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStep(5)}
                disabled={isSubmitting}
                className="h-10 shrink-0 border-brand-line px-3 text-brand-foreground hover:bg-brand-soft"
              >
                +5
              </Button>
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

          <div className="flex items-center justify-between rounded-xl border border-brand-line/70 bg-brand-soft/60 px-3.5 py-2.5 text-sm">
            <span className="font-medium text-muted-foreground">Simulasi Saldo Akhir:</span>
            <strong className="font-bold text-foreground tabular-nums">
              {simulatedBalance.toLocaleString('id-ID')} AI Credits
            </strong>
          </div>
        </form>
      )}
    </Modal>
  )
}
