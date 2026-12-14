import { useEffect, useId, useState, type FormEvent } from 'react'
import { Building, X } from 'lucide-react'
import { Alert } from '@/components/ui'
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
  const titleId = useId()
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

  if (!isOpen) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const res = await onSubmit(form)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal mendaftarkan vendor baru.')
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
            <Building size={18} className="cluv-text-teal" aria-hidden="true" />
            <h3 id={titleId} className="cluv-modal-title">
              Daftarkan Vendor / Alat Operasional Baru
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup dialog pendaftaran vendor"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="cluv-modal-body fin-form-stack">
            {formError && (
              <Alert variant="danger" compact>
                {formError}
              </Alert>
            )}

            <div className="cluv-field">
              <label htmlFor={nameId} className="admin-field-label">
                Nama Vendor / Alat *
              </label>
              <input
                id={nameId}
                type="text"
                className="cluv-input"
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
            </div>

            <div className="cluv-field">
              <label htmlFor={slugId} className="admin-field-label">
                Identifier / Slug Sistem (Unik) *
              </label>
              <input
                id={slugId}
                type="text"
                className="cluv-input admin-mono"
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
              <span className="admin-field-help">
                Huruf kecil, angka, garis hubung (-) atau garis bawah (_) tanpa spasi.
              </span>
            </div>

            <div className="fin-form-grid-2">
              <div className="cluv-field">
                <label htmlFor={categoryId} className="admin-field-label">
                  Kategori Vendor *
                </label>
                <select
                  id={categoryId}
                  className="cluv-select"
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
                </select>
              </div>

              <div className="cluv-field">
                <label htmlFor={billingId} className="admin-field-label">
                  Model Penagihan *
                </label>
                <select
                  id={billingId}
                  className="cluv-select"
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
                </select>
              </div>
            </div>

            <div className="cluv-field">
              <label htmlFor={urlId} className="admin-field-label">
                URL Konsol / Website (Opsional)
              </label>
              <input
                id={urlId}
                type="url"
                className="cluv-input"
                placeholder="Contoh: https://resend.com"
                value={form.website_url}
                onChange={(e) => setForm((prev) => ({ ...prev, website_url: e.target.value }))}
              />
            </div>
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
              {isSaving ? 'Mendaftarkan...' : 'Daftarkan Vendor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
