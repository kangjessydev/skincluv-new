// src/hooks/useDashboardData.ts
// Hooks & interfaces — satu-satunya sumber kebenaran, cocok 1:1 dengan
// output RPC get_user_dashboard_summary() (Migration 095)

import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'

export interface DashboardProfile {
  skin_type?: string
  skin_concerns?: string[]
  analysis_notes?: string
}

export interface DashboardSkinAssessment {
  has_face_scan: boolean
  latest_score: number | null
  latest_status: string
  skin_type: string
  analysis_notes: string | null
  latest_scanned_at: string | null
  can_show_delta: boolean
  delta_score: number | null
  trend_direction: 'improving' | 'attention' | 'stable' | 'none'
  trend_label: string
}

export interface DashboardProductSummary {
  total_products_scanned: number
  safe_products_count: number
  avg_safety_score: number | null
}

export interface DashboardScanCounts {
  face_total: number
  ingredient_total: number
  total: number
}

export interface DashboardMissionItem {
  id: string
  slug?: string
  action?: string | null
  name: string
  coin_reward: number
  current_count: number
  target_count: number
  is_completed: boolean
}

export interface DashboardMissions {
  completed: number
  total: number
  active_list: DashboardMissionItem[]
}

export interface DashboardRecentScan {
  type: 'face' | 'ingredient'
  id: string
  title: string
  score: number | null
  created_at: string
  is_repeat?: boolean
}

export interface DashboardFaceTrendPoint {
  id: string
  score: number
  created_at: string
}

export interface DashboardSummaryData {
  profile: DashboardProfile
  skin_assessment: DashboardSkinAssessment
  product_summary: DashboardProductSummary
  scan_counts: DashboardScanCounts
  missions: DashboardMissions
  recent_scans: DashboardRecentScan[]
  /** 7 face scan terbaru non-repeat, diurutkan DESC untuk chart tren */
  face_trend: DashboardFaceTrendPoint[]
}

export function useDashboardData() {
  const { session, user } = useAuthStore()
  const [data, setData] = useState<DashboardSummaryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const userId = user?.id || session?.user?.id

  const fetchDashboard = useCallback(async () => {
    const seq = ++fetchSeqRef.current

    if (!userId) {
      if (isMountedRef.current) {
        setData(null)
        setError(null)
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data: summary, error: rpcError } = await supabase.rpc('get_user_dashboard_summary')
      if (!isMountedRef.current || seq !== fetchSeqRef.current) return

      if (rpcError) {
        console.error('[useDashboardData] RPC error:', rpcError)
        setError(rpcError.message || 'Gagal memuat ringkasan dashboard.')
      } else if (summary) {
        setData(summary as unknown as DashboardSummaryData)
      }
    } catch (err: unknown) {
      if (!isMountedRef.current || seq !== fetchSeqRef.current) return
      console.error('[useDashboardData] unexpected error:', err)
      const message = err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.'
      setError(message)
    } finally {
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setLoading(false)
      }
    }
  }, [userId])

  useEffect(() => {
    void fetchDashboard()
  }, [fetchDashboard])

  return {
    data,
    loading,
    error,
    refetch: fetchDashboard,
  }
}
