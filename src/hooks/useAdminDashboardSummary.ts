import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { sanitizeAdminError, type AdminPermissions } from '@/utils/adminPermissions'
import { parseCsListResponse } from '@/components/admin/users/types'
import { fetchFinancialSummary } from '@/components/admin/financials/financialsService'
import { buildWibPeriodRange } from '@/components/admin/financials/periodHelpers'
import { invokeSystemHealthProbe } from '@/components/admin/health/systemHealthService'
import type { ServiceHealthItem } from '@/components/admin/health/types'

export interface DashboardUsersSummary {
  totalUsers: number
  activeSubscribers: number
  staffCount: number
}

export interface DashboardFinanceSummary {
  revenueIdr: number
  paidInvoicesCount: number
  aiCostUsd: number
  aiCostIdr: number
  totalAiCalls: number
  periodLabel: string
}

export interface DashboardHealthSummary {
  operationalCount: number
  totalServices: number
  degradedCount: number
  downCount: number
  avgLatencyMs: number
  services: ServiceHealthItem[]
}

export interface DashboardErrors {
  users?: string
  finance?: string
  health?: string
  products?: string
}

export function useAdminDashboardSummary(perms: AdminPermissions) {
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const [usersSummary, setUsersSummary] = useState<DashboardUsersSummary | null>(null)
  const [financeSummary, setFinanceSummary] = useState<DashboardFinanceSummary | null>(null)
  const [healthSummary, setHealthSummary] = useState<DashboardHealthSummary | null>(null)
  const [activeProductsCount, setActiveProductsCount] = useState<number | null>(null)
  const [errors, setErrors] = useState<DashboardErrors>({})

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  const { canSeeUsers, canSeeBusiness, isSuper, canSeeConfig } = perms

  const refresh = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)

    const range = buildWibPeriodRange('MTD', '', '')
    const nextErrors: DashboardErrors = {}

    const usersPromise = canSeeUsers
      ? supabase.rpc('cs_list_customers', {
          p_search: null,
          p_tier: 'ALL',
          p_role: 'ALL',
          p_limit: 1,
          p_offset: 0,
        })
      : null

    const financePromise = canSeeBusiness ? fetchFinancialSummary(range) : null
    const healthPromise = isSuper ? invokeSystemHealthProbe('all') : null
    const productsPromise = canSeeConfig
      ? supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true)
      : null

    const [usersRes, financeRes, healthRes, productsRes] = await Promise.allSettled([
      usersPromise ?? Promise.resolve(null),
      financePromise ?? Promise.resolve(null),
      healthPromise ?? Promise.resolve(null),
      productsPromise ?? Promise.resolve(null),
    ])

    if (!isMountedRef.current || seq !== reqSeqRef.current) return

    if (canSeeUsers) {
      if (usersRes.status === 'fulfilled' && usersRes.value) {
        if (usersRes.value.error) {
          nextErrors.users = sanitizeAdminError(usersRes.value.error, 'Gagal memuat metrik pengguna.')
        } else {
          const parsed = parseCsListResponse(usersRes.value.data)
          if (parsed) {
            setUsersSummary({
              totalUsers: parsed.kpis.total_users,
              activeSubscribers: parsed.kpis.active_subscribers,
              staffCount: parsed.kpis.staff_count,
            })
          } else {
            nextErrors.users = 'Format ringkasan pengguna tidak valid.'
          }
        }
      } else if (usersRes.status === 'rejected') {
        nextErrors.users = sanitizeAdminError(usersRes.reason, 'Gagal memuat metrik pengguna.')
      }
    }

    if (canSeeBusiness) {
      if (financeRes.status === 'fulfilled' && financeRes.value) {
        const summary = financeRes.value
        setFinanceSummary({
          revenueIdr: summary.current.revenue_idr,
          paidInvoicesCount: summary.current.paid_invoices_count,
          aiCostUsd: summary.current.cost_usd,
          aiCostIdr: Math.round(summary.current.cost_usd * summary.wac_rate_idr),
          totalAiCalls: summary.current.total_calls,
          periodLabel: range.label,
        })
      } else if (financeRes.status === 'rejected') {
        nextErrors.finance = sanitizeAdminError(financeRes.reason, 'Gagal memuat ringkasan finansial.')
      }
    }

    if (isSuper) {
      if (healthRes.status === 'fulfilled' && healthRes.value) {
        const probe = healthRes.value
        const operationalCount = probe.services.filter((s) => s.status === 'operational').length
        const downCount = probe.services.filter((s) => s.status === 'down').length
        const degradedCount = probe.services.length - operationalCount - downCount
        setHealthSummary({
          operationalCount,
          totalServices: probe.services.length,
          degradedCount,
          downCount,
          avgLatencyMs: probe.telemetry_24h.avg_latency_ms,
          services: probe.services,
        })
      } else if (healthRes.status === 'rejected') {
        nextErrors.health = sanitizeAdminError(healthRes.reason, 'Probe kesehatan sistem gagal.')
      }
    }

    if (canSeeConfig) {
      if (productsRes.status === 'fulfilled' && productsRes.value) {
        if (productsRes.value.error) {
          nextErrors.products = sanitizeAdminError(productsRes.value.error, 'Gagal menghitung katalog produk.')
        } else {
          setActiveProductsCount(productsRes.value.count ?? 0)
        }
      } else if (productsRes.status === 'rejected') {
        nextErrors.products = sanitizeAdminError(productsRes.reason, 'Gagal menghitung katalog produk.')
      }
    }

    setErrors(nextErrors)
    setLastUpdatedAt(new Date().toISOString())
    setIsLoading(false)
  }, [canSeeUsers, canSeeBusiness, isSuper, canSeeConfig])

  useEffect(() => {
    isMountedRef.current = true
    void refresh()
    return () => {
      isMountedRef.current = false
    }
  }, [refresh])

  return {
    isLoading,
    lastUpdatedAt,
    usersSummary,
    financeSummary,
    healthSummary,
    activeProductsCount,
    errors,
    refresh,
  }
}
