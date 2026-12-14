import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { computeMacroFinancials, computeProviderRunwayAnalytics } from '@/components/admin/financials/financialCalculations'
import {
  deleteProviderDeposit,
  fetchAiProviders,
  fetchFinancialSummary,
  fetchProviderDepositsPage,
  registerAiVendor,
  saveProviderDeposit,
} from '@/components/admin/financials/financialsService'
import { buildWibPeriodRange, getDefaultCustomDates } from '@/components/admin/financials/periodHelpers'
import {
  DEPOSITS_PAGE_SIZE,
  FALLBACK_USD_TO_IDR,
  type AdminFinancialSummary,
  type AiProviderRecord,
  type DepositFormState,
  type FinancialFeedback,
  type FinancialPeriod,
  type ProviderDepositRecord,
  type VendorFormState,
} from '@/components/admin/financials/types'

const EMPTY_SUMMARY: AdminFinancialSummary = {
  wac_rate_idr: FALLBACK_USD_TO_IDR,
  wac_rate_source: 'fallback_default',
  current: {
    revenue_idr: 0,
    paid_invoices_count: 0,
    cost_usd: 0,
    total_calls: 0,
    total_tokens: 0,
    input_tokens: 0,
    output_tokens: 0,
    deposit_paid_idr: 0,
    deposit_credited_usd: 0,
    deposit_credited_tokens: 0,
    deposits_count: 0,
  },
  previous: null,
  feature_breakdown: [],
  provider_runway: [],
  daily_series: [],
}

export function useAdminFinancials() {
  const defaultDates = useMemo(() => getDefaultCustomDates(), [])
  const [period, setPeriod] = useState<FinancialPeriod>('MTD')
  const [customStartDate, setCustomStartDate] = useState(defaultDates.start)
  const [customEndDate, setCustomEndDate] = useState(defaultDates.end)

  const [summary, setSummary] = useState<AdminFinancialSummary>(EMPTY_SUMMARY)
  const [providers, setProviders] = useState<AiProviderRecord[]>([])
  const [deposits, setDeposits] = useState<ProviderDepositRecord[]>([])
  const [totalDepositsCount, setTotalDepositsCount] = useState(0)
  const [hasMoreDeposits, setHasMoreDeposits] = useState(false)
  const [depositsLimit, setDepositsLimit] = useState(DEPOSITS_PAGE_SIZE)
  const [depositFilter, setDepositFilter] = useState<string>('all')

  const [isLoading, setIsLoading] = useState(true)
  const [isDepositsLoading, setIsDepositsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<FinancialFeedback | null>(null)

  const isMountedRef = useRef(true)
  const summarySeqRef = useRef(0)
  const depositsSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 4500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const periodRange = useMemo(
    () => buildWibPeriodRange(period, customStartDate, customEndDate),
    [period, customStartDate, customEndDate]
  )

  const loadSummaryAndProviders = useCallback(async () => {
    if (!periodRange.isValidCustomRange) return
    const seq = ++summarySeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const [sumRes, provRes] = await Promise.all([
        fetchFinancialSummary(periodRange),
        fetchAiProviders(),
      ])
      if (!isMountedRef.current || seq !== summarySeqRef.current) return
      setSummary(sumRes)
      setProviders(provRes)
    } catch (err) {
      console.error('[useAdminFinancials] summary error:', err)
      if (isMountedRef.current && seq === summarySeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal memuat ringkasan finansial dari server.'))
      }
    } finally {
      if (isMountedRef.current && seq === summarySeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [periodRange])

  const loadDeposits = useCallback(async () => {
    const seq = ++depositsSeqRef.current
    setIsDepositsLoading(true)
    try {
      const res = await fetchProviderDepositsPage(depositsLimit, depositFilter)
      if (!isMountedRef.current || seq !== depositsSeqRef.current) return
      setDeposits(res.deposits)
      setTotalDepositsCount(res.totalCount)
      setHasMoreDeposits(res.hasMore)
    } catch (err) {
      console.error('[useAdminFinancials] deposits error:', err)
      if (isMountedRef.current && seq === depositsSeqRef.current) {
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal memuat riwayat deposit.'),
        })
      }
    } finally {
      if (isMountedRef.current && seq === depositsSeqRef.current) {
        setIsDepositsLoading(false)
      }
    }
  }, [depositsLimit, depositFilter])

  useEffect(() => {
    void loadSummaryAndProviders()
  }, [loadSummaryAndProviders])

  useEffect(() => {
    void loadDeposits()
  }, [loadDeposits])

  const loadAll = useCallback(async () => {
    await Promise.all([loadSummaryAndProviders(), loadDeposits()])
  }, [loadSummaryAndProviders, loadDeposits])

  const loadMoreDeposits = useCallback(() => {
    setDepositsLimit((prev) => prev + DEPOSITS_PAGE_SIZE)
  }, [])

  const changeDepositFilter = useCallback((nextFilter: string) => {
    setDepositFilter(nextFilter)
    setDepositsLimit(DEPOSITS_PAGE_SIZE)
  }, [])

  const effectiveDays =
    period === 'ALL_TIME' && summary.daily_series.length > 0
      ? summary.daily_series.length
      : periodRange.daysInPeriod

  const financials = useMemo(
    () => computeMacroFinancials(summary, effectiveDays),
    [summary, effectiveDays]
  )

  const providerAnalytics = useMemo(
    () => computeProviderRunwayAnalytics(summary.provider_runway, summary.wac_rate_idr),
    [summary.provider_runway, summary.wac_rate_idr]
  )

  const handleSaveDeposit = useCallback(
    async (editingId: string | null, form: DepositFormState) => {
      const res = await saveProviderDeposit(editingId, form, providers)
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: editingId ? 'Catatan deposit berhasil diperbarui.' : 'Deposit provider berhasil disimpan.',
        })
        await loadAll()
      }
      return res
    },
    [providers, loadAll]
  )

  const handleDeleteDeposit = useCallback(
    async (depositId: string) => {
      const res = await deleteProviderDeposit(depositId)
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Catatan deposit berhasil dihapus dari pembukuan.' })
        await loadAll()
      } else {
        setFeedback({ type: 'error', message: res.errorMessage || 'Gagal menghapus deposit.' })
      }
      return res
    },
    [loadAll]
  )

  const handleRegisterVendor = useCallback(
    async (form: VendorFormState) => {
      const res = await registerAiVendor(form)
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Vendor "${form.name.trim()}" berhasil didaftarkan ke registri pembukuan.`,
        })
        await loadAll()
      }
      return res
    },
    [loadAll]
  )

  return {
    period,
    setPeriod,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    periodRange,
    summary,
    financials,
    providerAnalytics,
    providers,
    deposits,
    totalDepositsCount,
    hasMoreDeposits,
    depositFilter,
    changeDepositFilter,
    isLoading,
    isDepositsLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadAll,
    loadMoreDeposits,
    handleSaveDeposit,
    handleDeleteDeposit,
    handleRegisterVendor,
  }
}
