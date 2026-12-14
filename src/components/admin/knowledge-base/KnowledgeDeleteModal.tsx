import { Trash2, X } from 'lucide-react'
import type { KnowledgeDeleteTarget } from './types'

interface KnowledgeDeleteModalProps {
  target: KnowledgeDeleteTarget | null
  isDeleting: boolean
  onConfirm: () => void
  onClose: () => void
}

export function KnowledgeDeleteModal({
  target,
  isDeleting,
  onConfirm,
  onClose,
}: KnowledgeDeleteModalProps) {
  if (!target) return null

  const kindLabel =
    target.kind === 'ingredients'
      ? 'bahan skincare'
      : target.kind === 'interactions'
        ? 'aturan interaksi bahan'
        : 'aturan kondisi kulit'

  return (
    <div className="cluv-modal-overlay" onClick={() => !isDeleting && onClose()}>
      <div
        className="cluv-modal-box is-sm akb-delete-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="akb-delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <h2 id="akb-delete-modal-title" className="cluv-modal-title">
            Konfirmasi Hapus Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal konfirmasi hapus"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <p className="akb-delete-copy">
            Yakin ingin menghapus {kindLabel} <strong>&quot;{target.label}&quot;</strong>? Tindakan
            ini langsung mengubah basis pengetahuan deterministik AI.
          </p>
        </div>

        <div className="cluv-modal-footer">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="cluv-btn is-outline is-sm"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="cluv-btn is-primary is-sm akb-btn-danger-fill"
          >
            <Trash2 size={14} />
            <span>{isDeleting ? 'Menghapus...' : 'Hapus Permanen'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
