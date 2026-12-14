import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchAiTelemetryLogs, fetchLogFilterFeatures } from '@/components/admin/ai-logs/logsService'
import type {
  AiTelemetryLogItem,
  AiTelemetrySummary,
  LogFeatureOption,
  LogStatusFilter,
} from '@/components/admin/ai-logs/types'
import { sanitizeAdminError } from '@/utils/adminPermissions'

const INITIAL_SUMMARY: AiTelemetrySummary = {
  total_matching: 0,
  success_count: 0,
  error_count: 0,
  avg_latency_ms: 0,
  total_tokens: 0,
  total_input_tokens: 0,
  total_output_tokens: 0,
  total_cost_usd: 0,
}

export function useAdminLogs() {
  const [logs, setLogs] = useState<AiTelemetryLogItem[]>([])
  const [summary, setSummary] = useState<AiTelemetrySummary>(INITIAL_SUMMARY)
  const [totalCount, setTotalCount] = useState(0)
  const [features, setFeatures] = useState<LogFeatureOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<LogStatusFilter>('all')
  const [featureFilter, setFeatureFilter] = useState<string>('all')
  const [includeBackground, setIncludeBackground] = useState(false)
  const [pageSize, setPageSize] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedLog, setSelectedLog] = useState<AiTelemetryLogItem | null>(null)

  const requestSeqRef = useRef(0)
  const isFirstSearchEffectRef = useRef(true)

  useEffect(() => {
    if (isFirstSearchEffectRef.current) {
      isFirstSearchEffectRef.current = false
      return
    }
    const timer = window.setTimeout(() => {
      const normalized = searchInput.trim()
      setDebouncedSearch(normalized)
      setCurrentPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    fetchLogFilterFeatures()
      .then((rows) => {
        if (!cancelled) setFeatures(rows)
      })
      .catch((err) => {
        if (import.meta.env.DEV) {
          console.warn('[useAdminLogs] Failed loading feature filters:', err)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const loadLogs = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const result = await fetchAiTelemetryLogs({
        limit: pageSize,
        offset: (currentPage - 1) * pageSize,
        status: statusFilter,
        featureSlug: featureFilter,
        search: debouncedSearch,
        includeBackground,
      })

      if (seq !== requestSeqRef.current) return
      setLogs(result.items)
      setSummary(result.summary)
      setTotalCount(result.total_count)
    } catch (err) {
      if (seq !== requestSeqRef.current) return
      setErrorMessage(sanitizeAdminError(err, 'Gagal memuat log permintaan AI dari server.'))
      setLogs([])
      setSummary(INITIAL_SUMMARY)
      setTotalCount(0)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [pageSize, currentPage, statusFilter, featureFilter, debouncedSearch, includeBackground])

  useEffect(() => {
    void loadLogs()
  }, [loadLogs])

  useEffect(() => {
    if (!selectedLog) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedLog(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedLog])

  const handleStatusChange = (next: LogStatusFilter) => {
    setStatusFilter(next)
    setCurrentPage(1)
  }

  const handleFeatureChange = (next: string) => {
    setFeatureFilter(next)
    setCurrentPage(1)
  }

  const handleToggleBackground = (checked: boolean) => {
    setIncludeBackground(checked)
    setCurrentPage(1)
  }

  const handlePageSizeChange = (next: number) => {
    setPageSize(next)
    setCurrentPage(1)
  }

  const clearSearch = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCurrentPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  return {
    logs,
    summary,
    totalCount,
    features,
    isLoading,
    errorMessage,
    searchInput,
    setSearchInput,
    debouncedSearch,
    clearSearch,
    statusFilter,
    handleStatusChange,
    featureFilter,
    handleFeatureChange,
    includeBackground,
    handleToggleBackground,
    pageSize,
    handlePageSizeChange,
    currentPage,
    totalPages,
    setCurrentPage,
    selectedLog,
    setSelectedLog,
    reload: loadLogs,
  }
}
