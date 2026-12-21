import { useEffect, useId, useState } from 'react'
import { Mail, Save } from 'lucide-react'
import { Badge, Button, Field, Modal, Select, Textarea, type BadgeVariant } from '@/components/ui'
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

function mapStatusVariant(cls: string): BadgeVariant {
  if (cls.includes('teal')) return 'teal'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('blue') || cls.includes('info')) return 'info'
  if (cls.includes('purple')) return 'purple'
  return 'neutral'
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
  const categoryLabel = message
    ? CONTACT_CATEGORY_LABELS[message.category] ?? message.category
    : ''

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
            iconLeft={!isSaving ? <Save className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
          >
            Simpan Perubahan
          </Button>
        </>
      }
    >
      {message && statusMeta && (
        <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-foreground">{message.name}</div>
              <a
                href={`mailto:${encodeURIComponent(message.email)}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{message.email}</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge size="sm" variant="slate">
                {categoryLabel}
              </Badge>
              <Badge size="sm" variant={mapStatusVariant(statusMeta.badgeClass)}>
                {statusMeta.label}
              </Badge>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/50 p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {message.message}
            </p>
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
