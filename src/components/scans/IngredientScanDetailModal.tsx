// src/components/scans/IngredientScanDetailModal.tsx
// Defensible, Tailwind v4 + unified <Modal> for Ingredient Scan History
// Compliance: Invariant 13 (Defensible claims), Invariant 19 (Non-therapeutic claims)

import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FlaskConical,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import type { IngredientScan } from '@/types/database'
import { Alert, Badge, Card, Modal, ScoreRing } from '@/components/ui'
import {
  deriveIngredientCounts,
  formatLayeringPair,
  getFormulaSafetyAssessment,
  normalizeIngredientBreakdown,
  type IngredientAnalysisResult,
  type IngredientItem,
  type LayeringCombo,
  type PersonalContraindication,
} from '@/utils/ingredientScanHelpers'
import IngredientBreakdownPanel from './IngredientBreakdownPanel'

interface IngredientScanDetailModalProps {
  scan: IngredientScan | null
  onClose: () => void
}

function parseRawAiResponse(raw: IngredientScan['raw_ai_response']): IngredientAnalysisResult & {
  summary?: string
} {
  if (!raw) return {}
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? (parsed as IngredientAnalysisResult & { summary?: string }) : {}
    } catch {
      return {}
    }
  }
  return typeof raw === 'object' ? (raw as IngredientAnalysisResult & { summary?: string }) : {}
}

