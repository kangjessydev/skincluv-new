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
          icon={<Zap size={20} className="cluv-text-teal cluv-flex-shrink-0" />}
          title="Hasil Tersimpan Ditampilkan — 0 Kuota Terpotong"
        >
          <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-mt-1">
            Foto ini identik dengan pemindaianmu pada {cachedDateText}. AI menampilkan hasil
            tersimpan secara instan tanpa memotong kuota Credits.
          </p>
          <div className="cluv-flex-row cluv-items-center cluv-flex-wrap cluv-gap-2 cluv-mt-2">
            <Badge variant="teal" size="sm" icon={<CheckCircle2 size={12} />}>
              Kuota aman
            </Badge>
            <Badge variant="teal" size="sm" icon={<CheckCircle2 size={12} />}>
              Hasil identik
            </Badge>
            <div className="cluv-flex-row cluv-gap-1 cluv-ml-auto">
              <Button
                variant="outline"
                size="sm"
                iconLeft={<Camera size={13} />}
                onClick={onResetFlow}
              >
                Scan Foto Baru
              </Button>
              <Button
                variant="outline"
                size="sm"
                iconLeft={<RotateCcw size={13} />}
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
          icon={<AlertCircle size={20} className="cluv-text-amber cluv-flex-shrink-0" />}
          title="Anjuran Konsultasi Dokter Spesialis Kulit"
        >
          Hasil observasi visual menunjukkan kondisi kulit yang disarankan untuk ditinjau langsung
          oleh dokter spesialis kulit. AI Skincluv adalah alat bantu panduan kosmetik mandiri, bukan
          pengganti konsultasi dokter.
        </Alert>
      )}

      <Card>
        <div className="cluv-flex-row cluv-items-start cluv-gap-5 cluv-flex-wrap cluv-p-2">
          <ScoreRing
            size="lg"
            variant={severityBand.ringVariant}
            score={analysisResult.overall_score}
            className="cluv-flex-shrink-0"
          />

          <div className="cluv-flex-1 cluv-min-w-0">
            <div className="cluv-flex-row cluv-gap-2 cluv-items-center cluv-flex-wrap cluv-mb-2">
              <Badge variant={severityBand.badgeVariant} size="sm">
                {severityBand.label}
              </Badge>
              <span className="cluv-badge is-slate is-sm">
                Tipe: {String(analysisResult.skin_type || userSkinType).toUpperCase()}
              </span>
              <span className="cluv-badge is-teal is-sm">Observasi Visual AI</span>
            </div>

            <h2 className="cluv-title-section cluv-m-0 cluv-scan-result-heading">
              {analysisResult.skin_status_title || `Kondisi Kulit: ${severityBand.label}`}
            </h2>

            <p className="cluv-body cluv-mt-3 cluv-m-0 cluv-scan-result-note">
              &ldquo;{analysisResult.analysis_notes || severityBand.descriptor}&rdquo;
            </p>

            {analysisResult.skin_concerns && analysisResult.skin_concerns.length > 0 && (
              <div className="cluv-flex-row cluv-flex-wrap cluv-gap-1 cluv-mt-3">
                {analysisResult.skin_concerns.map((concern, idx) => (
                  <span key={`${concern}-${idx}`} className="cluv-badge is-slate is-sm">
                    {CONCERN_LABELS[concern] || concern}
                  </span>
                ))}
              </div>
            )}

            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-mt-3">
              Observasi visual kosmetik AI — bukan pengganti pemeriksaan dokter.
            </p>
          </div>

          {previewUrl && (
            <div className="cluv-biometric-frame is-thumb cluv-hide-mobile">
              <img src={previewUrl} alt="Foto Teranalisis" className="cluv-biometric-img" />
              <div className="cluv-biometric-badge">
                <span>Terverifikasi</span>
              </div>
            </div>
          )}
        </div>
      </Card>
    </>
  )
}
