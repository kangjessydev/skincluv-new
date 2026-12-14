// src/components/chat/InChatIngredientCard.tsx
// Compact visual card for verified ingredient scan attachments inside chat (Invariant 12 & 13).

import { useState, useEffect } from 'react'
import { FileText, ShieldAlert, ShieldCheck, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  getCachedIngredientScan,
  setCachedIngredientScan,
  subscribeAttachmentCacheInvalidation,
} from '@/lib/chatAttachmentCache'
import type { IngredientScan } from '@/types/database'

interface InChatIngredientCardProps {
  scanId: string
  onOpenDetail?: (scan: IngredientScan) => void
}

export default function InChatIngredientCard({
  scanId,
  onOpenDetail,
}: InChatIngredientCardProps) {
  const initialCache = getCachedIngredientScan(scanId)
  const [scan, setScan] = useState<IngredientScan | null | undefined>(initialCache.value)
  const [loading, setLoading] = useState<boolean>(!initialCache.hit)
  const [cacheTick, setCacheTick] = useState(0)

  useEffect(() => {
    return subscribeAttachmentCacheInvalidation(() => {
      setCacheTick((t) => t + 1)
    })
  }, [])

  useEffect(() => {
    const cached = getCachedIngredientScan(scanId)
    if (cached.hit) {
      setScan(cached.value)
      setLoading(false)
      return
    }

    let isMounted = true
    const fetchIngredientScan = async () => {
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('ingredient_scans')
          .select(
            'id, user_id, product_name, brand, safety_score, is_safe, matched_concerns, key_ingredients, ingredients_breakdown, raw_ai_response, created_at'
          )
          .eq('id', scanId)
          .maybeSingle()

        if (!isMounted) return

        if (error || !data) {
          setCachedIngredientScan(scanId, null)
          setScan(null)
        } else {
          setCachedIngredientScan(scanId, data as IngredientScan)
          setScan(data as IngredientScan)
        }
      } catch {
        if (isMounted) {
          setCachedIngredientScan(scanId, null)
          setScan(null)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void fetchIngredientScan()

    return () => {
      isMounted = false
    }
  }, [scanId, cacheTick])

  if (loading) {
    return (
      <div className="in-chat-card loading">
        <Loader2 size={16} className="cluv-animate-spin cluv-text-teal" />
        <span>Memverifikasi formula produk...</span>
      </div>
    )
  }

  // Right to be Forgotten fallback (Invariant 12)
  if (!scan) {
    return (
      <div className="in-chat-card unavailable">
        <div className="in-chat-card-header">
          <div className="card-title-group">
            <FileText size={14} className="card-title-icon-ingredient" />
            <span>Analisis Komposisi</span>
          </div>
        </div>
        <div className="unavailable-body">
          <ShieldAlert size={16} className="unavailable-icon" />
          <div className="unavailable-text-group">
            <span className="unavailable-title">Data Tidak Tersedia</span>
            <p className="unavailable-desc">
              Hasil analisis komposisi produk ini sudah tidak tersedia atau telah dihapus dari akun kamu.
            </p>
          </div>
        </div>
      </div>
    )
  }

  interface RawLayeringWrapper {
    layering_guide?: { danger_combos?: unknown[] }
  }
  let rawAi: RawLayeringWrapper = {}
  try {
    if (typeof scan.raw_ai_response === 'string') {
      const parsed: unknown = JSON.parse(scan.raw_ai_response)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        rawAi = parsed as RawLayeringWrapper
      }
    } else if (
      scan.raw_ai_response &&
      typeof scan.raw_ai_response === 'object' &&
      !Array.isArray(scan.raw_ai_response)
    ) {
      rawAi = scan.raw_ai_response as RawLayeringWrapper
    }
  } catch {
    rawAi = {}
  }
  const dangerCombos = Array.isArray(rawAi.layering_guide?.danger_combos)
    ? rawAi.layering_guide.danger_combos
    : []

  // PerBPOM 3/2022: use qualitative bands, avoid absolute words
  const score = scan.safety_score ?? (scan.is_safe ? 85 : 45)
  const isVeryGood = score >= 85 && scan.is_safe
  const isGood = score >= 70 && scan.is_safe
  const badgeClass = isVeryGood ? 'safe' : isGood ? 'good' : 'caution'
  const assessmentBandLabel = isVeryGood ? 'Sangat Baik' : isGood ? 'Baik' : 'Perlu Perhatian'

  const formattedDate = new Date(scan.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const previewIngredients =
    Array.isArray(scan.key_ingredients) && scan.key_ingredients.length > 0
      ? scan.key_ingredients.slice(0, 3)
      : []

  const totalIngredientsCount = Array.isArray(scan.ingredients_breakdown)
    ? scan.ingredients_breakdown.length
    : previewIngredients.length

  return (
    <div className="in-chat-card">
      <div className="in-chat-card-header">
        <div className="card-title-group">
          <FileText size={14} className="card-title-icon-ingredient" />
          <span>Evaluasi Komposisi Produk</span>
        </div>
        <span className="card-date-badge">{formattedDate}</span>
      </div>

      <div className="ingredient-mini-body">
        <span className="ing-product-brand">
          {scan.brand ? scan.brand.toUpperCase() : 'PRODUK SKINCARE'}
        </span>
        <h4 className="ing-product-name">{scan.product_name}</h4>

        <div className="ing-assessment-row">
          <span className={`ing-score-badge ${badgeClass}`}>
            {isVeryGood || isGood ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
            Skor Keamanan Formula: {assessmentBandLabel} ({score}/100)
          </span>
        </div>

        <p className="ing-provenance-caption">
          Berdasarkan profil {totalIngredientsCount > 0 ? `${totalIngredientsCount} bahan` : 'bahan'} terverifikasi
        </p>

        {dangerCombos.length > 0 && (
          <div className="ing-danger-alert-pill">
            <AlertTriangle size={12} className="alert-pill-icon" />
            <span>Terdapat kombinasi pemakaian yang perlu diperhatikan</span>
          </div>
        )}

        {previewIngredients.length > 0 && (
          <div className="ing-chips-preview">
            {previewIngredients.map((ing, idx) => (
              <span key={idx} className="ing-chip">
                {ing}
              </span>
            ))}
          </div>
        )}
      </div>

      {onOpenDetail && (
        <div className="in-chat-card-footer">
          <button
            type="button"
            className="in-chat-card-btn"
            onClick={() => onOpenDetail(scan)}
          >
            <span>Lihat Rincian Formula</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* PerBPOM 3/2022: Mandatory 1-line micro-disclaimer */}
      <div className="in-chat-card-disclaimer">
        <span>Analisis AI — bukan pengganti konsultasi dokter</span>
      </div>
    </div>
  )
}
