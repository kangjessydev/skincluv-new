// src/components/ingredient-scan/IngredientScanningHud.tsx
// Stage 2 OCR scanning laser HUD & rotating ingredient education tips (pure Tailwind v4).

import { Sparkles } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { INGREDIENT_EDUCATION_TIPS } from '@/utils/ingredientScanHelpers'

export interface IngredientScanningHudProps {
  previewUrl: string | null
  scanStatusText: string
  tipIndex: number
}

export function IngredientScanningHud({
  previewUrl,
  scanStatusText,
  tipIndex,
}: IngredientScanningHudProps) {
  return (
    <Card>
      <div className="flex flex-col items-center gap-4 py-6 sm:py-8">
        <div className="relative flex aspect-[3/4] w-full max-w-[260px] items-center justify-center overflow-hidden rounded-2xl border-2 border-brand-line bg-foreground/95 shadow-lg">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Label Komposisi"
              className="h-full w-full object-cover opacity-85"
            />
          ) : (
            <div className="text-xs text-primary-foreground/75">Foto Label Komposisi Produk</div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:32px_32px] text-primary/20"
          />
          <div aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-6 w-6 rounded-tl-lg border-t-2 border-l-2 border-primary" />
          <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-6 w-6 rounded-tr-lg border-t-2 border-r-2 border-primary" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-primary" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-primary" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-primary shadow-[0_0_16px_2px_var(--primary)] animate-pulse"
          />

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
            <Badge variant="default" size="sm" dot pulse className="shadow-md">
              AI OCR VISION ACTIVE
            </Badge>
          </div>
        </div>

        <p className="mt-1 text-center text-sm font-bold text-primary">{scanStatusText}</p>

        <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-brand-soft">
          <div className="h-full w-2/3 rounded-full bg-primary animate-pulse" />
        </div>

        <div className="flex w-full max-w-md items-start gap-2.5 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <strong className="block text-xs font-bold text-brand-foreground">
              Catatan Edukasi Komposisi
            </strong>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {INGREDIENT_EDUCATION_TIPS[tipIndex] ?? INGREDIENT_EDUCATION_TIPS[0]}
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}
