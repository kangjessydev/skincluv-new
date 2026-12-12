// src/components/scans/IngredientScanDetailModal.tsx
// Defensible, 100% Pure Cluv Framework Modal for Ingredient Scan History
// Compliance: Invariant 13 (Defensible claims), Invariant 19 (Non-therapeutic claims)

import {
  Sparkles,
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Zap,
} from 'lucide-react'
import type { IngredientScan } from '@/types/database'
import { BottomSheet, ScoreRing } from '@/components/ui'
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
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : {}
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
    <BottomSheet
      isOpen={Boolean(scan)}
      onClose={onClose}
      title={scan.product_name || 'Laporan Evaluasi Formula'}
      className="is-report-modal"
    >
      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-scan-meta-row">
          <span className="cluv-scan-meta-item">
            <Calendar size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{formattedDateTime}</span>
          </span>
          <span className="cluv-scan-meta-item">
            <ShieldCheck size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{assessment.shortLabel}</span>
          </span>
          {scan.brand && (
            <span className="cluv-scan-meta-item">
              <FlaskConical size={13} className="cluv-text-muted cluv-flex-shrink-0" />
              <span>{scan.brand.toUpperCase()}</span>
            </span>
          )}
        </div>

        <div className="cluv-card is-compact cluv-flex-row cluv-items-center cluv-gap-4 cluv-flex-wrap">
          <ScoreRing score={assessment.numericScore} variant={assessment.ringVariant} size="lg" />

          <div className="cluv-flex-col cluv-gap-2 cluv-flex-1 cluv-report-meta-col">
            <div className="cluv-summary-box cluv-flex-col cluv-gap-2">
              <div className="cluv-flex-row cluv-items-start cluv-gap-2">
                <div className="cluv-mt-0.5 cluv-flex-shrink-0">
                  {assessment.isSafe ? (
                    <ShieldCheck size={16} className="cluv-text-teal" />
                  ) : (
                    <ShieldAlert size={16} className="cluv-text-gold" />
                  )}
                </div>
                <span className="cluv-caption cluv-font-bold cluv-text-dark cluv-report-caption-lead">
                  {assessment.headline}
                </span>
              </div>
              <p className="cluv-text-muted cluv-m-0 cluv-report-body-text">{summaryText}</p>
            </div>
          </div>
        </div>

        {bpomAlert && (
          <div className="cluv-alert is-danger">
            <ShieldAlert size={18} className="cluv-text-danger cluv-flex-shrink-0" />
            <div className="cluv-alert-content">
              <strong>Catatan Pengawasan Bahan Kosmetik (Estimasi AI):</strong>
              <p className="cluv-micro cluv-m-0 cluv-mt-1">{bpomAlert}</p>
            </div>
          </div>
        )}

        {heroIngredients.length > 0 && (
          <div className="cluv-flex-col cluv-gap-2">
            <h4 className="cluv-title-card is-sm cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0">
              <Sparkles size={14} className="cluv-text-teal" />
              <span>Hero Actives &amp; Bahan Kunci</span>
            </h4>
            <div className="cluv-flex-row cluv-flex-wrap cluv-gap-1">
              {heroIngredients.map((item, hIdx) => {
                const name = typeof item === 'string' ? item : item?.name || 'Bahan Aktif'
                const func =
                  typeof item === 'object' && item !== null ? item.function : undefined
                return (
                  <span key={`${name}-${hIdx}`} className="cluv-chip is-active">
                    {name} {func ? `(${func})` : ''}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {personalContraindications.length > 0 && (
          <div className="cluv-contraindications-card">
            <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-dark cluv-caption">
              <AlertTriangle size={16} className="cluv-text-amber cluv-flex-shrink-0" />
              <span>Catatan Khusus Profil Kulit</span>
            </div>
            <div className="cluv-flex-col cluv-gap-2">
              {personalContraindications.map((pc, pcIdx) => (
                <div key={`${pc.ingredient}-${pcIdx}`} className="cluv-contraindication-item">
                  <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-gap-2 cluv-flex-wrap">
                    <b className="cluv-caption cluv-font-bold cluv-text-dark">{pc.ingredient}</b>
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

        {(bestCombos.length > 0 || dangerCombos.length > 0) && (
          <div className="cluv-flex-col cluv-gap-2.5">
            <h4 className="cluv-title-card is-sm cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0">
              <Zap size={15} className="cluv-text-amber cluv-flex-shrink-0" />
              <span>Panduan Layering &amp; Kombinasi</span>
            </h4>
            <div className="cluv-layering-grid">
              {bestCombos.length > 0 && (
                <div className="cluv-layering-box is-best">
                  <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-teal cluv-caption">
                    <ShieldCheck size={15} />
                    <span>Kombinasi Saling Mendukung</span>
                  </div>
                  <div className="cluv-flex-col cluv-gap-2">
                    {bestCombos.map((bc, bIdx) => (
                      <div key={bIdx} className="cluv-combo-item">
                        <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-teal cluv-caption">
                          <CheckCircle2 size={14} className="cluv-flex-shrink-0" />
                          <span>{formatLayeringPair(bc.pair)}</span>
                        </div>
                        {bc.benefit && (
                          <p className="cluv-micro cluv-text-muted cluv-m-0">{bc.benefit}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dangerCombos.length > 0 && (
                <div className="cluv-layering-box is-danger">
                  <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-font-bold cluv-text-danger cluv-caption">
                    <AlertTriangle size={15} />
                    <span>Hindari Bersamaan</span>
                  </div>
                  <div className="cluv-flex-col cluv-gap-2">
                    {dangerCombos.map((dc, dIdx) => (
                      <div key={dIdx} className="cluv-combo-item">
                        <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-gap-2 cluv-flex-wrap">
                          <b className="cluv-caption cluv-font-bold cluv-text-dark">
                            {formatLayeringPair(dc.pair)}
                          </b>
                          {dc.severity === 'fatal' && (
                            <span className="cluv-badge is-rose is-sm">FATAL</span>
                          )}
                          {dc.severity === 'caution' && (
                            <span className="cluv-badge is-gold is-sm">PERHATIAN</span>
                          )}
                        </div>
                        {(dc.warning || dc.reason) && (
                          <p className="cluv-micro cluv-text-muted cluv-m-0">
                            {dc.warning || dc.reason}
                          </p>
                        )}
                        {dc.clinical_action && (
                          <div className="cluv-badge is-teal is-sm cluv-mt-1">
                            <em>Saran Pemakaian: {dc.clinical_action}</em>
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

        <IngredientBreakdownPanel ingredients={ingBreakdown} />

        <div className="cluv-alert is-neutral is-sm cluv-mt-1">
          <ShieldCheck size={16} className="cluv-alert-icon cluv-flex-shrink-0" />
          <div className="cluv-alert-content">
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-report-disclaimer-text">
              Evaluasi ini adalah estimasi profil komposisi kosmetik berbasis referensi ilmiah publik, bukan jaminan bebas reaksi sensitivitas individual maupun pengganti konsultasi dokter.
            </p>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
