import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Zap } from 'lucide-react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import { parseCsListResponse, type AdminUserItem } from '@/components/admin/users/types'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { sanitizeAdminError } from '@/utils/adminPermissions'

interface CreateManualPassModalProps {
  isOpen: boolean
  paidTiers: PricingTier[]
  tiersLoading: boolean
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (
    userId: string,
    planSlug: string,
    notes: string
  ) => Promise<{ ok: boolean; errorMessage?: string }>
}

export function CreateManualPassModal({
  isOpen,
  paidTiers,
  tiersLoading,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateManualPassModalProps) {
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedPlanSlug, setSelectedPlanSlug] = useState('')
  const [notes, setNotes] = useState('')
  const [userSearchText, setUserSearchText] = useState('')
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [isSearchingUsers, setIsSearchingUsers] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const formId = useId()
  const searchFieldId = useId()
  const selectFieldId = useId()
  const notesFieldId = useId()
  const reqSeqRef = useRef(0)

  const fetchMatchingUsers = useCallback(async (search: string) => {
    const seq = ++reqSeqRef.current
    setIsSearchingUsers(true)
    try {
      const { data, error } = await supabase.rpc('cs_list_customers', {
        p_search: search.trim() || null,
        p_tier: 'ALL',
        p_role: 'ALL',
        p_limit: 40,
        p_offset: 0,
      })
      if (seq !== reqSeqRef.current) return
      if (error) throw error
      const parsed = parseCsListResponse(data)
      setUsers(parsed?.items ?? [])
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setFormError(sanitizeAdminError(err, 'Gagal memuat daftar pelanggan dari server.'))
    } finally {
      if (seq === reqSeqRef.current) {
        setIsSearchingUsers(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    setFormError(null)
    setSelectedUserId('')
    setNotes('')
    setUserSearchText('')
    if (paidTiers.length > 0) {
      setSelectedPlanSlug(paidTiers[0].slug)
    }
  }, [isOpen, paidTiers])

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      void fetchMatchingUsers(userSearchText)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [isOpen, userSearchText, fetchMatchingUsers])

  const notesValid = notes.trim().length >= 3

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const res = await onSubmit(selectedUserId, selectedPlanSlug, notes)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal menerbitkan pass manual.')
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      closeOnOutsideClick={!isSubmitting}
      title={
        <span className="admin-modal-header-title">
          <Zap size={18} className="cluv-text-gold" aria-hidden="true" />
          <span>Aktifkan Paket Manual</span>
        </span>
      }
      description="Terbitkan paket aktif 30 hari jika pelanggan membayar transfer bank manual di luar checkout Tripay."
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={isSubmitting}
            disabled={!selectedUserId || !selectedPlanSlug || !notesValid}
          >
            Aktifkan Pass Sekarang
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="cluv-flex-col cluv-gap-4">
        {formError && (
          <Alert variant="danger" compact onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        <Field id={searchFieldId} label="Cari & Pilih Pelanggan">
          <Input
            id={searchFieldId}
            type="text"
            className="cluv-mb-2"
            placeholder="Ketik nama, username, atau UID…"
            value={userSearchText}
            onChange={(e) => setUserSearchText(e.target.value)}
            disabled={isSubmitting}
          />
          <Select
            id={selectFieldId}
            aria-label="Daftar akun pelanggan"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            disabled={isSubmitting || isSearchingUsers}
            required
          >
            <option value="">
              {isSearchingUsers ? '— Mencari akun pelanggan… —' : '— Pilih Akun Pengguna —'}
            </option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name || 'Pelanggan Skincluv'} (@{u.username || 'user'}) · {u.id.slice(0, 8)}
              </option>
            ))}
          </Select>
        </Field>

        <div className="cluv-field">
          <span className="admin-field-label">Pilih Paket Akses 30 Hari</span>
          {tiersLoading ? (
            <p className="cluv-caption cluv-text-muted">Memuat daftar paket dari server…</p>
          ) : paidTiers.length === 0 ? (
            <Alert variant="warning" compact>
              Tidak ada paket akses berbayar aktif yang ditemukan di database.
            </Alert>
          ) : (
            <div className="cluv-flex-col cluv-gap-2">
              {paidTiers.map((tier) => (
                <label
                  key={tier.slug}
                  className={`admin-plan-option-card ${
                    selectedPlanSlug === tier.slug ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="manual_pass_plan"
                    value={tier.slug}
                    checked={selectedPlanSlug === tier.slug}
                    onChange={() => setSelectedPlanSlug(tier.slug)}
                    disabled={isSubmitting}
                    className="admin-radio-input"
                  />
                  <div>
                    <span className="admin-plan-option-title cluv-tabular-nums">
                      {formatTierDisplayName(tier.slug, tier.name)} (
                      {formatIdrCurrency(tier.price_idr)})
                    </span>
                    <span className="cluv-caption cluv-text-muted">
                      Masa aktif 30 hari sesuai konfigurasi kuota server ({tier.slug})
                    </span>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        <Field
          id={notesFieldId}
          label="Catatan Verifikasi Pembayaran"
          hint="Wajib minimal 3 karakter untuk riwayat transaksi."
          required
        >
          <Textarea
            id={notesFieldId}
            rows={3}
            placeholder="Contoh: Mutasi transfer bank masuk sudah diverifikasi"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </Field>
      </form>
    </Modal>
  )
}
