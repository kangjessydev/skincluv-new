// src/components/face-scan/FaceScanningHud.tsx
// Stage 2 neural visual HUD with rotating skincare education tips (Doctrine #4 compliant).

import { Card } from '@/components/ui'
import { FACE_SCAN_STAGES_TEXT, FACIAL_EDUCATION_TIPS } from '@/utils/faceScanHelpers'

export interface FaceScanningHudProps {
  previewUrl: string | null
  scanTextIndex: number
  tipIndex: number
}

export function FaceScanningHud({ previewUrl, scanTextIndex, tipIndex }: FaceScanningHudProps) {
  return (
    <Card>
      <div className="cluv-flex-col cluv-items-center cluv-py-8 cluv-gap-4">
        <div className="cluv-scanner-hud">
          {previewUrl ? (
            <img src={previewUrl} alt="Foto Wajah" className="cluv-scanner-preview-img" />
          ) : (
            <div className="cluv-caption cluv-text-muted">Foto Wajah Pengguna</div>
          )}

          <div className="cluv-scanner-grid-overlay" />
          <div className="cluv-scanner-corner top-left" />
          <div className="cluv-scanner-corner top-right" />
          <div className="cluv-scanner-corner bottom-left" />
          <div className="cluv-scanner-corner bottom-right" />
          <div className="cluv-scanner-laser" />

          <div className="cluv-scanner-status-pill">
            <span className="cluv-scanner-status-dot" />
            <span>PEMINDAIAN AI AKTIF</span>
          </div>
        </div>

        <div className="cluv-flex-row cluv-items-center cluv-justify-center cluv-gap-2 cluv-mt-2">
          <span className="cluv-font-bold cluv-text-teal cluv-body cluv-text-center">
            {FACE_SCAN_STAGES_TEXT[scanTextIndex] ?? FACE_SCAN_STAGES_TEXT[0]}
          </span>
        </div>

        <div className="cluv-scanner-progress-track">
          <div className="cluv-scanner-progress-glow" />
        </div>

        <div className="cluv-card-note cluv-max-w-md cluv-w-full cluv-mt-2">
          <div className="cluv-flex-col cluv-gap-1">
            <span className="cluv-caption cluv-font-bold cluv-text-teal">
              Catatan Edukasi Kondisi Kulit
            </span>
            <p className="cluv-caption cluv-text-muted cluv-m-0">
              {FACIAL_EDUCATION_TIPS[tipIndex] ?? FACIAL_EDUCATION_TIPS[0]}
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}
