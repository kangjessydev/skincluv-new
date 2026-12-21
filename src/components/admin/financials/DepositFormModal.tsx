import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Wallet } from 'lucide-react'
import { Alert, Button, Modal } from '@/components/ui'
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
  const formId = useId()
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

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const res = await onSubmit(editingDeposit?.id ?? null, form)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal menyimpan catatan deposit.')
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      title={
        <span className="inline-flex items-center gap-2">
          <Wallet className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>{editingDeposit ? 'Edit Catatan Deposit Vendor' : 'Catat Deposit Vendor AI'}</span>
        </span>
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            {editingDeposit ? 'Simpan Perubahan' : 'Simpan Deposit'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleFormSubmit} className="flex flex-col gap-4">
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
      </form>
    </Modal>
  )
}
