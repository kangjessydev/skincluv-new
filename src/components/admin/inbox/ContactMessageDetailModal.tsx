// src/components/admin/inbox/ContactMessageDetailModal.tsx
// Accessible CS Inbox detail modal for reviewing a ticket, updating status, and saving internal notes.

import { useEffect, useState } from 'react'
import { Loader2, Mail, Save, X } from 'lucide-react'
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_STATUS_META,
  formatInboxWibDate,
  type ContactMessageRow,
  type ContactStatus,
} from './contactInboxTypes'

interface ContactMessageDetailModalProps {
  message: ContactMessageRow | null
  isSaving: boolean
  onClose: () => void
  onSave: (id: string, status: ContactStatus, adminNotes: string) => Promise<boolean>
}

export function ContactMessageDetailModal({
  message,
  isSaving,
  onClose,
  onSave,
}: ContactMessageDetailModalProps) {
  const [status, setStatus] = useState<ContactStatus>('open')
  const [adminNotes, setAdminNotes] = useState('')

  useEffect(() => {
    if (!message) return
    setStatus(message.status)
    setAdminNotes(message.admin_notes ?? '')
  }, [message])

  useEffect(() => {
    if (!message) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [message, isSaving, onClose])

  if (!message) return null

  const statusMeta = CONTACT_STATUS_META[message.status]
  const categoryLabel = CONTACT_CATEGORY_LABELS[message.category] ?? message.category

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await onSave(message.id, status, adminNotes)
    if (ok) onClose()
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
        aria-labelledby="inbox-modal-title"
        className="cluv-modal-box is-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="inbox-modal-title" className="cluv-modal-title">
              Detail Pesan Pelanggan
            </h2>
            <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-tabular-nums">
              Diterima {formatInboxWibDate(message.created_at)} WIB
            </p>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="cluv-modal-body cluv-flex-col cluv-gap-4">
            <div className="cluv-flex-between cluv-flex-wrap cluv-gap-2">
              <div>
                <div className="cluv-font-bold cluv-text-dark">{message.name}</div>
                <a
                  href={`mailto:${encodeURIComponent(message.email)}`}
                  className="cluv-link cluv-caption cluv-flex-row cluv-items-center cluv-gap-1"
                >
                  <Mail size={13} />
                  <span>{message.email}</span>
                </a>
              </div>
              <div className="cluv-flex-row cluv-gap-2 cluv-flex-wrap">
                <span className="cluv-badge is-sm is-slate">{categoryLabel}</span>
                <span className={`cluv-badge is-sm ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
              </div>
            </div>

            <div className="cluv-card-note">
              <p className="cluv-body cluv-m-0">{message.message}</p>
            </div>

            <div className="cluv-field">
              <label htmlFor="inbox-status-select" className="cluv-label">
                Status Penanganan
              </label>
              <select
                id="inbox-status-select"
                className="cluv-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as ContactStatus)}
                disabled={isSaving}
              >
                <option value="open">Menunggu (Open)</option>
                <option value="in_progress">Sedang Diproses</option>
                <option value="resolved">Selesai</option>
              </select>
            </div>

            <div className="cluv-field">
              <label htmlFor="inbox-admin-notes" className="cluv-label">
                Catatan Internal CS (opsional)
              </label>
              <textarea
                id="inbox-admin-notes"
                rows={3}
                maxLength={2000}
                className="cluv-textarea"
                placeholder="Catat ringkasan verifikasi tagihan atau tindak lanjut email..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                disabled={isSaving}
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
              Tutup
            </button>
            <button type="submit" className="cluv-btn is-primary is-sm" disabled={isSaving}>
              {isSaving ? <Loader2 size={14} className="cluv-animate-spin" /> : <Save size={14} />}
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
