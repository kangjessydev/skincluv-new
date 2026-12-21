// src/components/ingredient-scan/IngredientResultHeader.tsx
// Stage 3 formula assessment hero card, AI observation, regulatory notice & Invariant 19 disclaimer.

import { AlertCircle, CheckCircle2, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react'
import { Alert, Badge, Card, ScoreRing } from '@/components/ui'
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
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          {previewUrl && (
            <div className="relative hidden aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-xl border border-brand-line bg-muted shadow-xs md:block">
              <img
                src={previewUrl}
                alt="Foto Kemasan Produk"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-x-0 bottom-0 bg-foreground/65 py-0.5 text-center text-[10px] font-semibold text-primary-foreground">
                Label Kemasan
              </span>
            </div>
          )}

          <div className="shrink-0">
            <ScoreRing
              size="lg"
              variant={assessment.ringVariant}
              score={assessment.numericScore}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <Badge
              variant="brand"
              size="sm"
              icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
            >
              {scanResult.product_name || 'Formula Skincare Terdeteksi'}
            </Badge>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {assessment.headline}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground tabular-nums">
              {counts.safe} bahan risiko rendah, {counts.caution} perlu diperhatikan, {counts.avoid}{' '}
              dihindari untuk profil kulit ({passport.userSkinTypeLabel}).
            </p>
            {scanResult.comedogenic_rating && (
              <Badge variant="secondary" size="sm">
                Indeks Komedogenik: {scanResult.comedogenic_rating}
              </Badge>
            )}
          </div>
        </div>

        {(scanResult.clinical_summary || scanResult.overall_recommendation) && (
          <div className="space-y-3 rounded-xl border border-border bg-muted/35 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Observasi Komposisi Formula:</span>
            </div>
            {scanResult.clinical_summary && (
              <p className="text-sm leading-relaxed text-foreground/85">
                {scanResult.clinical_summary}
              </p>
            )}
            {scanResult.overall_recommendation && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-line/70 bg-brand-soft/50 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <strong className="block text-xs font-bold text-brand-foreground">
                    Saran Aplikasi untuk Profil Kulitmu:
                  </strong>
                  <p className="mt-1 text-sm leading-relaxed text-foreground/85">
                    {scanResult.overall_recommendation}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {(scanResult.bpom_alert || scanResult.partial_read_warning || saveWarning) && (
        <div className="flex flex-col gap-2.5">
          {scanResult.bpom_alert && (
            <Alert
              variant="danger"
              icon={<ShieldAlert className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />}
              title="Catatan Pengawasan Bahan Kosmetik (Estimasi AI)"
            >
              {scanResult.bpom_alert}
            </Alert>
          )}

          {scanResult.partial_read_warning && (
            <Alert
              variant="warning"
              icon={<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
            >
              <strong>Catatan Label:</strong> {scanResult.partial_read_warning}
            </Alert>
          )}

          {saveWarning && (
            <Alert variant="warning" title="Riwayat belum tersimpan">
              {saveWarning}
            </Alert>
          )}
        </div>
      )}

      <Alert
        variant="info"
        icon={<ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
      >
        Evaluasi ini adalah estimasi profil komposisi kosmetik berbasis referensi ilmiah publik,
        bukan jaminan bebas reaksi sensitivitas individual maupun pengganti konsultasi dokter.
      </Alert>
    </div>
  )
}
