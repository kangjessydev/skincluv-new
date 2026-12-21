import { ConfirmDialog } from '@/components/ui'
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
  const kindLabel =
    target?.kind === 'ingredients'
      ? 'bahan skincare'
      : target?.kind === 'interactions'
        ? 'aturan interaksi bahan'
        : 'aturan kondisi kulit'

  return (
    <ConfirmDialog
      open={Boolean(target)}
      onClose={() => {
        if (!isDeleting) onClose()
      }}
      onConfirm={onConfirm}
      variant="danger"
      title="Konfirmasi Hapus Data"
      description={
        target
          ? `Yakin ingin menghapus ${kindLabel} "${target.label}"? Tindakan ini langsung mengubah basis pengetahuan deterministik AI.`
          : ''
      }
      confirmLabel={isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
      cancelLabel="Batal"
      loading={isDeleting}
    />
  )
}
