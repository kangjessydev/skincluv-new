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
import { Badge, Button, Card, Textarea } from '@/components/ui'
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

function getComedoVariant(score: number) {
  if (score <= 1) return 'success' as const
  if (score <= 3) return 'gold' as const
  return 'destructive' as const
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
    <div className="flex flex-col gap-4">
      {heroActives.length > 0 && (
        <Card className="space-y-3 border-gold-line/80 bg-gold-soft/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <h3 className="text-base font-bold text-foreground">
                Bahan Kunci &amp; Utama (Hero Actives)
              </h3>
            </div>
            <Badge variant="gold" size="sm" className="tabular-nums">
              {heroActives.length} Bahan Unggulan
            </Badge>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {heroActives.map((hero, hIdx) => (
              <div
                key={`${hero.name}-${hIdx}`}
                className="space-y-1.5 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">{hero.name}</span>
                  {typeof hero.comedogenic_score === 'number' && (
                    <Badge
                      variant={getComedoVariant(hero.comedogenic_score)}
                      size="sm"
                      className="tabular-nums"
                    >
                      Pori: {hero.comedogenic_score}
                    </Badge>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {hero.function || 'Bahan aktif utama dalam formula.'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {personalContras.length > 0 && (
        <Card className="space-y-3 border-gold-line bg-gold-soft/45">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <AlertTriangle className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <span>Catatan Khusus untuk Profil Kulitmu ({passport.userSkinTypeLabel}):</span>
          </div>
          <div className="flex flex-col gap-2">
            {personalContras.map((pc, pcIdx) => (
              <div
                key={`${pc.ingredient}-${pcIdx}`}
                className="space-y-1.5 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-xs font-bold text-foreground">{pc.ingredient}</b>
                  <Badge variant="gold" size="sm">
                    {pc.user_condition}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{pc.warning}</p>
                {pc.clinical_advice && (
                  <p className="rounded-lg border border-brand-line/70 bg-brand-soft/60 px-2.5 py-1.5 text-[11px] font-medium text-brand-foreground">
                    Saran: {pc.clinical_advice}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Teks Komposisi Terbaca dari Kemasan:</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            iconLeft={<Edit3 className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={onToggleEditText}
          >
            {isEditingText ? 'Tutup Edit' : 'Koreksi / Tambah Kata'}
          </Button>
        </div>

        {!isEditingText ? (
          <p className="rounded-xl border border-border bg-muted/40 p-3.5 font-mono text-xs leading-relaxed text-foreground/85">
            {editableText ||
              scanResult.extracted_raw_text ||
              rawIngredientsList.map((i) => i.name).join(', ')}
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p className="text-xs text-muted-foreground">
              Perbaiki jika ada huruf yang kurang tepat atau tambahkan bahan yang terpotong pada
              kemasan melengkung:
            </p>
            <Textarea
              value={editableText}
              onChange={(e) => onChangeEditableText(e.target.value)}
              rows={3}
              aria-label="Koreksi teks komposisi produk"
            />
            <Button
              variant="primary"
              size="sm"
              loading={isAnalyzing}
              disabled={isAnalyzing || !editableText.trim()}
              iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onReanalyzeWithText}
              className="self-start tabular-nums"
            >
              Hitung Ulang Analisis ({ingredientCost} Credits)
            </Button>
          </div>
        )}
      </Card>

      {(bestCombos.length > 0 || dangerCombos.length > 0) && (
        <Card className="space-y-3.5">
          <h3 className="flex items-center gap-1.5 text-base font-bold text-foreground">
            <Zap className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <span>Panduan Layering &amp; Kombinasi Produk Lain</span>
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {bestCombos.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-brand-line/70 bg-brand-soft/40 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Kombinasi Saling Mendukung:</span>
                </div>
                {bestCombos.map((item, bIdx) => (
                  <div key={bIdx} className="space-y-1 rounded-lg border border-border/70 bg-card p-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{formatLayeringPair(item.pair)}</span>
                    </div>
                    {item.benefit && (
                      <p className="text-xs leading-relaxed text-muted-foreground">{item.benefit}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {dangerCombos.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-destructive/25 bg-danger-soft/55 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-destructive">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Hindari Bersamaan:</span>
                </div>
                {dangerCombos.map((item, dIdx) => (
                  <div key={dIdx} className="space-y-1.5 rounded-lg border border-border/70 bg-card p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-xs font-bold text-foreground">
                        {formatLayeringPair(item.pair)}
                      </b>
                      {item.severity === 'fatal' && (
                        <Badge variant="destructive" size="sm">
                          FATAL
                        </Badge>
                      )}
                      {item.severity === 'caution' && (
                        <Badge variant="gold" size="sm">
                          PERHATIAN
                        </Badge>
                      )}
                    </div>
                    {(item.warning || item.reason) && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.warning || item.reason}
                      </p>
                    )}
                    {item.clinical_action && (
                      <p className="rounded-lg border border-brand-line/70 bg-brand-soft/60 px-2.5 py-1 text-[11px] font-medium text-brand-foreground">
                        Saran Pemakaian: {item.clinical_action}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
