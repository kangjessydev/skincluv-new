// src/components/face-scan/FaceGuidelinesPanel.tsx
// Shared Passport Skin Profile + 3 Photo Quality Guidelines card (Desktop & Mobile BottomSheet).

import { User } from 'lucide-react'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'

export interface FaceGuidelinesPanelProps {
  passport: SkinPassportInfo
}

export function FaceGuidelinesPanel({ passport }: FaceGuidelinesPanelProps) {
  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-bento-wallet">
        <div className="cluv-bento-wallet-top">
          <div className="cluv-bento-wallet-tag">
            <User size={12} strokeWidth={2.4} />
            <span>Profil Kulit Terdaftar</span>
          </div>
        </div>

        <div className="cluv-passport-meta-grid">
          <span className="cluv-passport-meta-label">Tipe Kulit</span>
          <span className="cluv-passport-meta-val">{passport.userSkinTypeLabel}</span>

          <span className="cluv-passport-meta-label">Pantangan</span>
          <span className="cluv-passport-meta-val">{passport.userSensitivities}</span>

          <span className="cluv-passport-meta-label">Target</span>
          <span className="cluv-passport-meta-val">{passport.userTargetFormula}</span>
        </div>

        <div className="cluv-bento-wallet-focus-block">
          <span className="cluv-bento-wallet-focus-label">Fokus Perhatian</span>
          <p className="cluv-bento-wallet-focus-val">{passport.userConcernsText}</p>
        </div>
      </div>

      <div className="cluv-card is-flush">
        <div className="cluv-guide-card-header">
          <h3 className="cluv-title-card cluv-m-0">3 Panduan Kualitas Foto</h3>
          <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-mt-1">
            Pedoman praktis untuk hasil observasi AI yang akurat tanpa filter
          </p>
        </div>
        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-teal">1</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Cahaya Alami Merata</strong>
            <p className="cluv-guide-desc">
              Pencahayaan terang dari depan membantu AI membaca tekstur pori secara akurat. Hindari
              backlight.
            </p>
          </div>
        </div>
        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-gold">2</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Wajah Bersih Tanpa Riasan</strong>
            <p className="cluv-guide-desc">
              Ambil foto setelah mencuci muka agar kondisi skin barrier dan sebum alami terbaca
              objektif.
            </p>
          </div>
        </div>
        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-rose">3</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Jarak Tegak Lurus ~30 cm</strong>
            <p className="cluv-guide-desc">
              Pastikan dahi, kedua pipi, hidung, dan dagu berada tepat di bingkai tanpa terhalang
              rambut.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
