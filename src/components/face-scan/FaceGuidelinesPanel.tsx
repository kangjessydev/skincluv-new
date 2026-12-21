// src/components/face-scan/FaceGuidelinesPanel.tsx
// Shared Passport Skin Profile + 3 Photo Quality Guidelines card (Desktop & Mobile BottomSheet).

import { User } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'

export interface FaceGuidelinesPanelProps {
  passport: SkinPassportInfo
}

export function FaceGuidelinesPanel({ passport }: FaceGuidelinesPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card variant="tinted" className="flex flex-col gap-3.5">
        <Badge
          variant="brand"
          size="sm"
          className="w-fit"
          icon={<User className="h-3 w-3" aria-hidden="true" />}
        >
          Profil Kulit Terdaftar
        </Badge>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs sm:text-sm">
          <dt className="font-medium text-muted-foreground">Tipe Kulit</dt>
          <dd className="font-bold text-foreground text-right">{passport.userSkinTypeLabel}</dd>

          <dt className="font-medium text-muted-foreground">Pantangan</dt>
          <dd className="font-bold text-foreground text-right">{passport.userSensitivities}</dd>

          <dt className="font-medium text-muted-foreground">Target</dt>
          <dd className="font-bold text-foreground text-right">{passport.userTargetFormula}</dd>
        </dl>

        <div className="rounded-xl border border-brand-line/70 bg-card/85 p-3">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-brand-foreground">
            Fokus Perhatian
          </span>
          <p className="mt-1 text-xs leading-relaxed text-foreground sm:text-sm">
            {passport.userConcernsText}
          </p>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-sm font-bold text-foreground sm:text-base">3 Panduan Kualitas Foto</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pedoman praktis untuk hasil observasi AI yang akurat tanpa filter
          </p>
        </div>

        <div className="divide-y divide-border/70">
          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              1
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Cahaya Alami Merata
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pencahayaan terang dari depan membantu AI membaca tekstur pori secara akurat.
                Hindari backlight.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              2
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Wajah Bersih Tanpa Riasan
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Ambil foto setelah mencuci muka agar kondisi skin barrier dan sebum alami terbaca
                objektif.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-soft text-xs font-extrabold text-destructive">
              3
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Jarak Tegak Lurus ~30 cm
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pastikan dahi, kedua pipi, hidung, dan dagu berada tepat di bingkai tanpa terhalang
                rambut.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
