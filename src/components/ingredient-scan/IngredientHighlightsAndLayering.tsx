// src/components/ingredient-scan/IngredientHighlightsAndLayering.tsx
// Stage 3 Hero Actives, personal contraindications, Quick-Correction OCR editor & Layering Matrix.

import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'
import {
  formatLayeringPair,
  type IngredientAnalysisResult,
  type IngredientItem,
} from '@/utils/ingredientScanHelpers'

export interface IngredientHighlightsAndLayeringProps {
  scanResult: IngredientAnalysisResult
  heroActives: IngredientItem[]
  rawIngredientsList: IngredientItem[]
  passport: SkinPassportInfo
  isEditingText: boolean
  editableText: string
  isAnalyzing: boolean
  ingredientCost: number
  onToggleEditText: () => void
  onChangeEditableText: (val: string) => void
  onReanalyzeWithText: () => void
}

export function IngredientHighlightsAndLayering({
  scanResult,
  heroActives,
  rawIngredientsList,
  passport,
  isEditingText,
  editableText,
  isAnalyzing,
  ingredientCost,
  onToggleEditText,
  onChangeEditableText,
  onReanalyzeWithText,
}: IngredientHighlightsAndLayeringProps) {
  const personalContras = scanResult.personal_contraindications || []
  const bestCombos = scanResult.layering_guide?.best_combos || []
  const dangerCombos = scanResult.layering_guide?.danger_combos || []

  return (
    <div className="cluv-flex-col cluv-gap-4">
      {heroActives.length > 0 && (
        <div className="cluv-hero-actives">
          <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-2">
            <div className="cluv-flex-row cluv-items-center cluv-gap-1.5">
              <Sparkles size={16} className="cluv-text-gold cluv-flex-shrink-0" />
              <h3 className="cluv-title-card cluv-m-0">Bahan Kunci &amp; Utama (Hero Actives)</h3>
            </div>
            <span className="cluv-badge is-gold is-sm cluv-tabular-nums">
              {heroActives.length} Bahan Unggulan
            </span>
          </div>
          <div className="cluv-hero-actives-grid">
            {heroActives.map((hero, hIdx) => (
              <div key={`${hero.name}-${hIdx}`} className="cluv-hero-pill-item">
                <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-gap-1">
                  <span className="cluv-font-bold cluv-text-dark cluv-caption">{hero.name}</span>
                  {typeof hero.comedogenic_score === 'number' && (
                    <span
                      className={`cluv-comedo-badge cluv-tabular-nums ${
                        hero.comedogenic_score <= 1
                          ? 'is-low'
                          : hero.comedogenic_score <= 3
                          ? 'is-med'
                          : 'is-high'
                      }`}
                    >
                      Pori: {hero.comedogenic_score}
                    </span>
                  )}
                </div>
                <p className="cluv-micro cluv-text-muted cluv-m-0">
                  {hero.function || 'Bahan aktif utama dalam formula.'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {personalContras.length > 0 && (
        <div className="cluv-contraindications-card">
          <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-dark cluv-caption">
            <AlertTriangle size={16} className="cluv-text-amber cluv-flex-shrink-0" />
            <span>Catatan Khusus untuk Profil Kulitmu ({passport.userSkinTypeLabel}):</span>
          </div>
          <div className="cluv-flex-col cluv-gap-2">
            {personalContras.map((pc, pcIdx) => (
              <div key={`${pc.ingredient}-${pcIdx}`} className="cluv-contraindication-item">
                <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-gap-2 cluv-flex-wrap">
                  <b className="cluv-text-dark cluv-caption cluv-font-bold">{pc.ingredient}</b>
                  <span className="cluv-badge is-gold is-sm">{pc.user_condition}</span>
                </div>
                <p className="cluv-micro cluv-text-muted cluv-m-0">{pc.warning}</p>
                {pc.clinical_advice && (
                  <div className="cluv-badge is-teal is-sm cluv-mt-1">
                    <em>Saran: {pc.clinical_advice}</em>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="cluv-ocr-box">
        <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-2">
          <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-caption cluv-text-dark">
            <FileText size={15} className="cluv-text-teal cluv-flex-shrink-0" />
            <span>Teks Komposisi Terbaca dari Kemasan:</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            iconLeft={<Edit3 size={13} />}
            onClick={onToggleEditText}
          >
            {isEditingText ? 'Tutup Edit' : 'Koreksi / Tambah Kata'}
          </Button>
        </div>

        {!isEditingText ? (
          <p className="cluv-ocr-content">
            {editableText ||
              scanResult.extracted_raw_text ||
              rawIngredientsList.map((i) => i.name).join(', ')}
          </p>
        ) : (
          <div className="cluv-flex-col cluv-gap-2">
            <p className="cluv-micro cluv-text-muted cluv-m-0">
              Perbaiki jika ada huruf yang kurang tepat atau tambahkan bahan yang terpotong pada
              kemasan melengkung:
            </p>
            <textarea
              value={editableText}
              onChange={(e) => onChangeEditableText(e.target.value)}
              className="cluv-textarea"
              rows={3}
              aria-label="Koreksi teks komposisi produk"
            />
            <Button
              variant="primary"
              size="sm"
              loading={isAnalyzing}
              disabled={isAnalyzing || !editableText.trim()}
              iconLeft={<RefreshCw size={14} />}
              onClick={onReanalyzeWithText}
              className="cluv-self-start cluv-tabular-nums"
            >
              Hitung Ulang Analisis ({ingredientCost} Credits)
            </Button>
          </div>
        )}
      </div>

      {(bestCombos.length > 0 || dangerCombos.length > 0) && (
        <div className="cluv-card">
          <h3 className="cluv-title-card cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-m-0 cluv-mb-3">
            <Zap size={16} className="cluv-text-gold cluv-flex-shrink-0" />
            <span>Panduan Layering &amp; Kombinasi Produk Lain</span>
          </h3>
          <div className="cluv-layering-grid">
            {bestCombos.length > 0 && (
              <div className="cluv-layering-box is-best">
                <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-teal cluv-caption">
                  <ShieldCheck size={16} />
                  <span>Kombinasi Saling Mendukung:</span>
                </div>
                <div className="cluv-flex-col cluv-gap-2">
                  {bestCombos.map((item, bIdx) => (
                    <div key={bIdx} className="cluv-combo-item">
                      <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-teal cluv-caption">
                        <CheckCircle2 size={14} className="cluv-flex-shrink-0" />
                        <span>{formatLayeringPair(item.pair)}</span>
                      </div>
                      {item.benefit && (
                        <p className="cluv-micro cluv-text-muted cluv-m-0">{item.benefit}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dangerCombos.length > 0 && (
              <div className="cluv-layering-box is-danger">
                <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-danger cluv-caption">
                  <AlertTriangle size={16} />
                  <span>Hindari Bersamaan:</span>
                </div>
                <div className="cluv-flex-col cluv-gap-2">
                  {dangerCombos.map((item, dIdx) => (
                    <div key={dIdx} className="cluv-combo-item">
                      <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-gap-2 cluv-flex-wrap">
                        <b className="cluv-text-dark cluv-caption cluv-font-bold">
                          {formatLayeringPair(item.pair)}
                        </b>
                        {item.severity === 'fatal' && (
                          <span className="cluv-badge is-rose is-sm">FATAL</span>
                        )}
                        {item.severity === 'caution' && (
                          <span className="cluv-badge is-gold is-sm">PERHATIAN</span>
                        )}
                      </div>
                      {(item.warning || item.reason) && (
                        <p className="cluv-micro cluv-text-muted cluv-m-0">
                          {item.warning || item.reason}
                        </p>
                      )}
                      {item.clinical_action && (
                        <div className="cluv-badge is-teal is-sm cluv-mt-1">
                          <em>Saran Pemakaian: {item.clinical_action}</em>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
