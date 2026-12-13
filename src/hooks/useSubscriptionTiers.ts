// src/hooks/useSubscriptionTiers.ts
// Single source of truth for live DB subscription_tiers (Invariants 15 & 18, zero hardcoded prices).

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface PricingTier {
  id?: string
  slug: string
  name: string
  price_idr: number
  original_price_idr?: number | null
  features_list?: string[] | null
  promo_badge?: string | null
  is_popular?: boolean
  is_active?: boolean
}

export function stripLeadingEmoji(text?: string | null): string {
  if (!text) return ''
  return text.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim()
}

export function formatTierDisplayName(slug: string, rawName?: string | null): string {
  const s = slug.toLowerCase().trim()
  const cleaned = rawName?.trim()
  if (s === 'free') return cleaned || 'Mulai Santai (Free)'
  if (s === 'glow') return 'Skincluv GLOW'
  if (s === 'premium' || s === 'pro') return 'Skincluv PRO'
  return cleaned || slug
}

export function getTierDailyPriceText(priceIdr: number): string {
  if (!Number.isFinite(priceIdr) || priceIdr <= 0) return 'Rp 0'
  const daily = Math.round(priceIdr / 30)
  return `~Rp ${daily.toLocaleString('id-ID')}`
}

export function useSubscriptionTiers(options?: { paidOnly?: boolean }) {
  const paidOnly = Boolean(options?.paidOnly)
  const [tiers, setTiers] = useState<PricingTier[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const isMountedRef = useRef(true)
  const reqSeqRef = useRef(0)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const fetchTiers = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)

    try {
      const { data, error: dbErr } = await supabase
        .from('subscription_tiers')
        .select(
          'id, slug, name, price_idr, original_price_idr, features_list, promo_badge, is_popular, is_active'
        )
        .eq('is_active', true)
        .order('price_idr', { ascending: true })

      if (!isMountedRef.current || seq !== reqSeqRef.current) return
      if (dbErr) throw dbErr

      const rows = (data || []) as PricingTier[]
      const filtered = paidOnly ? rows.filter((t) => t.slug !== 'free') : rows
      filtered.sort((a, b) => a.price_idr - b.price_idr)
      setTiers(filtered)
    } catch (err) {
      console.error('[useSubscriptionTiers] Failed to load active tiers:', err)
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setError('Gagal memuat daftar paket dari server. Silakan coba lagi.')
      }
    } finally {
      if (isMountedRef.current && seq === reqSeqRef.current) {
        setLoading(false)
      }
    }
  }, [paidOnly])

  useEffect(() => {
    void fetchTiers()
  }, [fetchTiers])

  return { tiers, loading, error, refetch: fetchTiers }
}
