// invoke-ai/attachments.ts
// RFC 012 & RFC 013 + Fase P1-B: Server-authoritative attachment & interactive skincare artifact resolver.

import {
  buildConflictMatrixArtifact,
  parseRoutinePlanArtifact,
  resolveProductComparisonArtifact,
  stripArtifactBlocks,
} from './skincareArtifacts.ts'
import type { ChatAttachment, DatePeriod, VerifiedInteractionRow } from './types.ts'

const CONTROL_TAG_REGEX = /\[(?:ACTION|INTENT):[A-Z_]+\]/gi
const ARTIFACT_OPEN_REGEX = /\[ARTIFACT:[A-Z_]+\]/i
const ARTIFACT_CLOSE = '[/ARTIFACT]'
const ARTIFACT_CLOSE_TAIL = ARTIFACT_CLOSE.length - 1
const MAX_PENDING_TAG_CHARS = 64
const MAX_ARTIFACT_BLOCK_CHARS = 4500

export class ControlTagStreamFilter {
  private pending = ''
  private insideArtifact = false
  private artifactLen = 0

  push(chunk: string): string {
    if (!chunk) return ''
    this.pending += chunk
    let out = ''

    while (this.pending.length > 0) {
      if (this.insideArtifact) {
        const closeIdx = this.pending.toUpperCase().indexOf(ARTIFACT_CLOSE)
        if (closeIdx !== -1) {
          this.pending = this.pending.slice(closeIdx + ARTIFACT_CLOSE.length)
          this.insideArtifact = false
          this.artifactLen = 0
          continue
        }
        const discardCount = Math.max(0, this.pending.length - ARTIFACT_CLOSE_TAIL)
        this.artifactLen += discardCount
        if (discardCount > 0) this.pending = this.pending.slice(-ARTIFACT_CLOSE_TAIL)
        // Stay insideArtifact=true even if block exceeds MAX_ARTIFACT_BLOCK_CHARS so raw JSON never leaks.
        if (this.artifactLen > MAX_ARTIFACT_BLOCK_CHARS) {
          this.artifactLen = MAX_ARTIFACT_BLOCK_CHARS + 1
        }
        break
      }

      this.pending = this.pending.replace(CONTROL_TAG_REGEX, '')
      const artMatch = ARTIFACT_OPEN_REGEX.exec(this.pending)
      if (artMatch) {
        out += this.pending.slice(0, artMatch.index)
        this.pending = this.pending.slice(artMatch.index + artMatch[0].length)
        this.insideArtifact = true
        this.artifactLen = 0
        continue
      }

      const lastOpen = this.pending.lastIndexOf('[')
      if (lastOpen === -1 || this.pending.indexOf(']', lastOpen) !== -1) {
        out += this.pending
        this.pending = ''
        break
      }

      const tail = this.pending.slice(lastOpen)
      const upperTail = tail.toUpperCase()
      const maybeControlPrefix =
        '[ACTION:'.startsWith(upperTail) ||
        '[INTENT:'.startsWith(upperTail) ||
        '[ARTIFACT:'.startsWith(upperTail) ||
        ((upperTail.startsWith('[ACTION:') ||
          upperTail.startsWith('[INTENT:') ||
          upperTail.startsWith('[ARTIFACT:')) &&
          tail.length <= MAX_PENDING_TAG_CHARS)

      if (maybeControlPrefix) {
        out += this.pending.slice(0, lastOpen)
        this.pending = tail
        break
      }

      out += this.pending
      this.pending = ''
      break
    }

    return out
  }

  flush(): string {
    if (this.insideArtifact) {
      this.pending = ''
      this.insideArtifact = false
      this.artifactLen = 0
      return ''
    }
    const out = stripArtifactBlocks(this.pending).replace(CONTROL_TAG_REGEX, '')
    this.pending = ''
    return out
  }
}

export async function resolveChatbotAttachments(params: {
  supabaseUser: any
  supabaseService?: any
  finalContent: string
  cachedChatbotScanContext: any
  historicalScanContext: any
  requestedDatePeriod: DatePeriod | null
  verifiedInteractions?: VerifiedInteractionRow[]
  userText?: string
  skinType?: string | null
}): Promise<{
  cleanFinalContent: string
  detectedActions: Array<'FACE_SCAN' | 'INGREDIENT_SCAN'>
  detectedAttachments: ChatAttachment[]
}> {
  const {
    supabaseUser,
    supabaseService,
    finalContent,
    historicalScanContext,
    requestedDatePeriod,
    verifiedInteractions = [],
    userText = '',
    skinType = null,
  } = params
  let scanCtx = params.cachedChatbotScanContext

  const detectedActions: Array<'FACE_SCAN' | 'INGREDIENT_SCAN'> = []
  const detectedAttachments: ChatAttachment[] = []

  if (!finalContent) {
    return { cleanFinalContent: '', detectedActions, detectedAttachments }
  }

  const upperContent = finalContent.toUpperCase()
  if (upperContent.includes('[ACTION:FACE_SCAN]')) detectedActions.push('FACE_SCAN')
  if (upperContent.includes('[ACTION:INGREDIENT_SCAN]')) detectedActions.push('INGREDIENT_SCAN')

  const wantsHistoricalFace = upperContent.includes('[INTENT:SHOW_HISTORICAL_FACE_SCAN]')
  const wantsLatestFace = upperContent.includes('[INTENT:SHOW_LATEST_FACE_SCAN]')
  const wantsHistoricalIng = upperContent.includes('[INTENT:SHOW_HISTORICAL_INGREDIENT_SCAN]')
  const wantsLatestIng = upperContent.includes('[INTENT:SHOW_LATEST_INGREDIENT_SCAN]')

  // [BE-E11] On-demand fallback covers BOTH latest and historical intents
  if ((wantsHistoricalFace || wantsLatestFace || wantsHistoricalIng || wantsLatestIng) && !scanCtx) {
    try {
      const { data: onDemandContext } = await supabaseUser.rpc('get_chatbot_user_context')
      if (onDemandContext?.master_consented) scanCtx = onDemandContext
    } catch (err) {
      console.warn('[invoke-ai] On-demand scan context retrieval warning:', err)
    }
  }

  // Only resolve personal scan attachments if master privacy consent is enabled
  if (scanCtx?.master_consented !== false) {
    if (wantsHistoricalFace || wantsLatestFace) {
      let targetFaceId: string | undefined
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
        detectedAttachments.push({ type: 'face_scan_summary', resource_id: targetFaceId, resource_version: 1 })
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
        detectedAttachments.push({ type: 'ingredient_scan_summary', resource_id: targetIngId, resource_version: 1 })
      }
    }
  }

  const conflictArtifact = buildConflictMatrixArtifact(verifiedInteractions, userText, finalContent)
  if (conflictArtifact) detectedAttachments.push(conflictArtifact)

  const routineArtifact = parseRoutinePlanArtifact(finalContent)
  if (routineArtifact) detectedAttachments.push(routineArtifact)

  const compareArtifact = await resolveProductComparisonArtifact({
    supabaseService,
    skinType,
    userText,
    aiContent: finalContent,
  })
  if (compareArtifact) detectedAttachments.push(compareArtifact)

  const cleanFinalContent = stripArtifactBlocks(finalContent)
    .replace(CONTROL_TAG_REGEX, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return { cleanFinalContent, detectedActions, detectedAttachments }
}
