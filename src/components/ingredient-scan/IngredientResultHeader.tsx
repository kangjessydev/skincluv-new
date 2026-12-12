// src/components/ingredient-scan/IngredientResultHeader.tsx
// Stage 3 formula assessment hero card, AI observation, regulatory notice & Invariant 19 disclaimer.

import { AlertCircle, CheckCircle2, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react'
import { Alert } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'
import {
  getFormulaSafetyAssessment,
  type IngredientAnalysisResult,
} from '@/utils/ingredientScanHelpers'

export interface IngredientResultHeaderProps {
  previewUrl: string | null
  scanResult: IngredientAnalysisResult
  counts: {
    total: number
    safe: number
    caution: number
    avoid: number
    hasBannedOrFatal: boolean
  }
  passport: SkinPassportInfo
  saveWarning: string | null
}

export function IngredientResultHeader({
  previewUrl,
  scanResult,
  counts,
  passport,
  saveWarning,
}: IngredientResultHeaderProps) {
  const assessment = getFormulaSafetyAssessment(
    scanResult.safety_score,
    counts.avoid,
    counts.hasBannedOrFatal
  )

  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-card cluv-gap-4">
        <div className="cluv-flex-row cluv-items-center cluv-gap-4 cluv-flex-wrap">
          {previewUrl && (
            <div className="product-packaging-thumb-box">
              <img
                src={previewUrl}
                alt="Foto Kemasan Produk"
                className="product-packaging-thumb-img"
              />
              <span className="packaging-thumb-badge">Label Kemasan</span>
            </div>
          )}

          <div className={`cluv-score-circle ${assessment.circleClass}`}>
            <div className="sr-number-row">
              <span className="sr-val cluv-tabular-nums">
                {assessment.numericScore ?? '-'}
              </span>
              <span className="sr-scale">/100</span>
            </div>
            <span className="sr-unit">Skor Formula</span>
          </div>

          <div className="cluv-flex-1 cluv-flex-col cluv-gap-1">
            <div className="cluv-badge is-teal is-sm">
              <Sparkles size={13} />
              <span>{scanResult.product_name || 'Formula Skincare Terdeteksi'}</span>
            </div>
            <h2 className="cluv-title-card cluv-m-0">{assessment.headline}</h2>
            <p className="cluv-body cluv-text-muted cluv-m-0 cluv-tabular-nums">
              {counts.safe} bahan risiko rendah, {counts.caution} perlu diperhatikan, {counts.avoid}{' '}
              dihindari untuk profil kulit ({passport.userSkinTypeLabel}).
            </p>
            {scanResult.comedogenic_rating && (
              <div className="cluv-badge is-slate is-sm cluv-mt-1">
                Indeks Komedogenik: <strong>{scanResult.comedogenic_rating}</strong>
              </div>
            )}
          </div>
        </div>

        {(scanResult.clinical_summary || scanResult.overall_recommendation) && (
          <div className="cluv-summary-box cluv-flex-col cluv-gap-2 cluv-mt-1">
            <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-text-teal cluv-font-bold cluv-caption">
              <Sparkles size={15} className="cluv-flex-shrink-0" />
              <span>Observasi Komposisi Formula:</span>
            </div>
            {scanResult.clinical_summary && (
              <p className="cluv-body cluv-text-muted cluv-m-0">{scanResult.clinical_summary}</p>
            )}
            {scanResult.overall_recommendation && (
              <div className="cluv-card-note cluv-mt-1">
                <CheckCircle2 size={15} className="cluv-text-teal" />
                <div>
                  <strong className="cluv-caption cluv-font-bold cluv-text-teal cluv-block">
                    Saran Aplikasi untuk Profil Kulitmu:
                  </strong>
                  <p className="cluv-body cluv-text-muted cluv-m-0 cluv-mt-1">
                    {scanResult.overall_recommendation}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {(scanResult.bpom_alert || scanResult.partial_read_warning || saveWarning) && (
        <div className="cluv-flex-col cluv-gap-2">
          {scanResult.bpom_alert && (
            <div className="cluv-alert is-danger">
              <ShieldAlert size={18} className="cluv-text-danger cluv-flex-shrink-0" />
              <div className="cluv-alert-content">
                <strong>Catatan Pengawasan Bahan Kosmetik (Estimasi AI):</strong>
                <p className="cluv-micro cluv-m-0 cluv-mt-1">{scanResult.bpom_alert}</p>
              </div>
            </div>
          )}

          {scanResult.partial_read_warning && (
            <div className="cluv-alert is-warning is-compact">
              <AlertCircle size={16} className="cluv-text-amber cluv-flex-shrink-0" />
              <span className="cluv-micro">
                <strong>Catatan Label:</strong> {scanResult.partial_read_warning}
              </span>
            </div>
          )}

          {saveWarning && (
            <Alert variant="warning" title="Riwayat belum tersimpan">
              {saveWarning}
            </Alert>
          )}
        </div>
      )}

      <div className="cluv-alert is-neutral is-sm">
        <ShieldCheck size={16} className="cluv-alert-icon cluv-flex-shrink-0" />
        <div className="cluv-alert-content">
          <p className="cluv-micro cluv-text-muted cluv-m-0">
            Evaluasi ini adalah estimasi profil komposisi kosmetik berbasis referensi ilmiah
            publik, bukan jaminan bebas reaksi sensitivitas individual maupun pengganti konsultasi
            dokter.
          </p>
        </div>
      </div>
    </div>
  )
}
