import { useEffect, useId, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Alert, Button, Field, Input, Modal } from '@/components/ui'
import type { AdminTier } from './types'

interface TierBulletsModalProps {
  tier: AdminTier | null
  isSaving: boolean
  onClose: () => void
  onSave: (tier: AdminTier, bullets: string[]) => Promise<{ ok: boolean; errorMessage?: string }>
}

interface BulletRow {
  uid: string
  text: string
}

export function TierBulletsModal({
  tier,
  isSaving,
  onClose,
  onSave,
}: TierBulletsModalProps) {
  const inputId = useId()
  const nextUidRef = useRef(0)

  const [rows, setRows] = useState<BulletRow[]>([])
  const [newBulletText, setNewBulletText] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)

  useEffect(() => {
    if (!tier) return
    setModalError(null)
    setNewBulletText('')
    setRows(
      (tier.features_list ?? []).map((text) => ({
        uid: `bullet-${++nextUidRef.current}`,
        text,
      }))
    )
  }, [tier])

  const handleAddBullet = () => {
    const clean = newBulletText.trim()
    if (!clean) return
    setRows((prev) => [...prev, { uid: `bullet-${++nextUidRef.current}`, text: clean }])
    setNewBulletText('')
  }

  const handleRemoveBullet = (uid: string) => {
    setRows((prev) => prev.filter((row) => row.uid !== uid))
  }

  const handleConfirmSave = async () => {
    if (!tier) return
    setModalError(null)
    const res = await onSave(
      tier,
      rows.map((r) => r.text)
    )
    if (!res.ok) {
      setModalError(res.errorMessage || 'Gagal menyimpan daftar poin keunggulan paket.')
    }
  }

  return (
    <Modal
      open={Boolean(tier)}
      onClose={() => {
        if (!isSaving) onClose()
      }}
      closeOnOutsideClick={!isSaving}
      title={tier ? `Poin Keuntungan: ${tier.name}` : 'Poin Keuntungan Paket'}
      description="Daftar poin ini tampil pada kartu Paket Akses di halaman pengguna."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={isSaving}
            onClick={() => void handleConfirmSave()}
          >
            Simpan Perubahan
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {modalError && (
          <Alert variant="danger" compact>
            {modalError}
          </Alert>
        )}

        <div className="flex flex-col gap-2">
          {rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              Belum ada poin keuntungan. Tambahkan poin baru di bawah.
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.uid}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm text-foreground"
              >
                <span className="min-w-0 flex-1">{row.text}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveBullet(row.uid)}
                  aria-label={`Hapus poin: ${row.text}`}
                  title="Hapus poin ini"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>

        <Field id={inputId} label="Tambah Poin Keuntungan Baru">
          <div className="flex items-center gap-2">
            <Input
              id={inputId}
              type="text"
              value={newBulletText}
              onChange={(e) => setNewBulletText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddBullet()
                }
              }}
              placeholder="Contoh: 100x / bulan Tulis Ulang Aman (AI)…"
              className="flex-1"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={handleAddBullet}
              disabled={!newBulletText.trim()}
              iconLeft={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              className="h-10 shrink-0"
            >
              Tambah
            </Button>
          </div>
        </Field>
      </div>
    </Modal>
  )
}
