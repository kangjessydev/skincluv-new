// src/hooks/useScanHistory.ts
// Race-safe scan history fetcher with Invariant 9 (is_repeat=false), error retry & logout cleanup.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { resolveEffectiveUserId } from '@/lib/faceScanPersistence'
import { useAuthStore } from '@/store/authStore'
import type { FaceScan, IngredientScan, SkinProfile } from '@/types/database'
import {
  buildFallbackFaceScanFromProfile,
  filterFaceScans,
  filterIngredientScans,
  getFaceHistoryCounts,
  getIngredientHistoryCounts,
  type FaceHistoryFilter,
  type IngredientHistoryFilter,
  type ScanHistoryTab,
} from '@/utils/scanHistoryHelpers'

const FACE_SCAN_COLS =
  'id, user_id, overall_score, skin_status_title, skin_type, skin_concerns, analysis_notes, area_evaluations, product_recommendations, raw_ai_response, image_content_hash, analysis_version, is_repeat, created_at'
const INGREDIENT_SCAN_COLS =
  'id, user_id, product_name, brand, safety_score, is_safe, matched_concerns, key_ingredients, ingredients_breakdown, raw_ai_response, created_at'

export function useScanHistory() {
  const { session, user, profile } = useAuthStore()
  const [activeTab, setActiveTab] = useState<ScanHistoryTab>('face')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [scans, setScans] = useState<FaceScan[]>([])
  const [selectedScan, setSelectedScan] = useState<FaceScan | null>(null)
  const [ingredientScans, setIngredientScans] = useState<IngredientScan[]>([])
  const [selectedIngredientScan, setSelectedIngredientScan] = useState<IngredientScan | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [faceFilter, setFaceFilter] = useState<FaceHistoryFilter>('all')
  const [ingFilter, setIngFilter] = useState<IngredientHistoryFilter>('all')

  const isMountedRef = useRef(true)
  const fetchSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const fetchAllHistory = useCallback(async () => {
    const seq = ++fetchSeqRef.current
    const targetUid = await resolveEffectiveUserId(session?.user?.id || user?.id || profile?.id)
    if (!isMountedRef.current || seq !== fetchSeqRef.current) return

    if (!targetUid) {
      setScans([])
      setIngredientScans([])
      setSelectedScan(null)
      setSelectedIngredientScan(null)
      setErrorMsg(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMsg(null)

    try {
      const [faceRes, ingRes] = await Promise.all([
        supabase
          .from('face_scans')
          .select(FACE_SCAN_COLS)
          .eq('user_id', targetUid)
          .eq('is_repeat', false)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('ingredient_scans')
          .select(INGREDIENT_SCAN_COLS)
          .eq('user_id', targetUid)
          .order('created_at', { ascending: false })
          .limit(100),
      ])

      if (!isMountedRef.current || seq !== fetchSeqRef.current) return

      if (faceRes.error || ingRes.error) {
        console.error('[useScanHistory] Fetch error:', faceRes.error || ingRes.error)
        setErrorMsg('Gagal memuat sebagian data riwayat dari server. Silakan coba lagi.')
      }

      if (!faceRes.error && faceRes.data && faceRes.data.length > 0) {
        setScans(faceRes.data as FaceScan[])
      } else if (!faceRes.error) {
        const { data: profileScan } = await supabase
          .from('skin_profiles')
          .select('id, user_id, scan_image_url, skin_type, skin_concerns, analysis_notes, raw_ai_response, is_active, created_at')
          .eq('user_id', targetUid)
          .eq('is_active', true)
          .maybeSingle()

        if (!isMountedRef.current || seq !== fetchSeqRef.current) return
        const fallback = profileScan
          ? buildFallbackFaceScanFromProfile(profileScan as SkinProfile)
          : null
        setScans(fallback ? [fallback] : [])
      }

      if (!ingRes.error) {
        setIngredientScans((ingRes.data || []) as IngredientScan[])
      }
    } catch (err) {
      console.error('[useScanHistory] Unexpected error:', err)
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setErrorMsg('Koneksi ke server terganggu saat memuat riwayat analisis.')
      }
    } finally {
      if (isMountedRef.current && seq === fetchSeqRef.current) setLoading(false)
    }
  }, [profile?.id, session?.user?.id, user?.id])

  useEffect(() => {
    void fetchAllHistory()
  }, [fetchAllHistory])

  const faceCounts = useMemo(() => getFaceHistoryCounts(scans), [scans])
  const ingCounts = useMemo(() => getIngredientHistoryCounts(ingredientScans), [ingredientScans])

  const filteredFaceScans = useMemo(
    () => filterFaceScans(scans, faceFilter, searchQuery),
    [scans, faceFilter, searchQuery]
  )
  const filteredIngScans = useMemo(
    () => filterIngredientScans(ingredientScans, ingFilter, searchQuery),
    [ingredientScans, ingFilter, searchQuery]
  )

  const isFilterActive = activeTab === 'face' ? faceFilter !== 'all' : ingFilter !== 'all'
  const activeFilterLabel =
    activeTab === 'face'
      ? faceFilter === 'optimal'
        ? 'Kondisi Optimal 80+'
        : faceFilter === 'attention'
        ? 'Perlu Perhatian'
        : null
      : ingFilter === 'safe'
      ? 'Formula Sesuai'
      : ingFilter === 'attention'
      ? 'Perlu Perhatian'
      : null

  const switchTab = useCallback((tab: ScanHistoryTab) => {
    setActiveTab(tab)
    setSearchQuery('')
  }, [])

  const resetActiveFilter = useCallback(() => {
    if (activeTab === 'face') setFaceFilter('all')
    else setIngFilter('all')
  }, [activeTab])

  const resetSearchAndFilter = useCallback(() => {
    setSearchQuery('')
    if (activeTab === 'face') setFaceFilter('all')
    else setIngFilter('all')
  }, [activeTab])

  return {
    activeTab, switchTab, loading, errorMsg, refetch: fetchAllHistory,
    scans, selectedScan, setSelectedScan,
    ingredientScans, selectedIngredientScan, setSelectedIngredientScan,
    searchQuery, setSearchQuery,
    faceFilter, setFaceFilter, ingFilter, setIngFilter,
    faceCounts, ingCounts, filteredFaceScans, filteredIngScans,
    isFilterActive, activeFilterLabel, resetActiveFilter, resetSearchAndFilter,
  }
}
