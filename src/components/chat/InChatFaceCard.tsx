// src/components/chat/InChatFaceCard.tsx
// Compact visual card for verified face scan attachments inside chat (Invariant 12 & 13).

import { useState, useEffect } from 'react'
import { ScanFace, ShieldAlert, ArrowRight, Sparkles, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  getCachedFaceScan,
  setCachedFaceScan,
  subscribeAttachmentCacheInvalidation,
} from '@/lib/chatAttachmentCache'
import type { FaceScan } from '@/types/database'

interface InChatFaceCardProps {
  scanId: string
  onOpenDetail?: (scan: FaceScan) => void
}

export default function InChatFaceCard({ scanId, onOpenDetail }: InChatFaceCardProps) {
  const initialCache = getCachedFaceScan(scanId)
  const [scan, setScan] = useState<FaceScan | null | undefined>(initialCache.value)
  const [loading, setLoading] = useState<boolean>(!initialCache.hit)
  const [cacheTick, setCacheTick] = useState(0)

  useEffect(() => {
    return subscribeAttachmentCacheInvalidation(() => {
      setCacheTick((t) => t + 1)
    })
  }, [])

  useEffect(() => {
    const cached = getCachedFaceScan(scanId)
    if (cached.hit) {
      setScan(cached.value)
      setLoading(false)
      return
    }

    let isMounted = true
    const fetchFaceScan = async () => {
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('face_scans')
          .select(
            'id, user_id, overall_score, skin_status_title, skin_type, skin_concerns, analysis_notes, area_evaluations, product_recommendations, raw_ai_response, created_at'
          )
          .eq('id', scanId)
          .maybeSingle()

        if (!isMounted) return

        if (error || !data) {
          setCachedFaceScan(scanId, null)
          setScan(null)
        } else {
          setCachedFaceScan(scanId, data as FaceScan)
          setScan(data as FaceScan)
        }
      } catch {
        if (isMounted) {
          setCachedFaceScan(scanId, null)
          setScan(null)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void fetchFaceScan()

    return () => {
      isMounted = false
    }
  }, [scanId, cacheTick])

  if (loading) {
    return (
      <div className="in-chat-card loading">
        <Loader2 size={16} className="cluv-animate-spin cluv-text-teal" />
        <span>Memverifikasi data analisis wajah...</span>
      </div>
    )
  }

  // Right to be Forgotten fallback (Invariant 12)
  if (!scan) {
    return (
      <div className="in-chat-card unavailable">
        <div className="in-chat-card-header">
          <div className="card-title-group">
            <ScanFace size={14} className="card-title-icon-face" />
            <span>Analisis Wajah</span>
          </div>
        </div>
        <div className="unavailable-body">
          <ShieldAlert size={16} className="unavailable-icon" />
          <div className="unavailable-text-group">
            <span className="unavailable-title">Data Tidak Tersedia</span>
            <p className="unavailable-desc">
              Hasil analisis wajah ini sudah tidak tersedia atau telah dihapus dari akun kamu.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const score = scan.overall_score || 80
  const scoreClass = score >= 80 ? 'score-optimal' : score >= 65 ? 'score-caution' : 'score-warning'
  const assessmentLabel =
    score >= 80
      ? 'Skin Assessment: Optimal'
      : score >= 65
      ? 'Skin Assessment: Baik'
      : 'Skin Assessment: Perlu Perhatian'
  const formattedDate = new Date(scan.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const isRecent = Math.abs(Date.now() - new Date(scan.created_at).getTime()) < 24 * 3600 * 1000
  const cardTitle = isRecent ? 'Analisis Wajah Terkini' : 'Hasil Rekam Wajah'

  return (
    <div className="in-chat-card">
      <div className="in-chat-card-header">
        <div className="card-title-group">
          <ScanFace size={14} className="card-title-icon-face" />
          <span>{cardTitle}</span>
        </div>
        <span className="card-date-badge">{formattedDate}</span>
      </div>

      <div className="face-mini-body">
        {/* Biometric Minimization: SVG score ring instead of raw face photo */}
        <div className={`face-score-ring ${scoreClass}`}>
          <span className="fs-num">{score}</span>
          <span className="fs-max">/100</span>
        </div>

        <div className="face-meta-col">
          <span className="skin-type-tag">
            <Sparkles size={11} />
            TIPE KULIT: {String(scan.skin_type || 'NORMAL').toUpperCase()}
          </span>
          <span className="skin-assessment-label">{assessmentLabel}</span>
          <p className="skin-assessment-desc">
            {scan.analysis_notes || 'Observasi kondisi kulit dan persebaran hidrasi terkini.'}
          </p>
        </div>
      </div>

      {onOpenDetail && (
        <div className="in-chat-card-footer">
          <button
            type="button"
            className="in-chat-card-btn"
            onClick={() => onOpenDetail(scan)}
          >
            <span>Lihat Evaluasi Lengkap</span>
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
