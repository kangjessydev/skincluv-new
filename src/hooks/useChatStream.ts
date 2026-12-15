// src/hooks/useChatStream.ts
// Dual-mode SSE stream client for Skinsistant chatbot with pre-stream 402 CoinConfirm, Stop & JSON fallback.

import { useState, useRef, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { ChatStageItem } from '@/pages/app/chatbotTypes'
import {
  DEFAULT_CREDIT_COST,
  FEATURE_LABELS,
  extractErrorMessage,
  extractQuotaFallbackMeta,
  humanizeAiErrorMessage,
  isQuotaOrCreditRejection,
  isStrictInsufficientCredits,
} from './invokeAiHelpers'

export interface ChatStreamRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  input_context?: { image_base64?: string; image_mime_type?: string }
  session_id?: string
  message_count?: number
  use_coins?: boolean
}

export type ChatStreamResult =
  | { kind: 'done'; payload: Record<string, unknown> }
  | { kind: 'aborted'; partialText: string; stages: ChatStageItem[] }
  | { kind: 'cancelled' }
  | { kind: 'error'; error: string }

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function upsertStage(list: ChatStageItem[], next: ChatStageItem): ChatStageItem[] {
  const idx = list.findIndex((item) => item.step === next.step)
  if (idx === -1) return [...list, next]
  return list.map((item, i) => (i === idx ? next : item))
}

function parseSseBlock(rawBlock: string): { event: string; data: string } | null {
  let eventName = 'message'
  const dataLines: string[] = []
  for (const rawLine of rawBlock.split('\n')) {
    const line = rawLine.trimEnd()
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) eventName = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
  }
  if (dataLines.length === 0) return null
  return { event: eventName, data: dataLines.join('\n') }
}

function toStreamErrorMessage(status: number, payload: unknown, fallback: string): string {
  const rawMsg = extractErrorMessage(payload, fallback)
  return isStrictInsufficientCredits(status, payload)
    ? 'INSUFFICIENT_CREDITS'
    : humanizeAiErrorMessage(rawMsg)
}

