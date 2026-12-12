// src/hooks/useInvokeAI.ts
// Generic hook untuk memanggil invoke-ai Edge Function (kompatibel RFC 011 & RFC 021 DTO)

import { useState, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import {
  DEFAULT_CREDIT_COST,
  FEATURE_LABELS,
  extractErrorCode,
  extractErrorMessage,
  extractQuotaFallbackMeta,
  humanizeAiErrorMessage,
  isQuotaOrCreditRejection,
  parseAiContentOrPassThrough,
  parseEdgeErrorBody,
} from './invokeAiHelpers'

export interface InvokeAIRequest {
  feature_slug?: string
  feature?: string
  messages?: Array<{ role: 'user' | 'assistant'; content: string | Array<unknown> }>
  payload?: Record<string, unknown>
  input_context?: Record<string, string>
  use_coins?: boolean
  session_id?: string
  message_count?: number
  force_reanalysis?: boolean
}

export interface InvokeAIResponse {
  success: boolean
  content: string
  sources?: Array<{ title: string; url: string; snippet: string; score?: number }>
  deduct_mode: 'quota' | 'coin' | 'cache'
  tokens_used: number
  cached?: boolean
  cached_at?: string
  scan_id?: string
  image_content_hash?: string
  analysis_version?: string
}

export interface PendingCoinConfirm {
  coinCost: number
  featureName: string
}

export function useInvokeAI() {
  const { user, setCoinBalance } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastErrorRef = useRef<string | null>(null)
  const [pendingCoinConfirm, setPendingCoinConfirm] = useState<PendingCoinConfirm | null>(null)
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null)

  const updateError = (msg: string | null) => {
    lastErrorRef.current = msg
    setError(msg)
  }

  const confirmCoinUsage = useCallback(() => {
    setPendingCoinConfirm(null)
    resolverRef.current?.(true)
    resolverRef.current = null
  }, [])

  const cancelCoinUsage = useCallback(() => {
    setPendingCoinConfirm(null)
    resolverRef.current?.(false)
    resolverRef.current = null
  }, [])

  const askCoinConfirmation = (coinCost: number, featureName: string): Promise<boolean> => {
    return new Promise((resolve) => {
      resolverRef.current = resolve
      setPendingCoinConfirm({ coinCost, featureName })
    })
  }

  const invoke = async <T = any>(req: InvokeAIRequest): Promise<T | null> => {
    setIsLoading(true)
    updateError(null)

    try {
      const feature_slug = req.feature_slug || req.feature
      if (!feature_slug) {
        updateError('Feature slug tidak ditemukan.')
        return null
      }

      const input_context = (req.input_context || req.payload || {}) as Record<string, string>
      const messages = req.messages || [
        { role: 'user', content: `Lakukan analisis untuk fitur ${feature_slug}` },
      ]
      const clientOperationId = crypto.randomUUID()

      const formattedPayload = {
        feature_slug,
        messages,
        input_context,
        use_coins: req.use_coins ?? false,
        session_id: req.session_id,
        message_count: req.message_count,
        idempotency_key: clientOperationId,
        client_operation_id: clientOperationId,
        force_reanalysis: req.force_reanalysis ?? false,
      }

      const callEdge = async (useCoins: boolean) => {
        return await supabase.functions.invoke('invoke-ai', {
          body: { ...formattedPayload, use_coins: useCoins },
        })
      }

      let res = await callEdge(formattedPayload.use_coins)

      if (res.error) {
        const errCtx = (res.error as { context?: { status?: number }; status?: number }).context
        const status = errCtx?.status ?? (res.error as { status?: number }).status
        const errBody = await parseEdgeErrorBody(errCtx)

        if (isQuotaOrCreditRejection(status, errBody, res.error.message)) {
          const meta = extractQuotaFallbackMeta(errBody, feature_slug)
          const coinCost = meta.coinCost ?? DEFAULT_CREDIT_COST[meta.featureSlug] ?? 3
          const featureLabel = FEATURE_LABELS[meta.featureSlug] ?? 'fitur ini'
          const confirmed = await askCoinConfirmation(coinCost, featureLabel)

          if (!confirmed) {
            updateError('INSUFFICIENT_CREDITS')
            return null
          }

          res = await callEdge(true)
        }
      }

      const { data, error: fnError } = res

      if (fnError) {
        console.error('[useInvokeAI] Edge Function Network/Internal Error:', fnError)
        const errCtx = (fnError as { context?: { status?: number } }).context
        const errBody = await parseEdgeErrorBody(errCtx)
        const fallbackMsg =
          typeof fnError.message === 'string'
            ? fnError.message
            : 'Terjadi kesalahan pada layanan AI. Coba lagi.'
        const rawMsg = extractErrorMessage(errBody, fallbackMsg)
        const errCode = extractErrorCode(errBody)
        const isCreditErr =
          errCode === 'INSUFFICIENT_CREDITS' ||
          errCtx?.status === 402 ||
          rawMsg.toLowerCase().includes('credit')

        updateError(isCreditErr ? 'INSUFFICIENT_CREDITS' : humanizeAiErrorMessage(rawMsg))
        return null
      }

      if (!data?.success && !data?.ok) {
        console.error('[useInvokeAI] Edge Function Logical Error:', data)
        const rawMsg = extractErrorMessage(data, 'Terjadi kesalahan saat memproses data.')
        const errCode = extractErrorCode(data)
        const isCreditErr =
          errCode === 'INSUFFICIENT_CREDITS' || rawMsg.toLowerCase().includes('credit')

        updateError(isCreditErr ? 'INSUFFICIENT_CREDITS' : humanizeAiErrorMessage(rawMsg))
        return null
      }

      if (user?.id) {
        void supabase
          .from('coin_balances')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()
          .then(
            ({ data: updatedCoin }) => {
              if (updatedCoin) setCoinBalance(updatedCoin)
            },
            (err: unknown) => {
              console.warn('[useInvokeAI] Failed to refresh credits:', err)
            }
          )
      }

      return parseAiContentOrPassThrough<T>(data as Record<string, unknown>)
    } catch (err: unknown) {
      console.error('[useInvokeAI] Unexpected error:', err)
      const errStr = err instanceof Error ? err.message.toLowerCase() : ''
      const msg =
        errStr.includes('abort') || errStr.includes('timeout')
          ? 'Waktu pemrosesan AI habis. Silakan coba klik Mulai Analisis lagi. Saldo Credit tetap aman.'
          : 'Koneksi ke server terputus atau tidak stabil. Periksa koneksi internet Anda dan coba lagi. Saldo Credit kamu aman.'
      updateError(msg)
      return null
    } finally {
      setIsLoading(false)
    }
  }

  return {
    invoke,
    isLoading,
    error,
    getLastError: () => lastErrorRef.current,
    clearError: () => updateError(null),
    pendingCoinConfirm,
    confirmCoinUsage,
    cancelCoinUsage,
    askCoinConfirmation,
  }
}
