// src/components/ingredient-scan/IngredientScanningHud.tsx
// Stage 2 OCR scanning laser HUD & rotating ingredient education tips inside canonical Cluv Card.

import { Sparkles } from 'lucide-react'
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
    <div className="cluv-card">
      <div className="cluv-flex-col cluv-items-center cluv-gap-4 cluv-py-4">
        <div className="cluv-scanner-hud">
          {previewUrl ? (
            <img src={previewUrl} alt="Label Komposisi" className="cluv-scanner-preview-img" />
          ) : (
            <div className="cluv-summary-box cluv-text-muted cluv-micro">
              Foto Label Komposisi Produk
            </div>
          )}

          <div className="cluv-scanner-grid-overlay" />
          <div className="cluv-scanner-corner top-left" />
          <div className="cluv-scanner-corner top-right" />
          <div className="cluv-scanner-corner bottom-left" />
          <div className="cluv-scanner-corner bottom-right" />
          <div className="cluv-scanner-laser" />

          <div className="cluv-scanner-status-pill">
            <span className="cluv-scanner-status-dot" />
            <span>AI OCR VISION ACTIVE</span>
          </div>
        </div>

        <div className="cluv-flex-row cluv-items-center cluv-justify-center cluv-gap-2 cluv-mt-2">
          <span className="cluv-caption cluv-font-bold cluv-text-teal">{scanStatusText}</span>
        </div>

        <div className="cluv-scanner-progress-track">
          <div className="cluv-scanner-progress-glow" />
        </div>

        <div className="cluv-card-note cluv-max-w-md cluv-w-full">
          <Sparkles size={14} className="cluv-text-teal" />
          <div>
            <strong className="cluv-caption cluv-font-bold cluv-text-teal cluv-block">
              Catatan Edukasi Komposisi
            </strong>
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-mt-1">
              {INGREDIENT_EDUCATION_TIPS[tipIndex] ?? INGREDIENT_EDUCATION_TIPS[0]}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