export function useChatStream() {
  const { user, setCoinBalance } = useAuthStore()
  const [isStreaming, setIsStreaming] = useState(false)
  const [liveStages, setLiveStages] = useState<ChatStageItem[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [pendingCoinConfirm, setPendingCoinConfirm] = useState<{
    coinCost: number
    featureName: string
  } | null>(null)

  const confirmResolverRef = useRef<((ok: boolean) => void) | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const activeTextRef = useRef('')
  const activeStagesRef = useRef<ChatStageItem[]>([])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const confirmCoinUsage = useCallback(() => {
    setPendingCoinConfirm(null)
    confirmResolverRef.current?.(true)
    confirmResolverRef.current = null
  }, [])

  const cancelCoinUsage = useCallback(() => {
    setPendingCoinConfirm(null)
    confirmResolverRef.current?.(false)
    confirmResolverRef.current = null
  }, [])

  const askCoinConfirmation = useCallback(
    (coinCost: number, featureName: string): Promise<boolean> =>
      new Promise((resolve) => {
        confirmResolverRef.current = resolve
        setPendingCoinConfirm({ coinCost, featureName })
      }),
    []
  )

  const abortStream = useCallback(() => {
    abortControllerRef.current?.abort()
  }, [])

  const refreshCoinBalance = useCallback(() => {
    if (!user?.id) return
    void supabase
      .from('coin_balances')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(
        ({ data }) => {
          if (data) setCoinBalance(data)
        },
        (err: unknown) => console.warn('[useChatStream] Failed to refresh credits:', err)
      )
  }, [user?.id, setCoinBalance])

  const sendChatStream = useCallback(
    async (req: ChatStreamRequest): Promise<ChatStreamResult> => {
      const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
      const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '')
      if (!supabaseUrl || !supabaseAnonKey) {
        return { kind: 'error', error: 'Konfigurasi koneksi server AI belum lengkap.' }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()
      const accessToken = session?.access_token
      if (!accessToken) {
        return { kind: 'error', error: 'Sesi login berakhir. Silakan masuk kembali.' }
      }

      activeTextRef.current = ''
      activeStagesRef.current = []
      setLiveStages([])
      setStreamingText('')
      setIsStreaming(true)

      const controller = new AbortController()
      abortControllerRef.current = controller

      const executeFetch = async (useCoins: boolean): Promise<Response> => {
        const opId = crypto.randomUUID()
        return await fetch(`${supabaseUrl}/functions/v1/invoke-ai`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
            apikey: supabaseAnonKey,
          },
          body: JSON.stringify({
            feature_slug: 'chatbot',
            messages: req.messages,
            input_context: req.input_context ?? {},
            use_coins: useCoins,
            session_id: req.session_id,
            message_count: req.message_count,
            idempotency_key: opId,
            client_operation_id: opId,
            stream: true,
          }),
          signal: controller.signal,
        })
      }

      try {
        let usedCoins = req.use_coins ?? false
        let res = await executeFetch(usedCoins)

        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as Record<string, unknown> | null
          if (!usedCoins && isQuotaOrCreditRejection(res.status, errBody)) {
            const meta = extractQuotaFallbackMeta(errBody, 'chatbot')
            const coinCost = meta.coinCost ?? DEFAULT_CREDIT_COST.chatbot ?? 1
            const confirmed = await askCoinConfirmation(
              coinCost,
              FEATURE_LABELS[meta.featureSlug] ?? 'Konsultasi Skinsistant AI'
            )
            if (!confirmed) return { kind: 'cancelled' }
            usedCoins = true
            res = await executeFetch(true)
          } else {
            return {
              kind: 'error',
              error: toStreamErrorMessage(res.status, errBody, 'Terjadi kesalahan pada layanan AI.'),
            }
          }
        }

        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as Record<string, unknown> | null
          return {
            kind: 'error',
            error: toStreamErrorMessage(res.status, errBody, 'Layanan AI gagal memproses permintaan.'),
          }
        }

        const contentType = res.headers.get('content-type') || ''
        if (contentType.includes('application/json') || !res.body) {
          const jsonPayload = (await res.json()) as Record<string, unknown>
          if (!jsonPayload?.success && !jsonPayload?.ok) {
            return {
              kind: 'error',
              error: toStreamErrorMessage(200, jsonPayload, 'Gagal memproses respons AI.'),
            }
          }
          refreshCoinBalance()
          return { kind: 'done', payload: jsonPayload }
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder('utf-8', { fatal: false })
        let buffer = ''
        let donePayload: Record<string, unknown> | null = null
        let streamErrorMsg: string | null = null

        const handleEvent = (frame: { event: string; data: string }) => {
          let parsed: unknown
          try {
            parsed = JSON.parse(frame.data)
          } catch {
            return
          }
          if (!isPlainRecord(parsed)) return
          if (frame.event === 'stage' && typeof parsed.step === 'string') {
            activeStagesRef.current = upsertStage(
              activeStagesRef.current,
              parsed as unknown as ChatStageItem
            )
            setLiveStages(activeStagesRef.current)
          } else if (frame.event === 'delta' && typeof parsed.text === 'string') {
            activeTextRef.current += parsed.text
            setStreamingText(activeTextRef.current)
          } else if (frame.event === 'done') {
            donePayload = parsed
          } else if (frame.event === 'error') {
            streamErrorMsg = toStreamErrorMessage(502, parsed, 'Layanan AI mengalami gangguan sementara.')
          }
        }

        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
          let sepIdx = buffer.indexOf('\n\n')
          while (sepIdx !== -1) {
            const block = buffer.slice(0, sepIdx)
            buffer = buffer.slice(sepIdx + 2)
            const frame = parseSseBlock(block)
            if (frame) handleEvent(frame)
            sepIdx = buffer.indexOf('\n\n')
          }
        }
        buffer += decoder.decode().replace(/\r\n/g, '\n')
        const tailFrame = parseSseBlock(buffer)
        if (tailFrame) handleEvent(tailFrame)

        if (streamErrorMsg) return { kind: 'error', error: streamErrorMsg }
        if (donePayload) {
          refreshCoinBalance()
          return { kind: 'done', payload: donePayload }
        }
        return { kind: 'error', error: 'Aliran respons AI berhenti sebelum selesai.' }
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : ''
        const errMsg = err instanceof Error ? err.message : 'Koneksi ke server AI terputus.'
        if (controller.signal.aborted || errName === 'AbortError') {
          return { kind: 'aborted', partialText: activeTextRef.current, stages: activeStagesRef.current }
        }
        return { kind: 'error', error: humanizeAiErrorMessage(errMsg) }
      } finally {
        abortControllerRef.current = null
        setIsStreaming(false)
        setLiveStages([])
        setStreamingText('')
      }
    },
    [askCoinConfirmation, refreshCoinBalance]
  )

  return {
    sendChatStream, abortStream, isStreaming, liveStages, streamingText,
    pendingCoinConfirm, confirmCoinUsage, cancelCoinUsage, askCoinConfirmation,
  }
}
