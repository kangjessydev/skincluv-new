import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  computeAdminTransactionsStats,
  executeCreateManualPass,
  executeManualSettleInvoice,
  executeSyncTripayInvoice,
  fetchAdminInvoicesPage,
  filterAdminInvoices,
} from '@/components/admin/transactions/transactionsService'
import type {
  AdminInvoiceRecord,
  AdminTransactionsStats,
  InvoiceStatusFilter,
} from '@/components/admin/transactions/types'

export const INVOICES_PAGE_SIZE = 200

export function useAdminTransactions() {
  const [invoices, setInvoices] = useState<AdminInvoiceRecord[]>([])
  const [invoicesLimit, setInvoicesLimit] = useState(INVOICES_PAGE_SIZE)
  const [totalInvoicesCount, setTotalInvoicesCount] = useState<number | null>(null)
  const [hasMoreInvoices, setHasMoreInvoices] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<InvoiceStatusFilter>('ALL')
  const [planFilter, setPlanFilter] = useState('ALL')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pageFeedback, setPageFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const loadInvoices = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const result = await fetchAdminInvoicesPage(invoicesLimit)
      if (!isMountedRef.current || seq !== reqSeqRef.current) return

      setInvoices(result.invoices)
      setTotalInvoicesCount(result.totalCount)
      setHasMoreInvoices(result.hasMore)
    } catch (err) {
      console.error('[useAdminTransactions] Error loading invoices:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal mengambil data tagihan dari server.'))
      }
    } finally {
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [invoicesLimit])

  useEffect(() => {
    void loadInvoices()
  }, [loadInvoices])

  const stats: AdminTransactionsStats = useMemo(
    () => computeAdminTransactionsStats(invoices, totalInvoicesCount),
    [invoices, totalInvoicesCount]
  )

  const filteredInvoices = useMemo(
    () => filterAdminInvoices(invoices, statusFilter, planFilter, searchQuery),
    [invoices, statusFilter, planFilter, searchQuery]
  )

  const syncTripayInvoice = useCallback(
    (inv: AdminInvoiceRecord) => executeSyncTripayInvoice(inv, loadInvoices),
    [loadInvoices]
  )

  const manualSettleInvoice = useCallback(
    (merchantRef: string, notes: string) =>
      executeManualSettleInvoice(merchantRef, notes, loadInvoices),
    [loadInvoices]
  )

  const createManualPass = useCallback(
    async (
      userId: string,
      planSlug: string,
      notes: string,
      durationDays = 30,
      isComped = false
    ) => {
      const res = await executeCreateManualPass(
        userId,
        planSlug,
        notes,
        loadInvoices,
        durationDays,
        isComped
      )
      if (res.ok) {
        setPageFeedback({
          type: 'success',
          message: isComped
            ? `Akses gratis partner ${planSlug.toUpperCase()} (${durationDays} hari) berhasil diaktifkan (Rp 0).`
            : `Paket manual ${planSlug.toUpperCase()} (${durationDays} hari) berhasil diterbitkan dan diaktifkan.`,
        })
      }
      return res
    },
    [loadInvoices]
  )

  return {
    invoices,
    filteredInvoices,
    stats,
    totalInvoicesCount,
    hasMoreInvoices,
    setInvoicesLimit,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    errorMessage,
    pageFeedback,
    setPageFeedback,
    loadInvoices,
    syncTripayInvoice,
    manualSettleInvoice,
    createManualPass,
  }
}
