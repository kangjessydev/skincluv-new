// src/components/chat/ChatAttachmentSlot.tsx
// RFC 012: In-Chat Visual Cards router for verified face & ingredient attachments.

import InChatFaceCard from './InChatFaceCard'
import InChatIngredientCard from './InChatIngredientCard'
import type { FaceScan, IngredientScan } from '@/types/database'
import '@/styles/chat-attachments.css'

export interface ChatAttachmentDescriptor {
  type: 'face_scan_summary' | 'ingredient_scan_summary' | string
  resource_id: string
  resource_version?: number
}

interface ChatAttachmentSlotProps {
  attachments?: ChatAttachmentDescriptor[]
  onOpenFaceScan?: (scan: FaceScan) => void
  onOpenIngredientScan?: (scan: IngredientScan) => void
}

export default function ChatAttachmentSlot({
  attachments,
  onOpenFaceScan,
  onOpenIngredientScan,
}: ChatAttachmentSlotProps) {
  if (!attachments || !Array.isArray(attachments) || attachments.length === 0) {
    return null
  }

  return (
    <div className="chat-attachments-container">
      {attachments.map((att, idx) => {
        if (att.type === 'face_scan_summary' && att.resource_id) {
          return (
            <InChatFaceCard
              key={`${att.resource_id}-${idx}`}
              scanId={att.resource_id}
              onOpenDetail={onOpenFaceScan}
            />
          )
        }
        if (att.type === 'ingredient_scan_summary' && att.resource_id) {
          return (
            <InChatIngredientCard
              key={`${att.resource_id}-${idx}`}
              scanId={att.resource_id}
              onOpenDetail={onOpenIngredientScan}
            />
          )
        }
        return null
      })}
    </div>
  )
}
