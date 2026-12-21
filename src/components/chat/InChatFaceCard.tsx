// src/components/chat/InChatFaceCard.tsx
// Compact visual card for verified face scan attachments inside chat (Invariant 12 & 13).

import { useEffect, useState } from 'react'
import { ArrowRight, Loader2, ScanFace, ShieldAlert, Sparkles } from 'lucide-react'
import { Badge, Button, Card, ScoreRing } from '@/components/ui'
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
      <Card size="sm" className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
        <span>Memverifikasi data analisis wajah...</span>
      </Card>
    )
  }

  // Right to be Forgotten fallback (Invariant 12)
  if (!scan) {
    return (
      <Card variant="flat" size="sm" className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <ScanFace className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Analisis Wajah</span>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-foreground">Data Tidak Tersedia</span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Hasil analisis wajah ini sudah tidak tersedia atau telah dihapus dari akun kamu.
            </p>
          </div>
        </div>
      </Card>
    )
  }

  const score = scan.overall_score || 80
  const scoreVariant = score >= 80 ? 'optimal' : score >= 65 ? 'attention' : 'alert'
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
    <Card size="sm" className="space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <ScanFace className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{cardTitle}</span>
        </div>
        <Badge variant="secondary" size="sm">
          {formattedDate}
        </Badge>
      </div>

      <div className="flex items-center gap-3.5">
        {/* Biometric Minimization: SVG score ring instead of raw face photo */}
        <div className="shrink-0">
          <ScoreRing score={score} variant={scoreVariant} size="sm" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <Badge variant="brand" size="sm" icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>
            TIPE KULIT: {String(scan.skin_type || 'NORMAL').toUpperCase()}
          </Badge>
          <p className="text-xs font-bold text-foreground">{assessmentLabel}</p>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {scan.analysis_notes || 'Observasi kondisi kulit dan persebaran hidrasi terkini.'}
          </p>
        </div>
      </div>

      {onOpenDetail && (
        <Button
          variant="soft"
          size="sm"
          block
          iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => onOpenDetail(scan)}
        >
          Lihat Evaluasi Lengkap
        </Button>
      )}

      {/* PerBPOM 3/2022: Mandatory 1-line micro-disclaimer */}
      <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
        Analisis AI — bukan pengganti konsultasi dokter
      </p>
    </Card>
  )
}
