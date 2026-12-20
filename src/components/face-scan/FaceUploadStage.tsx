// src/components/face-scan/FaceUploadStage.tsx
// Stage 1 Upload UI: accessible dropzone (no nested buttons), preview frame, /paket CTA & guidelines.

import type { ChangeEvent, DragEvent, RefObject } from 'react'
import {
  Coins,
  Crown,
  Image as ImageIcon,
  Info,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'
import { FaceGuidelinesPanel } from './FaceGuidelinesPanel'

export interface FaceUploadStageProps {
  previewUrl: string | null
  imageBase64: string | null
  isDragging: boolean
  isFreeTierOutOfCredits: boolean
  faceCost: number
  currentCoins: number
  fileInputRef: RefObject<HTMLInputElement | null>
  passport: SkinPassportInfo
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void
  onDragOver: (e: DragEvent) => void
  onDragLeave: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onClearImage: () => void
  onStartFlow: () => void
  onOpenGuidelines: () => void
}

export function FaceUploadStage({
  previewUrl,
  imageBase64,
  isDragging,
  isFreeTierOutOfCredits,
  faceCost,
  currentCoins,
  fileInputRef,
  passport,
  onFileChange,
  onDragOver,
  onDragLeave,
  onDrop,
  onClearImage,
  onStartFlow,
  onOpenGuidelines,
}: FaceUploadStageProps) {
  return (
    <div className="cluv-bento-grid is-hero">
      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-card cluv-gap-4">
          {previewUrl ? (
            <div className="cluv-flex-col cluv-items-center cluv-gap-3 cluv-w-full cluv-py-2">
              <div className="cluv-biometric-frame is-preview">
                <img src={previewUrl} alt="Preview Foto Wajah" className="cluv-biometric-img" />
                <div className="cluv-biometric-badge">
                  <span>Foto Siap Dianalisis</span>
                </div>
              </div>

              <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RotateCcw size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Ganti Foto
                </Button>
                <Button variant="ghost" size="sm" iconLeft={<X size={14} />} onClick={onClearImage}>
                  Hapus
                </Button>
              </div>
            </div>
          ) : (
            <div className="cluv-dropzone-wrap">
              <div
                className={`cluv-dropzone ${isDragging ? 'is-dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                tabIndex={0}
                role="button"
                aria-label="Pilih foto wajah dari galeri atau kamera"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
              >
                <div className="cluv-dropzone-icon">
                  <ImageIcon size={26} />
                </div>
                <h2 className="cluv-dropzone-title">Pilih Foto Wajah dari Galeri</h2>
                <p className="cluv-dropzone-subtitle">Format JPG, PNG, atau WEBP maks 5MB</p>
              </div>

              <button
                type="button"
                className="cluv-dropzone-guide-btn cluv-hide-desktop"
                onClick={onOpenGuidelines}
                aria-label="Panduan Kualitas Foto"
                title="Panduan Kualitas Foto"
              >
                <Info size={19} />
              </button>
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            className="cluv-hidden"
          />

          {isFreeTierOutOfCredits && (
            <div className="cluv-alert is-warning is-compact cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-2">
              <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                <Coins size={16} className="cluv-text-amber cluv-flex-shrink-0" />
                <span className="cluv-caption cluv-tabular-nums">
                  Butuh <strong>{faceCost} Credits</strong> untuk analisis wajah (Saldo kamu:{' '}
                  <strong>{currentCoins} Credits</strong>).
                </span>
              </div>
              <div className="cluv-flex-row cluv-items-center cluv-gap-1">
                <Button variant="outline" size="sm" iconLeft={<Trophy size={13} />} to="/missions">
                  Misi
                </Button>
                <Button variant="primary" size="sm" iconLeft={<Crown size={13} />} to="/paket">
                  Upgrade
                </Button>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="md"
            block
            iconLeft={<Sparkles size={18} />}
            onClick={onStartFlow}
            disabled={!imageBase64}
          >
            Analisis Sekarang
          </Button>

          <div className="cluv-scan-trust-strip">
            <div className="cluv-scan-trust-badge cluv-tabular-nums">
              <Sparkles size={12} />
              <span>Biaya {faceCost} Credits AI</span>
            </div>
            <p className="cluv-scan-trust-text cluv-flex-row cluv-items-center cluv-gap-1">
              <Lock size={12} className="cluv-text-teal cluv-flex-shrink-0" />
              <span>Foto diproses privat &amp; hasil bersifat observasi edukasi mandiri</span>
            </p>
          </div>
        </div>

        <div className="cluv-card cluv-gap-4">
          <div className="cluv-flex-row cluv-items-center cluv-justify-between">
            <div className="cluv-flex-row cluv-items-center cluv-gap-2">
              <div className="cluv-card-icon-wrap is-teal is-sm">
                <Sparkles size={16} />
              </div>
              <div>
                <h2 className="cluv-title-card cluv-m-0">Cara Kerja Analisis AI</h2>
                <p className="cluv-caption cluv-text-muted cluv-m-0">
                  3 langkah mudah observasi kondisi kulitmu
                </p>
              </div>
            </div>
            <span className="cluv-badge is-teal is-sm cluv-hide-mobile">Privat &amp; Terenkripsi</span>
          </div>

          <div className="cluv-flex-col cluv-gap-3 cluv-mt-1">
            <div className="cluv-guide-item">
              <div className="cluv-guide-num">1</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Unggah Foto Selfie</strong>
                <p className="cluv-guide-desc">
                  Ambil foto wajah menghadap depan di pencahayaan merata tanpa riasan tebal.
                </p>
              </div>
            </div>

            <div className="cluv-guide-item">
              <div className="cluv-guide-num">2</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Observasi 3 Zona Wajah</strong>
                <p className="cluv-guide-desc">
                  AI memetakan kelembapan, sebum, tekstur pori, dan kemerahan secara privat. Foto
                  disimpan terenkripsi dan dapat dihapus kapan saja di Pusat Privasi.
                </p>
              </div>
            </div>

            <div className="cluv-guide-item">
              <div className="cluv-guide-num">3</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Skor &amp; Rencana Rutinitas</strong>
                <p className="cluv-guide-desc">
                  Dapatkan skor kondisi kulit serta arahan bahan aktif skincare yang selaras dengan
                  profil kulitmu.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-hide-mobile">
        <FaceGuidelinesPanel passport={passport} />
      </div>
    </div>
  )
}
