// src/hooks/useTransactionHistory.ts
// Hook riwayat tagihan Tripay dengan kolom publik eksplisit, limit aman & aksi Cek Status live.

import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { verifyPaymentAndSyncAccount } from '@/lib/paymentVerification'
import {
  PUBLIC_INVOICE_SELECT,
  isValidTripayRef,
  type InvoiceRecord,
} from '@/utils/tripayHelpers'
import type { ToastVariant } from '@/components/ui'

export const TRANSACTION_HISTORY_LIMIT = 100

export interface CheckStatusOutcome {
  variant: ToastVariant
  message: string
  updatedInvoice: InvoiceRecord | null
}

export function useTransactionHistory(userId?: string | null) {
  const { setSubscription, setCoinBalance } = useAuthStore()

  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [settlementPendingIds, setSettlementPendingIds] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTruncated, setIsTruncated] = useState(false)
  const [checkingInvoiceId, setCheckingInvoiceId] = useState<string | null>(null)

  const reqSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      reqSeqRef.current += 1
    }
  }, [])

  const loadInvoices = useCallback(async () => {
    const reqId = ++reqSeqRef.current
    if (!userId) {
      if (isMountedRef.current) {
        setInvoices([])
        setSettlementPendingIds({})
        setError(null)
        setIsTruncated(false)
        setCheckingInvoiceId(null)
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: dbErr } = await supabase
        .from('tripay_invoices')
        .select(PUBLIC_INVOICE_SELECT)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(TRANSACTION_HISTORY_LIMIT)

      if (dbErr) throw dbErr
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      const rows = (data as InvoiceRecord[]) || []
      setInvoices(rows)
      setIsTruncated(rows.length >= TRANSACTION_HISTORY_LIMIT)
    } catch (err) {
      console.error('[useTransactionHistory] Fetch error:', err)
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return
      setInvoices([])
      setIsTruncated(false)
      setError('Gagal memuat riwayat tagihan. Periksa koneksi lalu coba lagi.')
    } finally {
      if (isMountedRef.current && reqSeqRef.current === reqId) setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void loadInvoices()
  }, [loadInvoices])

  const checkInvoiceStatus = useCallback(
    async (invoice: InvoiceRecord): Promise<CheckStatusOutcome | null> => {
      if (checkingInvoiceId) return null

      const refCandidate = invoice.reference || invoice.merchant_ref
      if (!isValidTripayRef(refCandidate)) {
        return {
          variant: 'error',
          message: 'Format referensi tagihan tidak valid untuk pemeriksaan.',
          updatedInvoice: null,
        }
      }

      setCheckingInvoiceId(invoice.id)
      try {
        const result = await verifyPaymentAndSyncAccount(refCandidate.trim())
        if (!isMountedRef.current) return null

        if (result.refreshedSubscription !== undefined) {
          setSubscription(result.refreshedSubscription)
        }
        if (result.refreshedCoins !== undefined) {
          setCoinBalance(result.refreshedCoins)
        }

        const updatedInvoice = result.invoice
        if (updatedInvoice) {
          setInvoices((prev) =>
            prev.map((row) =>
              row.id === invoice.id || row.id === updatedInvoice.id ? updatedInvoice : row
            )
          )
        }

        const pendingFlag = result.viewState === 'settlement_pending'
        setSettlementPendingIds((prev) => ({ ...prev, [invoice.id]: pendingFlag }))

        switch (result.viewState) {
          case 'paid':
            return {
              variant: 'success',
              message: 'Pembayaran terkonfirmasi lunas! Paket aktif kamu telah diperbarui.',
              updatedInvoice,
            }
          case 'settlement_pending':
            return {
              variant: 'warning',
              message:
                'Pembayaran sudah diterima gateway, aktivasi paket sedang diproses. Mohon jangan membayar ulang.',
              updatedInvoice,
            }
          case 'unpaid':
            return {
              variant: 'info',
              message: 'Tagihan masih menunggu penyelesaian pembayaran di Tripay.',
              updatedInvoice,
            }
          case 'terminal':
            return {
              variant: 'warning',
              message: 'Status tagihan telah kedaluwarsa, dibatalkan, atau di-refund.',
              updatedInvoice,
            }
          default:
            return {
              variant: 'error',
              message: result.errorMessage || 'Gagal memeriksa status tagihan ke gateway.',
              updatedInvoice,
            }
        }
      } catch (err) {
        console.error('[useTransactionHistory] Check status error:', err)
        if (!isMountedRef.current) return null
        return {
          variant: 'error',
          message: 'Terjadi gangguan jaringan saat memeriksa status pembayaran.',
          updatedInvoice: null,
        }
      } finally {
        if (isMountedRef.current) setCheckingInvoiceId(null)
      }
    },
    [checkingInvoiceId, setSubscription, setCoinBalance]
  )

  return {
    invoices,
    settlementPendingIds,
    loading,
    error,
    isTruncated,
    checkingInvoiceId,
    reload: loadInvoices,
    checkInvoiceStatus,
  }
}
