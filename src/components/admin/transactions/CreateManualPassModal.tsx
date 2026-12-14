import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { X, Zap } from 'lucide-react'
import { Alert } from '@/components/ui'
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

  const titleId = useId()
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

  if (!isOpen) return null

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
        className="cluv-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <Zap size={18} className="cluv-text-gold" />
            <h3 id={titleId} className="cluv-modal-title">
              Aktivasi Pass Manual Langsung
            </h3>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup dialog aktivasi pass manual"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="cluv-modal-body">
            <p className="cluv-caption cluv-text-muted cluv-m-0">
              Terbitkan paket akses aktif 30 hari apabila pelanggan membayar transfer bank manual
              di luar halaman checkout Tripay. Tarif mengacu pada database paket aktif.
            </p>

            {formError && (
              <Alert variant="danger" compact onClose={() => setFormError(null)}>
                {formError}
              </Alert>
            )}

            <div className="cluv-field">
              <label htmlFor={searchFieldId} className="admin-field-label">
                Cari &amp; Pilih Pelanggan:
              </label>
              <input
                id={searchFieldId}
                type="text"
                className="cluv-input cluv-mb-2"
                placeholder="Ketik nama, username, atau UID pelanggan..."
                value={userSearchText}
                onChange={(e) => setUserSearchText(e.target.value)}
                disabled={isSubmitting}
              />
              <select
                id={selectFieldId}
                aria-label="Daftar akun pelanggan"
                className="admin-select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={isSubmitting || isSearchingUsers}
                required
              >
                <option value="">
                  {isSearchingUsers ? '-- Mencari akun pelanggan... --' : '-- Pilih Akun Pengguna --'}
                </option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name || 'Pelanggan Skincluv'} (@{u.username || 'user'}) ·{' '}
                    {u.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </div>

            <div className="cluv-field">
              <span className="admin-field-label">Pilih Paket Akses 30 Hari (Harga DB Aktif):</span>
              {tiersLoading ? (
                <p className="cluv-caption cluv-text-muted">Memuat daftar paket dari server...</p>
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

            <div className="cluv-field">
              <label htmlFor={notesFieldId} className="admin-field-label">
                Catatan Verifikasi Pembayaran (Wajib min. 3 karakter):
              </label>
              <textarea
                id={notesFieldId}
                className="cluv-textarea"
                rows={3}
                placeholder="Contoh: Mutasi transfer bank masuk telah diverifikasi oleh tim finance"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
          </div>

          <div className="cluv-modal-footer">
            <button
              type="button"
              className="cluv-btn is-secondary is-sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="cluv-btn is-primary is-sm"
              disabled={
                isSubmitting || !selectedUserId || !selectedPlanSlug || !notesValid
              }
            >
              {isSubmitting ? 'Memproses Aktivasi...' : 'Aktifkan Pass Sekarang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