export default function IngredientScanDetailModal({
  scan,
  onClose,
}: IngredientScanDetailModalProps) {
  if (!scan) return null

  const ingRawResponse = parseRawAiResponse(scan.raw_ai_response)

  const rawBreakdown = Array.isArray(scan.ingredients_breakdown)
    ? (scan.ingredients_breakdown as unknown as IngredientItem[])
    : Array.isArray(ingRawResponse.ingredients_breakdown)
      ? ingRawResponse.ingredients_breakdown
      : []
  const ingBreakdown = normalizeIngredientBreakdown(rawBreakdown)
  const counts = deriveIngredientCounts(ingBreakdown)

  const heroIngredients = Array.isArray(ingRawResponse.hero_actives)
    ? ingRawResponse.hero_actives
    : Array.isArray(scan.key_ingredients)
      ? scan.key_ingredients
      : []

  const bestCombos: LayeringCombo[] = Array.isArray(ingRawResponse.layering_guide?.best_combos)
    ? ingRawResponse.layering_guide.best_combos
    : []
  const dangerCombos: LayeringCombo[] = Array.isArray(ingRawResponse.layering_guide?.danger_combos)
    ? ingRawResponse.layering_guide.danger_combos
    : []
  const personalContraindications: PersonalContraindication[] = Array.isArray(
    ingRawResponse.personal_contraindications
  )
    ? ingRawResponse.personal_contraindications
    : []

  const assessment = getFormulaSafetyAssessment(
    scan.safety_score,
    counts.avoid,
    counts.hasBannedOrFatal,
    scan.is_safe
  )

  const summaryText =
    ingRawResponse.clinical_summary ||
    ingRawResponse.overall_recommendation ||
    ingRawResponse.summary ||
    'Analisis komposisi bahan aktif, kestabilan formula, dan kesesuaian profil kulit.'

  const bpomAlert =
    typeof ingRawResponse.bpom_alert === 'string' && ingRawResponse.bpom_alert.trim()
      ? ingRawResponse.bpom_alert.trim()
      : null

  const dateObj = new Date(scan.created_at)
  const formattedDateTime = Number.isNaN(dateObj.getTime())
    ? '-'
    : `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()} ${String(dateObj.getHours()).padStart(2, '0')}.${String(dateObj.getMinutes()).padStart(2, '0')}`

  return (
    <Modal
      open={Boolean(scan)}
      onClose={onClose}
      size="lg"
      title={scan.product_name || 'Laporan Evaluasi Formula'}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formattedDateTime}</span>
          </span>
          <Badge variant="brand" size="sm" icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}>
            {assessment.shortLabel}
          </Badge>
          {scan.brand && (
            <Badge variant="secondary" size="sm" icon={<FlaskConical className="h-3 w-3" aria-hidden="true" />}>
              {scan.brand.toUpperCase()}
            </Badge>
          )}
        </div>

        <Card size="sm" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <ScoreRing score={assessment.numericScore} variant={assessment.ringVariant} size="lg" />
          </div>

          <div className="min-w-0 flex-1 space-y-2 rounded-xl border border-border bg-muted/40 p-3.5">
            <div className="flex items-start gap-2">
              {assessment.isSafe ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              )}
              <span className="text-xs font-bold leading-snug text-foreground sm:text-sm">
                {assessment.headline}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{summaryText}</p>
          </div>
        </Card>

        {bpomAlert && (
          <Alert
            variant="danger"
            icon={<ShieldAlert className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
            title="Catatan Pengawasan Bahan Kosmetik (Estimasi AI)"
          >
            {bpomAlert}
          </Alert>
        )}

        {heroIngredients.length > 0 && (
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Hero Actives &amp; Bahan Kunci</span>
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {heroIngredients.map((item, hIdx) => {
                const name = typeof item === 'string' ? item : item?.name || 'Bahan Aktif'
                const func =
                  typeof item === 'object' && item !== null ? item.function : undefined
                return (
                  <Badge key={`${name}-${hIdx}`} variant="brand" size="sm">
                    {name} {func ? `(${func})` : ''}
                  </Badge>
                )
              })}
            </div>
          </div>
        )}

        {personalContraindications.length > 0 && (
          <div className="space-y-2.5 rounded-xl border border-gold-line bg-gold-soft/45 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <AlertTriangle className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>Catatan Khusus Profil Kulit</span>
            </div>
            <div className="flex flex-col gap-2">
              {personalContraindications.map((pc, pcIdx) => (
                <div key={`${pc.ingredient}-${pcIdx}`} className="space-y-1.5 rounded-lg border border-border bg-card p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b className="text-xs font-bold text-foreground">{pc.ingredient}</b>
                    <Badge variant="gold" size="sm">
                      {pc.user_condition}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{pc.warning}</p>
                  {pc.clinical_advice && (
                    <p className="rounded-lg border border-brand-line/70 bg-brand-soft/60 px-2.5 py-1 text-[11px] font-medium text-brand-foreground">
                      Saran: {pc.clinical_advice}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {(bestCombos.length > 0 || dangerCombos.length > 0) && (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Zap className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>Panduan Layering &amp; Kombinasi</span>
            </h4>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {bestCombos.length > 0 && (
                <div className="space-y-2 rounded-xl border border-brand-line/70 bg-brand-soft/40 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Kombinasi Saling Mendukung</span>
                  </div>
                  {bestCombos.map((bc, bIdx) => (
                    <div key={bIdx} className="space-y-1 rounded-lg border border-border/70 bg-card p-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{formatLayeringPair(bc.pair)}</span>
                      </div>
                      {bc.benefit && (
                        <p className="text-xs leading-relaxed text-muted-foreground">{bc.benefit}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {dangerCombos.length > 0 && (
                <div className="space-y-2 rounded-xl border border-destructive/25 bg-danger-soft/55 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-destructive">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>Hindari Bersamaan</span>
                  </div>
                  {dangerCombos.map((dc, dIdx) => (
                    <div key={dIdx} className="space-y-1 rounded-lg border border-border/70 bg-card p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b className="text-xs font-bold text-foreground">
                          {formatLayeringPair(dc.pair)}
                        </b>
                        {dc.severity === 'fatal' && (
                          <Badge variant="destructive" size="sm">
                            FATAL
                          </Badge>
                        )}
                        {dc.severity === 'caution' && (
                          <Badge variant="gold" size="sm">
                            PERHATIAN
                          </Badge>
                        )}
                      </div>
                      {(dc.warning || dc.reason) && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {dc.warning || dc.reason}
                        </p>
                      )}
                      {dc.clinical_action && (
                        <p className="rounded-lg border border-brand-line/70 bg-brand-soft/60 px-2.5 py-1 text-[11px] font-medium text-brand-foreground">
                          Saran Pemakaian: {dc.clinical_action}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <IngredientBreakdownPanel ingredients={ingBreakdown} />

        <Alert variant="info" icon={<ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}>
          Evaluasi ini adalah estimasi profil komposisi kosmetik berbasis referensi ilmiah publik,
          bukan jaminan bebas reaksi sensitivitas individual maupun pengganti konsultasi dokter.
        </Alert>
      </div>
    </Modal>
  )
}
