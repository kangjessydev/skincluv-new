// src/components/profile/SkinPassportPreview.tsx
// Kartu pratinjau sticky Paspor Kulit Live (Desktop) tanpa inline styles statis & patuh Invarian 19/23.

import { Check, ShieldCheck, Sparkles, X } from 'lucide-react'
import {
  SKIN_TYPES,
  SKIN_TYPE_DESCRIPTIONS,
  type CanonicalSkinType,
} from '@/utils/skinProfileOptions'
import { Badge } from '@/components/ui'

interface SkinPassportPreviewProps {
  skinType: CanonicalSkinType
  concerns: string[]
  sensitivities: string[]
}

export function SkinPassportPreview({
  skinType,
  concerns,
  sensitivities,
}: SkinPassportPreviewProps) {
  const activeTypeLabel = SKIN_TYPES.find((t) => t.id === skinType)?.label || skinType

  return (
    <div className="cluv-hide-mobile">
      <div className="cluv-skin-passport-card cluv-flex-col cluv-gap-4">
        <div className="cluv-skin-passport-header">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2">
            <div className="cluv-card-icon-wrap is-sm is-gold">
              <Sparkles size={16} />
            </div>
            <div>
              <h3 className="cluv-title-card is-sm cluv-m-0">Live Paspor Kulit</h3>
              <span className="cluv-micro cluv-text-muted">Preview Real-time</span>
            </div>
          </div>
          <Badge variant="teal" size="sm">
            Sinkron AI
          </Badge>
        </div>

        <div className="cluv-skin-passport-section">
          <span className="cluv-skin-passport-section-label">Tipe Kulit Utama</span>
          <div className="cluv-skin-passport-active-box">
            <div className="cluv-flex-row cluv-items-center cluv-justify-between">
              <span className="cluv-body cluv-font-bold cluv-text-teal">{activeTypeLabel}</span>
              <span className="cluv-micro cluv-text-teal cluv-font-bold">Aktif</span>
            </div>
            <p className="cluv-micro cluv-text-muted cluv-mt-1 cluv-m-0 cluv-line-normal">
              {SKIN_TYPE_DESCRIPTIONS[skinType] || 'Kondisi kulit utama.'}
            </p>
          </div>
        </div>

        <div className="cluv-skin-passport-divider" />

        <div className="cluv-skin-passport-section">
          <div className="cluv-flex-row cluv-items-center cluv-justify-between">
            <span className="cluv-skin-passport-section-label">Target Perawatan</span>
            <span className="cluv-micro cluv-text-muted cluv-tabular-nums">
              {concerns.length} dipilih
            </span>
          </div>
          {concerns.length > 0 ? (
            <div className="cluv-skin-passport-tag-list">
              {concerns.map((c) => (
                <span key={c} className="cluv-skin-passport-chip is-teal">
                  <Check size={11} strokeWidth={3} />
                  {c}
                </span>
              ))}
            </div>
          ) : (
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-italic">
              Pilih target di formulir samping untuk memandu fokus perawatan.
            </p>
          )}
        </div>

        <div className="cluv-skin-passport-divider" />

        <div className="cluv-skin-passport-section">
          <div className="cluv-flex-row cluv-items-center cluv-justify-between">
            <span className="cluv-skin-passport-section-label">Bahan Dihindari</span>
            <span className="cluv-micro cluv-text-muted cluv-tabular-nums">
              {sensitivities.length} dipilih
            </span>
          </div>
          {sensitivities.length > 0 ? (
            <div className="cluv-skin-passport-tag-list">
              {sensitivities.map((s) => (
                <span key={s} className="cluv-skin-passport-chip is-rose">
                  <X size={11} strokeWidth={3} />
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-italic">
              Tidak ada bahan sensitif yang dihindari.
            </p>
          )}
        </div>

        <div className="cluv-skin-passport-divider" />

        <div className="cluv-skin-passport-note">
          <ShieldCheck size={16} className="cluv-text-teal cluv-flex-shrink-0 cluv-mt-0.5" />
          <p className="cluv-skin-passport-note-text">
            Data preferensi ini digunakan oleh Skinsistant AI dan Analisis Komposisi untuk menandai
            bahan yang kurang sesuai atau berpotensi memicu ketidaknyamanan bagi profil kulit Anda.
          </p>
        </div>
      </div>
    </div>
  )
}
