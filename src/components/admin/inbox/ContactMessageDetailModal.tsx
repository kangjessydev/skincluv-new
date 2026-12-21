import { useEffect, useId, useState } from 'react'
import { Mail, Save } from 'lucide-react'
import { Badge, Button, Field, Modal, Select, Textarea } from '@/components/ui'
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
  const formId = useId()
  const statusId = useId()
  const notesId = useId()

  useEffect(() => {
    if (!message) return
    setStatus(message.status)
    setAdminNotes(message.admin_notes ?? '')
  }, [message])

  const statusMeta = message ? CONTACT_STATUS_META[message.status] : null
  const categoryLabel = message ? CONTACT_CATEGORY_LABELS[message.category] ?? message.category : ''

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message) return
    const ok = await onSave(message.id, status, adminNotes)
    if (ok) onClose()
  }

  return (
    <Modal
      open={Boolean(message)}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      size="lg"
      title="Detail Pesan Pelanggan"
      description={message ? `Diterima ${formatInboxWibDate(message.created_at)} WIB` : undefined}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Tutup
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={isSaving}
            iconLeft={!isSaving ? <Save size={14} aria-hidden="true" /> : undefined}
          >
            Simpan Perubahan
          </Button>
        </>
      }
    >
      {message && statusMeta && (
        <form id={formId} onSubmit={handleSubmit} className="cluv-flex-col cluv-gap-4">
          <div className="cluv-flex-between cluv-flex-wrap cluv-gap-2">
            <div>
              <div className="cluv-font-bold cluv-text-dark">{message.name}</div>
              <a
                href={`mailto:${encodeURIComponent(message.email)}`}
                className="cluv-link cluv-caption cluv-flex-row cluv-items-center cluv-gap-1"
              >
                <Mail size={13} aria-hidden="true" />
                <span>{message.email}</span>
              </a>
            </div>
            <div className="cluv-flex-row cluv-gap-2 cluv-flex-wrap">
              <Badge className="is-sm is-slate">{categoryLabel}</Badge>
              <Badge className={`is-sm ${statusMeta.badgeClass}`}>{statusMeta.label}</Badge>
            </div>
          </div>

          <div className="cluv-card-note">
            <p className="cluv-body cluv-m-0">{message.message}</p>
          </div>

          <Field id={statusId} label="Status Penanganan">
            <Select
              id={statusId}
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
              disabled={isSaving}
            >
              <option value="open">Menunggu</option>
              <option value="in_progress">Sedang Diproses</option>
              <option value="resolved">Selesai</option>
            </Select>
          </Field>

          <Field id={notesId} label="Catatan Internal CS (opsional)">
            <Textarea
              id={notesId}
              rows={3}
              maxLength={2000}
              placeholder="Catat ringkasan verifikasi tagihan atau tindak lanjut email…"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              disabled={isSaving}
            />
          </Field>
        </form>
      )}
    </Modal>
  )
}
