// src/components/chat/ChatConfirmSheet.tsx
// Accessible 3-zone confirmation BottomSheet (sticky footer) for UU PDP memory wipe & session actions.

import { BottomSheet, Button } from '@/components/ui'
import type { ChatConfirmAction } from '@/pages/app/chatbotTypes'

interface ChatConfirmSheetProps {
  pendingConfirm: ChatConfirmAction | null
  isProcessingConfirm: boolean
  onCancel: () => void
  onConfirm: () => void
}

const CONFIRM_COPY = {
  clear_memories: {
    title: 'Hapus Seluruh Memori?',
    description:
      'Seluruh catatan memori kulit dan ringkasan sesi yang tersimpan akan dihapus permanen sesuai hak penghapusan data UU Perlindungan Data Pribadi.',
  },
  reset_session: {
    title: 'Kosongkan Riwayat Sesi Ini?',
    description: 'Seluruh pesan dan ringkasan di dalam sesi obrolan ini akan dikosongkan permanen.',
  },
  delete_session: {
    title: 'Hapus Percakapan Ini?',
    description: 'Seluruh pesan dan ringkasan pada percakapan ini akan dihapus permanen.',
  },
} as const

export default function ChatConfirmSheet({
  pendingConfirm,
  isProcessingConfirm,
  onCancel,
  onConfirm,
}: ChatConfirmSheetProps) {
  const copy = pendingConfirm ? CONFIRM_COPY[pendingConfirm] : CONFIRM_COPY.reset_session

  return (
    <BottomSheet
      isOpen={Boolean(pendingConfirm)}
      onClose={onCancel}
      title={copy.title}
      expandable={false}
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isProcessingConfirm}>
            Batal
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm} loading={isProcessingConfirm}>
            Hapus Permanen
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
    </BottomSheet>
  )
}
