import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Wallet, X } from 'lucide-react'
import { Alert } from '@/components/ui'
import { toWibDateTimeLocalInput } from './periodHelpers'
import { DepositFormFields } from './DepositFormFields'
import type {
  AiProviderRecord,
  DepositFormState,
  ProviderDepositRecord,
} from './types'

interface DepositFormModalProps {
  isOpen: boolean
  editingDeposit: ProviderDepositRecord | null
  providers: AiProviderRecord[]
  wacRate: number
  isSaving: boolean
  onClose: () => void
  onSubmit: (
    editingId: string | null,
    form: DepositFormState
  ) => Promise<{ ok: boolean; errorMessage?: string }>
}

function buildInitialDepositForm(
  editingDeposit: ProviderDepositRecord | null,
  providers: AiProviderRecord[]
): DepositFormState {
  if (editingDeposit) {
    return {
      provider_id: editingDeposit.provider_id,
      amount_paid_idr: editingDeposit.amount_paid_idr ? String(editingDeposit.amount_paid_idr) : '',
      credited_amount_usd:
        editingDeposit.credited_amount_usd > 0 ? String(editingDeposit.credited_amount_usd) : '',
      credited_tokens:
        editingDeposit.credited_tokens > 0 ? String(editingDeposit.credited_tokens) : '',
      invoice_number: editingDeposit.invoice_number || '',
      payment_method: editingDeposit.payment_method || 'Kartu Kredit Bisnis',
      deposited_at: toWibDateTimeLocalInput(editingDeposit.deposited_at),
      notes: editingDeposit.notes || '',
    }
  }
  return {
    provider_id: providers[0]?.id || 'google',
    amount_paid_idr: '',
    credited_amount_usd: '',
    credited_tokens: '',
    invoice_number: '',
    payment_method: 'Kartu Kredit Bisnis',
    deposited_at: toWibDateTimeLocalInput(),
    notes: '',
  }
}

export function DepositFormModal({
  isOpen,
  editingDeposit,
  providers,
  wacRate,
  isSaving,
  onClose,
  onSubmit,
}: DepositFormModalProps) {
  const titleId = useId()
  const [formError, setFormError] = useState<string | null>(null)
  const [form, setForm] = useState<DepositFormState>(() =>
    buildInitialDepositForm(editingDeposit, providers)
  )

  useEffect(() => {
    if (!isOpen) return
    setFormError(null)
    setForm(buildInitialDepositForm(editingDeposit, providers))
  }, [isOpen, editingDeposit, providers])

  const selectedProvider = useMemo(
    () => providers.find((p) => p.id === form.provider_id) || null,
    [providers, form.provider_id]
  )

  const liveRate = useMemo(() => {
    const idr = Number.parseFloat(form.amount_paid_idr) || 0
    const usd = Number.parseFloat(form.credited_amount_usd) || 0
    return idr > 0 && usd > 0 ? Math.round(idr / usd) : null
  }, [form.amount_paid_idr, form.credited_amount_usd])

  if (!isOpen) return null

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const res = await onSubmit(editingDeposit?.id ?? null, form)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal menyimpan catatan deposit.')
    }
  }

  return (
    <div
      className="cluv-modal-overlay"
      onClick={() => {
        if (!isSaving) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cluv-modal-box admin-modal-box-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <Wallet size={18} className="cluv-text-teal" aria-hidden="true" />
            <h3 id={titleId} className="cluv-modal-title">
              {editingDeposit ? 'Edit Catatan Deposit Provider' : 'Catat Deposit Provider AI'}
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup dialog catat deposit"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="cluv-modal-body fin-form-stack">
            {formError && (
              <Alert variant="danger" compact>
                {formError}
              </Alert>
            )}

            <DepositFormFields
              form={form}
              setForm={setForm}
              providers={providers}
              selectedProvider={selectedProvider}
              wacRate={wacRate}
              liveRate={liveRate}
            />
          </div>

          <div className="cluv-modal-footer">
            <button
              type="button"
              className="cluv-btn is-outline is-sm"
              onClick={onClose}
              disabled={isSaving}
            >
              Batal
            </button>
            <button type="submit" className="cluv-btn is-primary is-sm" disabled={isSaving}>
              {isSaving
                ? 'Menyimpan...'
                : editingDeposit
                  ? 'Simpan Perubahan'
                  : 'Simpan Deposit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
