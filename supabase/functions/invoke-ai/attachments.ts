// invoke-ai/attachments.ts
// RFC 012 & RFC 013: Server-authoritative attachment UUID resolution and intent tag cleanup.

import type { ChatAttachment, DatePeriod } from './types.ts'

const CONTROL_TAG_REGEX = /\[(?:ACTION|INTENT):[A-Z_]+\]/gi
const MAX_PENDING_TAG_CHARS = 48

export class ControlTagStreamFilter {
  private pending = ''

  push(chunk: string): string {
    if (!chunk) return ''
    this.pending = (this.pending + chunk).replace(CONTROL_TAG_REGEX, '')
    const lastOpen = this.pending.lastIndexOf('[')
    if (lastOpen === -1 || this.pending.indexOf(']', lastOpen) !== -1) {
      const out = this.pending
      this.pending = ''
      return out
    }

    const tail = this.pending.slice(lastOpen)
    const upperTail = tail.toUpperCase()
    const maybeControlPrefix =
      '[ACTION:'.startsWith(upperTail) ||
      '[INTENT:'.startsWith(upperTail) ||
      ((upperTail.startsWith('[ACTION:') || upperTail.startsWith('[INTENT:')) &&
        tail.length <= MAX_PENDING_TAG_CHARS)

    if (maybeControlPrefix) {
      const out = this.pending.slice(0, lastOpen)
      this.pending = tail
      return out
    }

    const out = this.pending
    this.pending = ''
    return out
  }

  flush(): string {
    const out = this.pending.replace(CONTROL_TAG_REGEX, '')
    this.pending = ''
    return out
  }
}

export async function resolveChatbotAttachments(params: {
  supabaseUser: any
  finalContent: string
  cachedChatbotScanContext: any
  historicalScanContext: any
  requestedDatePeriod: DatePeriod | null
}): Promise<{
  cleanFinalContent: string
  detectedActions: Array<'FACE_SCAN' | 'INGREDIENT_SCAN'>
  detectedAttachments: ChatAttachment[]
}> {
  const { supabaseUser, finalContent, historicalScanContext, requestedDatePeriod } = params
  let scanCtx = params.cachedChatbotScanContext

  const detectedActions: Array<'FACE_SCAN' | 'INGREDIENT_SCAN'> = []
  const detectedAttachments: ChatAttachment[] = []

  if (!finalContent) {
    return { cleanFinalContent: '', detectedActions, detectedAttachments }
  }

  if (finalContent.includes('[ACTION:FACE_SCAN]')) {
    detectedActions.push('FACE_SCAN')
  }
  if (finalContent.includes('[ACTION:INGREDIENT_SCAN]')) {
    detectedActions.push('INGREDIENT_SCAN')
  }

  const wantsHistoricalFace = finalContent.includes('[INTENT:SHOW_HISTORICAL_FACE_SCAN]')
  const wantsLatestFace = finalContent.includes('[INTENT:SHOW_LATEST_FACE_SCAN]')
  const wantsHistoricalIng = finalContent.includes('[INTENT:SHOW_HISTORICAL_INGREDIENT_SCAN]')
  const wantsLatestIng = finalContent.includes('[INTENT:SHOW_LATEST_INGREDIENT_SCAN]')

  // [BE-E11] On-demand fallback covers BOTH latest and historical intents
  if ((wantsHistoricalFace || wantsLatestFace || wantsHistoricalIng || wantsLatestIng) && !scanCtx) {
    try {
      const { data: onDemandContext } = await supabaseUser.rpc('get_chatbot_user_context')
      if (onDemandContext?.master_consented) {
        scanCtx = onDemandContext
      }
    } catch (err) {
      console.warn('[invoke-ai] On-demand scan context retrieval warning:', err)
    }
  }

  // Only resolve attachments if master privacy consent is enabled
  if (scanCtx?.master_consented !== false) {
    if (wantsHistoricalFace || wantsLatestFace) {
      let targetFaceId: string | undefined

      // Explicit SHOW_LATEST_FACE_SCAN resolves latest unless SHOW_HISTORICAL_FACE_SCAN was explicitly requested
      if (wantsHistoricalFace) {
        if (historicalScanContext?.face_scans?.[0]?.id) {
          targetFaceId = historicalScanContext.face_scans[0].id
        } else if (requestedDatePeriod && Array.isArray(scanCtx?.timeline_index)) {
          const tlMatch = scanCtx.timeline_index.find((t: any) => t.date === requestedDatePeriod.start)
          if (tlMatch?.id) targetFaceId = tlMatch.id
        }
      } else if (wantsLatestFace) {
        targetFaceId = scanCtx?.face_scan?.id
      }

      if (targetFaceId) {
        detectedAttachments.push({
          type: 'face_scan_summary',
          resource_id: targetFaceId,
          resource_version: 1,
        })
      }
    }

    if (wantsHistoricalIng || wantsLatestIng) {
      let targetIngId: string | undefined

      if (wantsHistoricalIng) {
        if (historicalScanContext?.ingredient_scans?.[0]?.id) {
          targetIngId = historicalScanContext.ingredient_scans[0].id
        }
      } else if (wantsLatestIng) {
        targetIngId = scanCtx?.ingredient_scans?.[0]?.id
      }

      if (targetIngId) {
        detectedAttachments.push({
          type: 'ingredient_scan_summary',
          resource_id: targetIngId,
          resource_version: 1,
        })
      }
    }
  }

  const cleanFinalContent = finalContent.replace(CONTROL_TAG_REGEX, '').trim()

  return { cleanFinalContent, detectedActions, detectedAttachments }
}
