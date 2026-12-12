// src/components/ingredient-scan/IngredientGuidelinesPanel.tsx
// Shared Passport Skin Profile + 3 Label Reading Principles panel (Desktop & Mobile BottomSheet).

import { User } from 'lucide-react'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'

export interface IngredientGuidelinesPanelProps {
  passport: SkinPassportInfo
}

export function IngredientGuidelinesPanel({ passport }: IngredientGuidelinesPanelProps) {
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
          <h3 className="cluv-title-card cluv-m-0">3 Prinsip Membaca Label</h3>
          <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-mt-1">
            Pedoman praktis saat memeriksa komposisi kosmetik dan skincare
          </p>
        </div>

        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-teal">1</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Aturan 5 Bahan Teratas</strong>
            <p className="cluv-guide-desc">
              Menyusun sekitar 70%–80% dari keseluruhan komposisi formula produk skincare.
            </p>
          </div>
        </div>

        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-gold">2</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Batas 1% Konsentrasi</strong>
            <p className="cluv-guide-desc">
              Di bawah 1% (pewarna, pengawet, pewangi) urutan penulisan pada kemasan boleh bervariasi.
            </p>
          </div>
        </div>

        <div className="cluv-guide-item">
          <span className="cluv-guide-num is-rose">3</span>
          <div className="cluv-guide-content">
            <strong className="cluv-guide-title">Indeks Komedogenik (0–5)</strong>
            <p className="cluv-guide-desc">
              Skor 0–1 relatif ringan di pori, sedangkan skor 4–5 cenderung lebih mudah menyumbat pori.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
