import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { computeAuditStats } from '@/components/admin/audit/auditLogHelpers'
import { fetchAdminAuditLogs } from '@/components/admin/audit/auditLogsService'
import type { AdminAuditLog } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { downloadJsonFile } from '@/utils/downloadJson'
import { getWibDateKey } from '@/utils/wibTime'

export function useAdminAuditLogs() {
  const [logs, setLogs] = useState<AdminAuditLog[]>([])
  const [serverTotalCount, setServerTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [targetFilter, setTargetFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [pageSize, setPageSize] = useState(25)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null)

  const requestSeqRef = useRef(0)

  const loadLogs = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const result = await fetchAdminAuditLogs({
        actionFilter,
        targetFilter,
        roleFilter,
        limit: 300,
      })

      if (seq !== requestSeqRef.current) return
      setLogs(result.items)
      setServerTotalCount(result.totalCount)
    } catch (err) {
      if (seq !== requestSeqRef.current) return
      setErrorMessage(sanitizeAdminError(err, 'Gagal memuat log audit admin.'))
      setLogs([])
      setServerTotalCount(0)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }, [actionFilter, targetFilter, roleFilter])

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

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return logs
    return logs.filter((log) => {
      const emailMatch = log.actor_email?.toLowerCase().includes(q)
      const actionMatch = log.action.toLowerCase().includes(q)
      const targetTypeMatch = log.target_type.toLowerCase().includes(q)
      const targetIdMatch = log.target_id?.toLowerCase().includes(q)
      const detailsMatch = JSON.stringify(log.details ?? {}).toLowerCase().includes(q)
      return Boolean(emailMatch || actionMatch || targetTypeMatch || targetIdMatch || detailsMatch)
    })
  }, [logs, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredLogs.slice(start, start + pageSize)
  }, [filteredLogs, safePage, pageSize])

  const stats = useMemo(() => computeAuditStats(logs), [logs])

  const handleExportJson = () => {
    const exportData = filteredLogs.map((l) => ({
      id: l.id,
      timestamp: l.created_at,
      actor_email: l.actor_email,
      actor_role: l.actor_role,
      action: l.action,
      target_type: l.target_type,
      target_id: l.target_id,
      details: l.details,
    }))

    const ok = downloadJsonFile(exportData, `skincluv-audit-logs-${getWibDateKey()}.json`)
    if (!ok) {
      setErrorMessage('Gagal mengekspor log audit ke berkas JSON.')
    }
  }

  return {
    logs,
    serverTotalCount,
    filteredLogs,
    paginatedLogs,
    stats,
    isLoading,
    errorMessage,
    searchQuery,
    setSearchQuery: (q: string) => {
      setSearchQuery(q)
      setCurrentPage(1)
    },
    actionFilter,
    setActionFilter: (next: string) => {
      setActionFilter(next)
      setCurrentPage(1)
    },
    targetFilter,
    setTargetFilter: (next: string) => {
      setTargetFilter(next)
      setCurrentPage(1)
    },
    roleFilter,
    setRoleFilter: (next: string) => {
      setRoleFilter(next)
      setCurrentPage(1)
    },
    pageSize,
    setPageSize: (size: number) => {
      setPageSize(size)
      setCurrentPage(1)
    },
    currentPage: safePage,
    totalPages,
    setCurrentPage,
    selectedLog,
    setSelectedLog,
    handleExportJson,
    reload: loadLogs,
  }
}
