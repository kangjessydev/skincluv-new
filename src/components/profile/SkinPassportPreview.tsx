// src/components/profile/SkinPassportPreview.tsx
// Kartu pratinjau sticky Paspor Kulit Live (Desktop) tanpa inline styles statis & patuh Invarian 19/23.

import { Check, ShieldCheck, Sparkles, X } from 'lucide-react'
import {
  SKIN_TYPES,
  SKIN_TYPE_DESCRIPTIONS,
  type CanonicalSkinType,
} from '@/utils/skinProfileOptions'
import { Badge, Card, Separator } from '@/components/ui'

interface SkinPassportPreviewProps {
  skinType: CanonicalSkinType
  concerns: string[]
  sensitivities: string[]
}

export function SkinPassportPreview({
  skinType,
  concerns,
  sensitivities,
}: SkinPassportPreviewProps) {
  const activeTypeLabel = SKIN_TYPES.find((t) => t.id === skinType)?.label || skinType

  return (
    <div className="hidden lg:sticky lg:top-6 lg:block">
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Live Paspor Kulit</h3>
              <span className="text-xs text-muted-foreground">Preview Real-time</span>
            </div>
          </div>
          <Badge variant="brand" size="sm">
            Sinkron AI
          </Badge>
        </div>

        <div className="space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Tipe Kulit Utama
          </span>
          <div className="rounded-xl border border-brand-line bg-brand-soft/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-brand-foreground">{activeTypeLabel}</span>
              <span className="text-[11px] font-bold text-primary">Aktif</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {SKIN_TYPE_DESCRIPTIONS[skinType] || 'Kondisi kulit utama.'}
            </p>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Target Perawatan
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {concerns.length} dipilih
            </span>
          </div>
          {concerns.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {concerns.map((c) => (
                <Badge
                  key={c}
                  variant="brand"
                  size="sm"
                  icon={<Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}
                >
                  {c}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs italic text-muted-foreground">
              Pilih target di formulir samping untuk memandu fokus perawatan.
            </p>
          )}
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Bahan Dihindari
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {sensitivities.length} dipilih
            </span>
          </div>
          {sensitivities.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {sensitivities.map((s) => (
                <Badge
                  key={s}
                  variant="destructive"
                  size="sm"
                  icon={<X className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}
                >
                  {s}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs italic text-muted-foreground">
              Tidak ada bahan sensitif yang dihindari.
            </p>
          )}
        </div>

        <Separator />

        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Data preferensi ini digunakan oleh Skinsistant AI dan Analisis Komposisi untuk menandai
            bahan yang kurang sesuai atau berpotensi memicu ketidaknyamanan bagi profil kulit Anda.
          </p>
        </div>
      </Card>
    </div>
  )
}
