// src/hooks/useCoinHistory.ts
// Hook riwayat mutasi AI Credits berbasis arah amount riil (anti pembalikan admin_adjustment negatif).

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import {
  getCoinDirection,
  type CoinTransactionRow,
} from '@/utils/coinLedgerHelpers'

export const COIN_HISTORY_LIMIT = 200

export function useCoinHistory(userId?: string | null) {
  const [transactions, setTransactions] = useState<CoinTransactionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTruncated, setIsTruncated] = useState(false)

  const reqSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      reqSeqRef.current += 1
    }
  }, [])

  const loadCoinHistory = useCallback(async () => {
    const reqId = ++reqSeqRef.current
    if (!userId) {
      if (isMountedRef.current) {
        setTransactions([])
        setError(null)
        setIsTruncated(false)
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: dbErr } = await supabase
        .from('coin_transactions')
        .select('id, amount, type, notes, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(COIN_HISTORY_LIMIT)

      if (dbErr) throw dbErr
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return

      const rows = (data as unknown as CoinTransactionRow[]) || []
      setTransactions(rows)
      setIsTruncated(rows.length >= COIN_HISTORY_LIMIT)
    } catch (err) {
      console.error('[useCoinHistory] Fetch error:', err)
      if (!isMountedRef.current || reqSeqRef.current !== reqId) return
      setTransactions([])
      setIsTruncated(false)
      setError('Gagal memuat mutasi AI Credits. Periksa koneksi lalu coba lagi.')
    } finally {
      if (isMountedRef.current && reqSeqRef.current === reqId) setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void loadCoinHistory()
  }, [loadCoinHistory])

  const summary = useMemo(() => {
    let totalIncome = 0
    let totalExpense = 0
    let creditCount = 0
    let debitCount = 0

    for (const tx of transactions) {
      const dir = getCoinDirection(tx.amount)
      if (dir === 'credit') {
        totalIncome += tx.amount
        creditCount += 1
      } else if (dir === 'debit') {
        totalExpense += Math.abs(tx.amount)
        debitCount += 1
      }
    }

    return { totalIncome, totalExpense, creditCount, debitCount }
  }, [transactions])

  return {
    transactions,
    loading,
    error,
    isTruncated,
    ...summary,
    reload: loadCoinHistory,
  }
}
