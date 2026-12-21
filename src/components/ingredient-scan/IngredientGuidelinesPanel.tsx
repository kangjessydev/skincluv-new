// src/components/ingredient-scan/IngredientGuidelinesPanel.tsx
// Shared Passport Skin Profile + 3 Label Reading Principles panel (Desktop & Mobile BottomSheet).

import { User } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import type { SkinPassportInfo } from '@/utils/faceScanHelpers'

export interface IngredientGuidelinesPanelProps {
  passport: SkinPassportInfo
}

export function IngredientGuidelinesPanel({ passport }: IngredientGuidelinesPanelProps) {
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
          <dd className="text-right font-bold text-foreground">{passport.userSkinTypeLabel}</dd>

          <dt className="font-medium text-muted-foreground">Pantangan</dt>
          <dd className="text-right font-bold text-foreground">{passport.userSensitivities}</dd>

          <dt className="font-medium text-muted-foreground">Target</dt>
          <dd className="text-right font-bold text-foreground">{passport.userTargetFormula}</dd>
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
          <h3 className="text-sm font-bold text-foreground sm:text-base">3 Prinsip Membaca Label</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pedoman praktis saat memeriksa komposisi kosmetik dan skincare
          </p>
        </div>

        <div className="divide-y divide-border/70">
          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              1
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Aturan 5 Bahan Teratas
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Menyusun sekitar 70%–80% dari keseluruhan komposisi formula produk skincare.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              2
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Batas 1% Konsentrasi
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Di bawah 1% (pewarna, pengawet, pewangi) urutan penulisan pada kemasan boleh
                bervariasi.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 px-5 py-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-soft text-xs font-extrabold text-destructive">
              3
            </span>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Indeks Komedogenik (0–5)
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Skor 0–1 relatif ringan di pori, sedangkan skor 4–5 cenderung lebih mudah menyumbat
                pori.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
