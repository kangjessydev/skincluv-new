import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { sanitizeAdminError, type AdminPermissions } from '@/utils/adminPermissions'
import { invokeSystemHealthProbe } from '@/components/admin/health/systemHealthService'
import type { ServiceHealthItem } from '@/components/admin/health/types'
import {
  parseSintesisFunnelSummary,
  type SintesisFunnelSummary,
} from '@/components/admin/dashboard/sintesisSummaryTypes'

export interface DashboardHealthSummary {
  operationalCount: number
  totalServices: number
  degradedCount: number
  downCount: number
  avgLatencyMs: number
  services: ServiceHealthItem[]
}

export interface DashboardErrors {
  funnel?: string
  health?: string
}

export function useAdminDashboardSummary(perms: AdminPermissions) {
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const [funnel, setFunnel] = useState<SintesisFunnelSummary | null>(null)
  const [healthSummary, setHealthSummary] = useState<DashboardHealthSummary | null>(null)
  const [errors, setErrors] = useState<DashboardErrors>({})

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  const { isSuper } = perms

  const refresh = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)

    const nextErrors: DashboardErrors = {}

    const funnelPromise = supabase.rpc('admin_get_sintesis_funnel_summary')
    const healthPromise = isSuper ? invokeSystemHealthProbe('all') : null

    const [funnelRes, healthRes] = await Promise.allSettled([
      funnelPromise,
      healthPromise ?? Promise.resolve(null),
    ])

    if (!isMountedRef.current || seq !== reqSeqRef.current) return

    if (funnelRes.status === 'fulfilled') {
      if (funnelRes.value.error) {
        nextErrors.funnel = sanitizeAdminError(
          funnelRes.value.error,
          'Gagal memuat ringkasan operasional Sintesis.'
        )
      } else {
        const parsed = parseSintesisFunnelSummary(funnelRes.value.data)
        if (parsed) {
          setFunnel(parsed)
        } else {
          nextErrors.funnel = 'Format data ringkasan Sintesis tidak valid.'
        }
      }
    } else {
      nextErrors.funnel = sanitizeAdminError(
        funnelRes.reason,
        'Gagal memuat ringkasan operasional Sintesis.'
      )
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

    setErrors(nextErrors)
    setLastUpdatedAt(new Date().toISOString())
    setIsLoading(false)
  }, [isSuper])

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
    funnel,
    healthSummary,
    errors,
    refresh,
  }
}
