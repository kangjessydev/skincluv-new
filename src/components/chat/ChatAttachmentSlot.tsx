// src/components/chat/ChatAttachmentSlot.tsx
// RFC 012 + Fase P1-B: In-Chat Visual Cards router for verified scans and interactive skincare artifacts.

import InChatConflictMatrixCard from './InChatConflictMatrixCard'
import InChatFaceCard from './InChatFaceCard'
import InChatIngredientCard from './InChatIngredientCard'
import InChatProductComparisonCard from './InChatProductComparisonCard'
import InChatRoutineCard from './InChatRoutineCard'
import {
  isConflictMatrixPayload,
  isProductComparisonPayload,
  isRoutinePlanPayload,
  type ChatAttachmentDescriptor,
} from './artifactTypes'
import type { FaceScan, IngredientScan } from '@/types/database'
import '@/styles/chat-attachments.css'
import '@/styles/cluv/components/chat-artifacts.css'

export type { ChatAttachmentDescriptor } from './artifactTypes'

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
        const key = `${att.type}-${att.resource_id}-${idx}`
        if (att.type === 'face_scan_summary' && att.resource_id) {
          return (
            <InChatFaceCard
              key={key}
              scanId={att.resource_id}
              onOpenDetail={onOpenFaceScan}
            />
          )
        }
        if (att.type === 'ingredient_scan_summary' && att.resource_id) {
          return (
            <InChatIngredientCard
              key={key}
              scanId={att.resource_id}
              onOpenDetail={onOpenIngredientScan}
            />
          )
        }
        if (att.type === 'conflict_matrix' && isConflictMatrixPayload(att.payload)) {
          return <InChatConflictMatrixCard key={key} payload={att.payload} />
        }
        if (att.type === 'routine_plan' && isRoutinePlanPayload(att.payload)) {
          return <InChatRoutineCard key={key} payload={att.payload} />
        }
        if (att.type === 'product_comparison' && isProductComparisonPayload(att.payload)) {
          return <InChatProductComparisonCard key={key} payload={att.payload} />
        }
        return null
      })}
    </div>
  )
}
