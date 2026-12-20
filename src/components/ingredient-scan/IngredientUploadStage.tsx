// src/components/ingredient-scan/IngredientUploadStage.tsx
// Stage 1 Upload UI: accessible dropzone (no nested buttons), OCR preview, /paket CTA & guidelines.

import type { ChangeEvent, DragEvent, RefObject } from 'react'
import {
  Coins,
  Crown,
  FlaskConical,
  Info,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'
import { IngredientGuidelinesPanel } from './IngredientGuidelinesPanel'

export interface IngredientUploadStageProps {
  previewUrl: string | null
  imageBase64: string | null
  isDragging: boolean
  isAnalyzing: boolean
  isFreeTierOutOfCredits: boolean
  ingredientCost: number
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

export function IngredientUploadStage({
  previewUrl,
  imageBase64,
  isDragging,
  isAnalyzing,
  isFreeTierOutOfCredits,
  ingredientCost,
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
}: IngredientUploadStageProps) {
  return (
    <div className="cluv-bento-grid is-hero">
      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-card cluv-gap-4">
          {previewUrl ? (
            <div className="cluv-flex-col cluv-items-center cluv-gap-3 cluv-w-full cluv-py-2">
              <div className="cluv-dropzone-preview is-label">
                <img
                  src={previewUrl}
                  alt="Preview label komposisi"
                  className="cluv-dropzone-preview-img is-label"
                />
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
                aria-label="Pilih foto label komposisi dari galeri atau kamera"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
              >
                <div className="cluv-dropzone-icon">
                  <FlaskConical size={26} />
                </div>
                <h2 className="cluv-dropzone-title">Pilih Foto Label Komposisi</h2>
                <p className="cluv-dropzone-subtitle">Format JPG, PNG, atau WEBP maks 5MB</p>
              </div>

              <button
                type="button"
                className="cluv-dropzone-guide-btn cluv-hide-desktop"
                onClick={onOpenGuidelines}
                aria-label="Panduan Membaca Label Komposisi"
                title="Panduan Membaca Label Komposisi"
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
                <span className="cluv-micro cluv-tabular-nums">
                  Butuh <strong>{ingredientCost} Credits</strong> untuk analisis komposisi (Saldo kamu:{' '}
                  <strong>{currentCoins} Credits</strong>).
                </span>
              </div>
              <div className="cluv-flex-row cluv-items-center cluv-gap-1">
                <Button variant="outline" size="sm" iconLeft={<Trophy size={13} />} to="/missions">
                  Misi Gratis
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
            loading={isAnalyzing}
            disabled={isAnalyzing || !imageBase64}
            iconLeft={<Sparkles size={18} />}
            onClick={onStartFlow}
          >
            Analisis Sekarang
          </Button>

          <div className="cluv-scan-trust-strip">
            <div className="cluv-scan-trust-badge cluv-tabular-nums">
              <Sparkles size={12} />
              <span>Biaya {ingredientCost} Credits AI</span>
            </div>
            <p className="cluv-scan-trust-text cluv-flex-row cluv-items-center cluv-gap-1">
              <Lock size={12} className="cluv-text-teal cluv-flex-shrink-0" />
              <span>Foto dianalisis secara privat &amp; hasil bersifat panduan edukasi mandiri</span>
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
                <h2 className="cluv-title-card cluv-m-0">Cara Kerja Analisis Formula</h2>
                <p className="cluv-caption cluv-text-muted cluv-m-0">
                  3 langkah praktis memeriksa kesesuaian komposisi
                </p>
              </div>
            </div>
            <span className="cluv-badge is-teal is-sm cluv-hide-mobile">Pencocokan Cerdas</span>
          </div>

          <div className="cluv-flex-col cluv-gap-3 cluv-mt-1">
            <div className="cluv-guide-item">
              <div className="cluv-guide-num">1</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Foto Label Komposisi</strong>
                <p className="cluv-guide-desc">
                  Fokuskan kamera langsung ke teks daftar &apos;Ingredients&apos; atau
                  &apos;Komposisi&apos; pada kemasan skincare.
                </p>
              </div>
            </div>

            <div className="cluv-guide-item">
              <div className="cluv-guide-num">2</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Pencocokan Profil Kulit</strong>
                <p className="cluv-guide-desc">
                  AI memilah bahan aktif, indeks komedogenik, dan potensi iritan terhadap tipe kulit
                  terdaftarmu.
                </p>
              </div>
            </div>

            <div className="cluv-guide-item">
              <div className="cluv-guide-num">3</div>
              <div className="cluv-guide-content">
                <strong className="cluv-guide-title">Status Kompatibilitas Produk</strong>
                <p className="cluv-guide-desc">
                  Ketahui profil kesesuaian formula, bahan yang perlu diperhatikan, atau kandungan
                  yang sebaiknya dihindari.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-hide-mobile">
        <IngredientGuidelinesPanel passport={passport} />
      </div>
    </div>
  )
}
