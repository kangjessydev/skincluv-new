import { useEffect, useId, useRef, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Alert } from '@/components/ui'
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
  const titleId = useId()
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

  if (!tier) return null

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
        className="cluv-modal-box admin-pricing-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h3 id={titleId} className="cluv-modal-title">
              Poin Keuntungan: {tier.name}
            </h3>
            <p className="admin-pricing-modal-subtitle">
              Daftar bullet point ini tampil pada card Paket Akses di antarmuka pengguna.
            </p>
          </div>
          <button
            type="button"
            className="cluv-modal-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup dialog poin keuntungan"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body admin-pricing-bullet-body">
          {modalError && (
            <div className="cluv-mb-4">
              <Alert variant="danger" compact>
                {modalError}
              </Alert>
            </div>
          )}

          <div className="admin-bullet-list">
            {rows.length === 0 ? (
              <p className="admin-pricing-empty-hint">
                Belum ada poin keuntungan. Tambahkan poin baru di bawah.
              </p>
            ) : (
              rows.map((row) => (
                <div key={row.uid} className="admin-bullet-item">
                  <span>{row.text}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveBullet(row.uid)}
                    className="admin-bullet-del-btn"
                    aria-label={`Hapus poin: ${row.text}`}
                    title="Hapus poin ini"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>

          <label htmlFor={inputId} className="admin-field-label">
            Tambah Poin Keuntungan Baru
          </label>
          <div className="admin-bullet-input-wrap">
            <input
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
              placeholder="Contoh: Akses penuh Skinsistant AI 24 jam..."
              className="admin-pricing-input is-flex-1"
            />
            <button
              type="button"
              onClick={handleAddBullet}
              disabled={!newBulletText.trim()}
              className="cluv-btn is-primary is-sm"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div className="cluv-modal-footer">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-btn is-outline is-sm"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmSave()}
            disabled={isSaving}
            className="cluv-btn is-primary is-sm"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>
    </div>
  )
}
