import { useEffect, useId, useState, type FormEvent } from 'react'
import { Building } from 'lucide-react'
import { Alert, Button, Field, Input, Modal, Select } from '@/components/ui'
import { parseBillingType } from './financialParsers'
import {
  PROVIDER_BILLING_OPTIONS,
  PROVIDER_CATEGORY_OPTIONS,
  type ProviderCategory,
  type VendorFormState,
} from './types'

interface VendorRegisterModalProps {
  isOpen: boolean
  isSaving: boolean
  onClose: () => void
  onSubmit: (form: VendorFormState) => Promise<{ ok: boolean; errorMessage?: string }>
}

const INITIAL_VENDOR: VendorFormState = {
  id: '',
  name: '',
  category: 'marketing',
  billing_type: 'prepaid_usd',
  website_url: '',
}

export function VendorRegisterModal({
  isOpen,
  isSaving,
  onClose,
  onSubmit,
}: VendorRegisterModalProps) {
  const formId = useId()
  const nameId = useId()
  const slugId = useId()
  const categoryId = useId()
  const billingId = useId()
  const urlId = useId()

  const [form, setForm] = useState<VendorFormState>(INITIAL_VENDOR)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_VENDOR)
      setFormError(null)
    }
  }, [isOpen])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const res = await onSubmit(form)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal mendaftarkan vendor baru.')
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
          <Building className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>Daftarkan Vendor Baru</span>
        </span>
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} variant="primary" size="sm" loading={isSaving}>
            Daftarkan Vendor
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
        {formError && (
          <Alert variant="danger" compact>
            {formError}
          </Alert>
        )}

        <Field id={nameId} label="Nama Vendor / Alat" required>
          <Input
            id={nameId}
            type="text"
            placeholder="Contoh: Resend Email / Supabase Compute"
            value={form.name}
            onChange={(e) => {
              const name = e.target.value
              const autoSlug = name.toLowerCase().replace(/[^a-z0-9_-]/g, '')
              setForm((prev) => ({
                ...prev,
                name,
                id: prev.id === '' ? autoSlug : prev.id,
              }))
            }}
            required
          />
        </Field>

        <Field
          id={slugId}
          label="Kode Vendor (Unik)"
          hint="Huruf kecil, angka, garis hubung (-) atau garis bawah (_) tanpa spasi."
          required
        >
          <Input
            id={slugId}
            type="text"
            className="font-mono text-xs"
            placeholder="Contoh: resend / supabase"
            value={form.id}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
              }))
            }
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id={categoryId} label="Kategori Vendor" required>
            <Select
              id={categoryId}
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  category: e.target.value as ProviderCategory,
                }))
              }
              required
            >
              {PROVIDER_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field id={billingId} label="Model Penagihan" required>
            <Select
              id={billingId}
              value={form.billing_type}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  billing_type: parseBillingType(e.target.value),
                }))
              }
              required
            >
              {PROVIDER_BILLING_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field id={urlId} label="URL Konsol / Website (Opsional)">
          <Input
            id={urlId}
            type="url"
            placeholder="Contoh: https://resend.com"
            value={form.website_url}
            onChange={(e) => setForm((prev) => ({ ...prev, website_url: e.target.value }))}
          />
        </Field>
      </form>
    </Modal>
  )
}
