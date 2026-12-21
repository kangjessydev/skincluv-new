// src/components/face-scan/FaceResultHero.tsx
// Stage 3 top summary: RFC 011 cache provenance banner, severe condition advisory & ScoreRing hero.

import { AlertCircle, Camera, CheckCircle2, RotateCcw, Zap } from 'lucide-react'
import { Alert, Badge, Button, Card, ScoreRing } from '@/components/ui'
import { CONCERN_LABELS, getSkinScoreBand, type AnalysisResult } from '@/utils/faceScanHelpers'

export interface FaceResultHeroProps {
  analysisResult: AnalysisResult
  userSkinType: string
  previewUrl: string | null
  faceCost: number
  onResetFlow: () => void
  onForceReanalyze: () => void
}

export function FaceResultHero({
  analysisResult,
  userSkinType,
  previewUrl,
  faceCost,
  onResetFlow,
  onForceReanalyze,
}: FaceResultHeroProps) {
  const severityBand = getSkinScoreBand(analysisResult.overall_score)
  const cachedDateText = analysisResult.cached_at
    ? new Date(analysisResult.cached_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'sebelumnya'

  return (
    <>
      {analysisResult.cached && (
        <Alert
          variant="info"
          icon={<Zap className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />}
          title="Hasil Tersimpan Ditampilkan — 0 Kuota Terpotong"
        >
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Foto ini identik dengan pemindaianmu pada {cachedDateText}. AI menampilkan hasil
            tersimpan secara instan tanpa memotong kuota Credits.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Badge
              variant="brand"
              size="sm"
              icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
            >
              Kuota aman
            </Badge>
            <Badge
              variant="brand"
              size="sm"
              icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
            >
              Hasil identik
            </Badge>
            <div className="flex flex-wrap gap-1.5 sm:ml-auto">
              <Button
                variant="outline"
                size="sm"
                iconLeft={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onResetFlow}
              >
                Scan Foto Baru
              </Button>
              <Button
                variant="outline"
                size="sm"
                iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onForceReanalyze}
              >
                Analisis Ulang ({faceCost} Credits)
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {severityBand.band === 'consult_specialist' && (
        <Alert
          variant="warning"
          icon={<AlertCircle className="h-5 w-5 shrink-0 text-warning" aria-hidden="true" />}
          title="Anjuran Konsultasi Dokter Spesialis Kulit"
        >
          Hasil observasi visual menunjukkan kondisi kulit yang disarankan untuk ditinjau langsung
          oleh dokter spesialis kulit. AI Skincluv adalah alat bantu panduan kosmetik mandiri, bukan
          pengganti konsultasi dokter.
        </Alert>
      )}

      <Card>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <ScoreRing
              size="lg"
              variant={severityBand.ringVariant}
              score={analysisResult.overall_score}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={severityBand.badgeVariant} size="sm">
                {severityBand.label}
              </Badge>
              <Badge variant="secondary" size="sm">
                Tipe: {String(analysisResult.skin_type || userSkinType).toUpperCase()}
              </Badge>
              <Badge variant="brand" size="sm">
                Observasi Visual AI
              </Badge>
            </div>

            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {analysisResult.skin_status_title || `Kondisi Kulit: ${severityBand.label}`}
            </h2>

            <p className="text-sm leading-relaxed text-foreground/85">
              &ldquo;{analysisResult.analysis_notes || severityBand.descriptor}&rdquo;
            </p>

            {analysisResult.skin_concerns && analysisResult.skin_concerns.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {analysisResult.skin_concerns.map((concern, idx) => (
                  <Badge key={`${concern}-${idx}`} variant="secondary" size="sm">
                    {CONCERN_LABELS[concern] || concern}
                  </Badge>
                ))}
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">
              Observasi visual kosmetik AI — bukan pengganti pemeriksaan dokter.
            </p>
          </div>

          {previewUrl && (
            <div className="relative hidden aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl border border-brand-line bg-muted shadow-xs md:block">
              <img src={previewUrl} alt="Foto Teranalisis" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-foreground/65 py-1 text-center text-[10px] font-semibold text-primary-foreground">
                Terverifikasi
              </div>
            </div>
          )}
        </div>
      </Card>
    </>
  )
}
