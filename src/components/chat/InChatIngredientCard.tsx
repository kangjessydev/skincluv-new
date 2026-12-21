// src/components/chat/InChatIngredientCard.tsx
// Compact visual card for verified ingredient scan attachments inside chat (Invariant 12 & 13).

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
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
      <Card size="sm" className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
        <span>Memverifikasi formula produk...</span>
      </Card>
    )
  }

  // Right to be Forgotten fallback (Invariant 12)
  if (!scan) {
    return (
      <Card variant="flat" size="sm" className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Analisis Komposisi</span>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="space-y-0.5">
            <span className="block text-xs font-bold text-foreground">Data Tidak Tersedia</span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Hasil analisis komposisi produk ini sudah tidak tersedia atau telah dihapus dari akun
              kamu.
            </p>
          </div>
        </div>
      </Card>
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
  const badgeVariant = isVeryGood ? 'success' : isGood ? 'brand' : 'gold'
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
    <Card size="sm" className="space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Evaluasi Komposisi Produk</span>
        </div>
        <Badge variant="secondary" size="sm">
          {formattedDate}
        </Badge>
      </div>

      <div className="space-y-2">
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {scan.brand ? scan.brand.toUpperCase() : 'PRODUK SKINCARE'}
          </span>
          <h4 className="text-sm font-bold leading-snug text-foreground">{scan.product_name}</h4>
        </div>

        <Badge
          variant={badgeVariant}
          size="sm"
          icon={
            isVeryGood || isGood ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        >
          Skor Keamanan Formula: {assessmentBandLabel} ({score}/100)
        </Badge>

        <p className="text-[11px] text-muted-foreground tabular-nums">
          Berdasarkan profil {totalIngredientsCount > 0 ? `${totalIngredientsCount} bahan` : 'bahan'}{' '}
          terverifikasi
        </p>

        {dangerCombos.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-gold-line bg-gold-soft px-3 py-2 text-[11px] font-semibold text-gold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Terdapat kombinasi pemakaian yang perlu diperhatikan</span>
          </div>
        )}

        {previewIngredients.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {previewIngredients.map((ing, idx) => (
              <span
                key={idx}
                className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-foreground/85"
              >
                {ing}
              </span>
            ))}
          </div>
        )}
      </div>

      {onOpenDetail && (
        <Button
          variant="soft"
          size="sm"
          block
          iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => onOpenDetail(scan)}
        >
          Lihat Rincian Formula
        </Button>
      )}

      {/* PerBPOM 3/2022: Mandatory 1-line micro-disclaimer */}
      <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
        Analisis AI — bukan pengganti konsultasi dokter
      </p>
    </Card>
  )
}
