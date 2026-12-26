import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Zap } from 'lucide-react'
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { formatTierDisplayName, type PricingTier } from '@/hooks/useSubscriptionTiers'
import { parseCsListResponse, type AdminUserItem } from '@/components/admin/users/types'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { cn } from '@/lib/utils'

const DURATION_OPTIONS = [14, 30, 60, 90] as const

interface CreateManualPassModalProps {
  isOpen: boolean
  paidTiers: PricingTier[]
  tiersLoading: boolean
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (
    userId: string,
    planSlug: string,
    notes: string,
    durationDays: number,
    isComped: boolean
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
  const [durationDays, setDurationDays] = useState<number>(30)
  const [isComped, setIsComped] = useState(false)
  const [notes, setNotes] = useState('')
  const [userSearchText, setUserSearchText] = useState('')
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [isSearchingUsers, setIsSearchingUsers] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const formId = useId()
  const searchFieldId = useId()
  const selectFieldId = useId()
  const durationFieldId = useId()
  const compedFieldId = useId()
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
    setDurationDays(30)
    setIsComped(false)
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
    const res = await onSubmit(selectedUserId, selectedPlanSlug, notes, durationDays, isComped)
    if (!res.ok) {
      setFormError(res.errorMessage || 'Gagal mengaktifkan paket manual.')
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
        <span className="inline-flex items-center gap-2">
          <Zap className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
          <span>Aktifkan Paket Manual</span>
        </span>
      }
      description="Terbitkan atau perpanjang paket untuk transfer bank manual maupun akses gratis Founding Partner."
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
            Aktifkan Paket Sekarang
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
        {formError && (
          <Alert variant="danger" compact onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        <Field id={searchFieldId} label="Cari & Pilih Pelanggan">
          <div className="flex flex-col gap-2">
            <Input
              id={searchFieldId}
              type="text"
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
                  {u.full_name || 'Pelanggan Skincluv'} (@{u.username || 'user'}) ·{' '}
                  {u.id.slice(0, 8)}
                </option>
              ))}
            </Select>
          </div>
        </Field>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-foreground sm:text-sm">
            Pilih Paket Akses
          </span>
          {tiersLoading ? (
            <p className="text-xs text-muted-foreground">Memuat daftar paket dari server…</p>
          ) : paidTiers.length === 0 ? (
            <Alert variant="warning" compact>
              Tidak ada paket akses berbayar aktif yang ditemukan di database.
            </Alert>
          ) : (
            <div className="flex flex-col gap-2">
              {paidTiers.map((tier) => {
                const isSelected = selectedPlanSlug === tier.slug
                return (
                  <label
                    key={tier.slug}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                      isSelected
                        ? 'border-brand-line bg-brand-soft/60'
                        : 'border-border bg-card hover:bg-muted/40',
                      isSubmitting && 'cursor-not-allowed opacity-60'
                    )}
                  >
                    <input
                      type="radio"
                      name="manual_pass_plan"
                      value={tier.slug}
                      checked={isSelected}
                      onChange={() => setSelectedPlanSlug(tier.slug)}
                      disabled={isSubmitting}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                    />
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground tabular-nums">
                        {formatTierDisplayName(tier.slug, tier.name)} (
                        {formatIdrCurrency(tier.price_idr)})
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Durasi {durationDays} hari ({isComped ? 'Rp 0 Partner Gratis' : tier.slug})
                      </span>
                    </div>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        <Field id={durationFieldId} label="Durasi Aktif">
          <Select
            id={durationFieldId}
            value={String(durationDays)}
            onChange={(e) => setDurationDays(Number.parseInt(e.target.value, 10) || 30)}
            disabled={isSubmitting}
          >
            {DURATION_OPTIONS.map((days) => (
              <option key={days} value={String(days)}>
                {days} hari{days === 30 ? ' (Standar)' : ''}
              </option>
            ))}
          </Select>
        </Field>

        <label
          htmlFor={compedFieldId}
          className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3 text-xs text-foreground"
        >
          <input
            id={compedFieldId}
            type="checkbox"
            checked={isComped}
            onChange={(e) => setIsComped(e.target.checked)}
            disabled={isSubmitting}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
          />
          <span>
            <strong className="block font-semibold">Akses Gratis Founding Partner</strong>
            <span className="text-muted-foreground">
              Tercatat Rp 0 (status Partner) dan tidak mengotori KPI Omzet.
            </span>
          </span>
        </label>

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
