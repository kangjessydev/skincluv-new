// src/components/scans/IngredientScanDetailModal.tsx
// Zero-Emoji, Defensible Copywriting, 100% Pure Cluv Framework Modal
// Compliance: Invariant 13 (Defensible claims), Invariant 19 (Non-therapeutic claims)

import {
  Sparkles,
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Calendar,
} from 'lucide-react'
import type { IngredientScan } from '@/types/database'
import { BottomSheet } from '@/components/ui'
import IngredientBreakdownPanel from './IngredientBreakdownPanel'

interface IngredientScanDetailModalProps {
  scan: IngredientScan | null
  onClose: () => void
}

export default function IngredientScanDetailModal({
  scan,
  onClose,
}: IngredientScanDetailModalProps) {
  if (!scan) return null

  let ingRawResponse: Record<string, any> = {}
  try {
    if (typeof scan.raw_ai_response === 'string') {
      ingRawResponse = JSON.parse(scan.raw_ai_response)
    } else if (scan.raw_ai_response && typeof scan.raw_ai_response === 'object') {
      ingRawResponse = scan.raw_ai_response as Record<string, any>
    }
  } catch {
    ingRawResponse = {}
  }

  const ingBreakdown = Array.isArray(scan.ingredients_breakdown)
    ? (scan.ingredients_breakdown as any[])
    : Array.isArray(ingRawResponse?.ingredients_breakdown)
    ? ingRawResponse.ingredients_breakdown
    : []

  const heroIngredients = Array.isArray(ingRawResponse?.hero_actives)
    ? ingRawResponse.hero_actives
    : Array.isArray(scan.key_ingredients)
    ? scan.key_ingredients
    : []

  const dangerCombos = Array.isArray(ingRawResponse?.layering_guide?.danger_combos)
    ? ingRawResponse.layering_guide.danger_combos
    : []

  const score = scan.safety_score ?? 80
  const isSafe = scan.is_safe && score >= 65
  const isVerySafe = isSafe && score >= 85

  const radius = 40
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference

  const dateObj = new Date(scan.created_at)
  const formattedDateTime = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()} ${String(dateObj.getHours()).padStart(2, '0')}.${String(dateObj.getMinutes()).padStart(2, '0')}`

  const safetyHeadline = isVerySafe
    ? 'Skor Keamanan Formula: Sangat Baik — Profil Risiko Rendah'
    : isSafe
    ? 'Skor Keamanan Formula: Baik — Umumnya Tolerabel'
    : 'Skor Keamanan Formula: Perlu Perhatian Khusus'

  return (
    <BottomSheet
      isOpen={Boolean(scan)}
      onClose={onClose}
      title={scan.product_name || 'Laporan Evaluasi Formula'}
      className="is-report-modal"
    >
      <div className="cluv-flex-col cluv-gap-4">
        {/* Metadata Row */}
        <div className="cluv-scan-meta-row">
          <span className="cluv-scan-meta-item">
            <Calendar size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{formattedDateTime}</span>
          </span>
          <span className="cluv-scan-meta-item">
            <ShieldCheck size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{isVerySafe ? 'Formula Sangat Baik' : isSafe ? 'Formula Baik' : 'Perlu Perhatian'}</span>
          </span>
          {scan.brand && (
            <span className="cluv-scan-meta-item">
              <FlaskConical size={13} className="cluv-text-muted cluv-flex-shrink-0" />
              <span>{scan.brand.toUpperCase()}</span>
            </span>
          )}
        </div>

        {/* Hero Safety Card */}
        <div className="cluv-card is-compact cluv-flex-row cluv-items-center cluv-gap-4 cluv-flex-wrap">
          <div className="cluv-score-ring is-lg">
            <svg className="cluv-score-svg" viewBox="0 0 100 100">
              <circle className="cluv-score-bg-circle" cx="50" cy="50" r={radius} strokeWidth="8" />
              <circle
                className={`cluv-score-fg-circle ${
                  isVerySafe ? 'is-optimal' : isSafe ? 'is-good' : 'is-alert'
                }`}
                cx="50"
                cy="50"
                r={radius}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="cluv-score-center">
              <span className="cluv-score-val">{score}</span>
              <span className="cluv-score-max">/100</span>
            </div>
          </div>

          <div className="cluv-flex-col cluv-gap-2 cluv-flex-1 cluv-report-meta-col">
            <div className="cluv-summary-box cluv-flex-col cluv-gap-2">
              <div className="cluv-flex-row cluv-items-start cluv-gap-2">
                <div className="cluv-mt-0.5 cluv-flex-shrink-0">
                  {isSafe ? (
                    <ShieldCheck size={16} className="cluv-text-teal" />
                  ) : (
                    <ShieldAlert size={16} className="cluv-text-gold" />
                  )}
                </div>
                <span className="cluv-caption cluv-font-bold cluv-text-dark cluv-report-caption-lead">
                  {safetyHeadline}
                </span>
              </div>
              <p className="cluv-text-muted cluv-m-0 cluv-report-body-text">
                {ingRawResponse?.summary ||
                  'Analisis komposisi bahan aktif, kestabilan formula, dan kompatibilitas kulit.'}
              </p>
            </div>
          </div>
        </div>

        {/* Hero Actives */}
        {heroIngredients.length > 0 && (
          <div className="cluv-flex-col cluv-gap-2">
            <h4 className="cluv-title-card is-sm cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0">
              <Sparkles size={14} className="cluv-text-teal" />
              <span>Hero Actives &amp; Bahan Kunci</span>
            </h4>
            <div className="cluv-flex-row cluv-flex-wrap cluv-gap-1">
              {heroIngredients.map((item: any, hIdx: number) => {
                const name = typeof item === 'string' ? item : item.name
                const func = typeof item === 'object' ? item.function : null
                return (
                  <span key={hIdx} className="cluv-chip is-active">
                    {name} {func ? `(${func})` : ''}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {/* Layering Warning */}
        {dangerCombos.length > 0 && (
          <div className="cluv-flex-col cluv-gap-2.5">
            <h4 className="cluv-font-bold cluv-text-danger cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0 cluv-report-subhead">
              <AlertTriangle size={16} />
              <span>Peringatan Kombinasi (Layering)</span>
            </h4>
            {dangerCombos.map((dc: any, dIdx: number) => (
              <div
                key={dIdx}
                className="cluv-p-3 cluv-border-rose cluv-rounded-sm cluv-bg-surface-soft cluv-flex-col cluv-gap-1"
              >
                <span className="cluv-caption cluv-font-bold cluv-text-danger cluv-block">
                  {Array.isArray(dc.pair) ? dc.pair.join(' + ') : 'Inkompatibilitas Bahan'}
                </span>
                <p className="cluv-text-muted cluv-m-0 cluv-report-body-text">
                  {dc.warning || dc.reason}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Full Breakdown */}
        <IngredientBreakdownPanel ingredients={ingBreakdown} />

        {/* Defensible Disclaimer */}
        <div className="cluv-alert is-neutral is-sm cluv-mt-1">
          <ShieldCheck size={16} className="cluv-alert-icon cluv-flex-shrink-0" />
          <div className="cluv-alert-content">
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-report-disclaimer-text">
              Verifikasi formula ini adalah estimasi keamanan bahan kosmetik berbasis data ilmiah publik dan regulasi kosmetik (BPOM/FDA). Bukan merupakan jaminan medis bebas reaksi alergi individual.
            </p>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
