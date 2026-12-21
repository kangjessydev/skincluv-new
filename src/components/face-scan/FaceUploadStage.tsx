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
import { Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,1fr)] lg:items-start lg:gap-5">
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          {previewUrl ? (
            <div className="flex w-full flex-col items-center gap-3 py-2">
              <div className="relative aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-2xl border-2 border-brand-line bg-muted shadow-sm">
                <img
                  src={previewUrl}
                  alt="Preview Foto Wajah"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-foreground/65 px-3 py-1.5 text-center backdrop-blur-[2px]">
                  <span className="text-xs font-semibold text-primary-foreground">
                    Foto Siap Dianalisis
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Ganti Foto
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={onClearImage}
                >
                  Hapus
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div
                className={cn(
                  'flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isDragging
                    ? 'border-primary bg-brand-soft/60'
                    : 'border-border bg-muted/35 hover:border-brand-line hover:bg-brand-soft/30'
                )}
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
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-primary">
                  <ImageIcon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="text-base font-bold text-foreground">
                  Pilih Foto Wajah dari Galeri
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  Format JPG, PNG, atau WEBP maks 5MB
                </p>
              </div>

              <button
                type="button"
                className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:bg-brand-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
                onClick={onOpenGuidelines}
                aria-label="Panduan Kualitas Foto"
                title="Panduan Kualitas Foto"
              >
                <Info className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            className="hidden"
          />

          {isFreeTierOutOfCredits && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-gold-line bg-gold-soft px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2 text-xs text-foreground">
                <Coins className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="tabular-nums">
                  Butuh <strong>{faceCost} Credits</strong> untuk analisis wajah (Saldo kamu:{' '}
                  <strong>{currentCoins} Credits</strong>).
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<Trophy className="h-3 w-3" aria-hidden="true" />}
                  to="/missions"
                >
                  Misi
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  iconLeft={<Crown className="h-3 w-3" aria-hidden="true" />}
                  to="/paket"
                >
                  Upgrade
                </Button>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            block
            iconLeft={<Sparkles className="h-4.5 w-4.5" aria-hidden="true" />}
            onClick={onStartFlow}
            disabled={!imageBase64}
          >
            Analisis Sekarang
          </Button>

          <div className="flex flex-col items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2.5 text-center sm:flex-row sm:text-left">
            <Badge variant="brand" size="sm" className="tabular-nums">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Biaya {faceCost} Credits AI</span>
            </Badge>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>Foto diproses privat &amp; hasil bersifat observasi edukasi mandiri</span>
            </p>
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-brand-soft text-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground sm:text-base">
                  Cara Kerja Analisis AI
                </h2>
                <p className="text-xs text-muted-foreground">
                  3 langkah mudah observasi kondisi kulitmu
                </p>
              </div>
            </div>
            <Badge variant="brand" size="sm" className="hidden sm:inline-flex">
              Privat &amp; Terenkripsi
            </Badge>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
                1
              </div>
              <div>
                <strong className="block text-sm font-bold text-foreground">
                  Unggah Foto Selfie
                </strong>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Ambil foto wajah menghadap depan di pencahayaan merata tanpa riasan tebal.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
                2
              </div>
              <div>
                <strong className="block text-sm font-bold text-foreground">
                  Observasi 3 Zona Wajah
                </strong>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  AI memetakan kelembapan, sebum, tekstur pori, dan kemerahan secara privat. Foto
                  disimpan terenkripsi dan dapat dihapus kapan saja di Pusat Privasi.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
                3
              </div>
              <div>
                <strong className="block text-sm font-bold text-foreground">
                  Skor &amp; Rencana Rutinitas
                </strong>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Dapatkan skor kondisi kulit serta arahan bahan aktif skincare yang selaras dengan
                  profil kulitmu.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="hidden lg:block">
        <FaceGuidelinesPanel passport={passport} />
      </div>
    </div>
  )
}
