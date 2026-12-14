import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  EMPTY_USERS_KPIS,
  parseCsListResponse,
  parseCsSummary,
  type AdminUserItem,
  type AdminUsersKpis,
  type CsCustomerSummary,
  type UserRoleFilter,
  type UserTierFilter,
} from '@/components/admin/users/types'

export const USERS_PAGE_SIZE = 50

export interface AdminUsersFeedback {
  type: 'success' | 'error'
  message: string
}

export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [kpis, setKpis] = useState<AdminUsersKpis>(EMPTY_USERS_KPIS)
  const [totalCount, setTotalCount] = useState(0)
  const [offset, setOffset] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [tierFilter, setTierFilter] = useState<UserTierFilter>('ALL')
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('ALL')
  const [feedback, setFeedback] = useState<AdminUsersFeedback | null>(null)

  const [csSummaryUser, setCsSummaryUser] = useState<AdminUserItem | null>(null)
  const [csSummaryData, setCsSummaryData] = useState<CsCustomerSummary | null>(null)
  const [isLoadingCsSummary, setIsLoadingCsSummary] = useState(false)
  const [csSummaryError, setCsSummaryError] = useState<string | null>(null)

  const isMountedRef = useRef(true)
  const listReqSeqRef = useRef(0)
  const summaryReqSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
      setOffset(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const handleTierFilterChange = useCallback((next: UserTierFilter) => {
    setTierFilter(next)
    setOffset(0)
  }, [])

  const handleRoleFilterChange = useCallback((next: UserRoleFilter) => {
    setRoleFilter(next)
    setOffset(0)
  }, [])

  const loadUsers = useCallback(
    async (clearFeedback = false) => {
      const seq = ++listReqSeqRef.current
      setIsLoading(true)
      if (clearFeedback) setFeedback(null)

      try {
        const { data, error } = await supabase.rpc('cs_list_customers', {
          p_search: debouncedSearch || null,
          p_tier: tierFilter,
          p_role: roleFilter,
          p_limit: USERS_PAGE_SIZE,
          p_offset: offset,
        })

        if (!isMountedRef.current || seq !== listReqSeqRef.current) return
        if (error) throw error

        const parsed = parseCsListResponse(data)
        if (!parsed) {
          throw new Error('Respons direktori pelanggan tidak valid.')
        }

        setUsers(parsed.items)
        setTotalCount(parsed.total_count)
        setKpis(parsed.kpis)
      } catch (err) {
        console.error('[useAdminUsers] Error loading customers:', err)
        if (isMountedRef.current && seq === listReqSeqRef.current) {
          setFeedback({
            type: 'error',
            message: sanitizeAdminError(err, 'Gagal memuat direktori pelanggan dari server.'),
          })
        }
      } finally {
        if (isMountedRef.current && seq === listReqSeqRef.current) {
          setIsLoading(false)
        }
      }
    },
    [debouncedSearch, tierFilter, roleFilter, offset]
  )

  useEffect(() => {
    void loadUsers(false)
  }, [loadUsers])

  const openCsSummary = useCallback(async (user: AdminUserItem) => {
    const seq = ++summaryReqSeqRef.current
    setCsSummaryUser(user)
    setCsSummaryData(null)
    setCsSummaryError(null)
    setIsLoadingCsSummary(true)

    try {
      const { data, error } = await supabase.rpc('cs_get_customer_summary', {
        p_target_user_id: user.id,
      })

      if (!isMountedRef.current || seq !== summaryReqSeqRef.current) return
      if (error) throw error

      const parsed = parseCsSummary(data)
      if (!parsed) {
        throw new Error('Format ringkasan pelanggan CS tidak valid.')
      }
      setCsSummaryData(parsed)
    } catch (err) {
      console.error('[useAdminUsers] Error loading CS summary:', err)
      if (isMountedRef.current && seq === summaryReqSeqRef.current) {
        setCsSummaryError(
          sanitizeAdminError(err, 'Gagal memuat ringkasan pelanggan CS dari server.')
        )
      }
    } finally {
      if (isMountedRef.current && seq === summaryReqSeqRef.current) {
        setIsLoadingCsSummary(false)
      }
    }
  }, [])

  const closeCsSummary = useCallback(() => {
    summaryReqSeqRef.current++
    setCsSummaryUser(null)
    setCsSummaryData(null)
    setCsSummaryError(null)
    setIsLoadingCsSummary(false)
  }, [])

  const adjustUserCredits = useCallback(
    async (user: AdminUserItem, amount: number, reason: string): Promise<boolean> => {
      try {
        const { data: newBalance, error } = await supabase.rpc('admin_adjust_user_coins', {
          p_target_user_id: user.id,
          p_amount: amount,
          p_reason: reason.trim() || 'Admin Adjustment',
        })
        if (error) throw error

        const label = user.full_name || user.username || user.id.slice(0, 8)
        setFeedback({
          type: 'success',
          message: `Berhasil mengubah saldo AI Credits ${label} sebesar ${
            amount > 0 ? `+${amount}` : amount
          } Credits. Saldo baru: ${newBalance} AI Credits.`,
        })
        await loadUsers(false)
        return true
      } catch (err) {
        console.error('[useAdminUsers] Error adjusting credits:', err)
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal menyesuaikan saldo AI Credits pengguna.'),
        })
        return false
      }
    },
    [loadUsers]
  )

  const changeUserRole = useCallback(
    async (user: AdminUserItem, nextRole: string): Promise<boolean> => {
      try {
        const { error } = await supabase.rpc('admin_set_user_role', {
          p_target_user_id: user.id,
          p_role: nextRole,
        })
        if (error) throw error

        const label = user.full_name || user.username || user.id.slice(0, 8)
        setFeedback({
          type: 'success',
          message: `Hak akses ${label} berhasil diperbarui menjadi ${nextRole.toUpperCase()}.`,
        })
        await loadUsers(false)
        return true
      } catch (err) {
        console.error('[useAdminUsers] Error changing role:', err)
        setFeedback({
          type: 'error',
          message: sanitizeAdminError(err, 'Gagal mengubah hak akses pengguna.'),
        })
        return false
      }
    },
    [loadUsers]
  )

  return {
    users,
    kpis,
    totalCount,
    offset,
    setOffset,
    isLoading,
    searchQuery,
    setSearchQuery,
    tierFilter,
    setTierFilter: handleTierFilterChange,
    roleFilter,
    setRoleFilter: handleRoleFilterChange,
    feedback,
    setFeedback,
    loadUsers,
    csSummaryUser,
    csSummaryData,
    csSummaryError,
    isLoadingCsSummary,
    openCsSummary,
    closeCsSummary,
    adjustUserCredits,
    changeUserRole,
  }
}
