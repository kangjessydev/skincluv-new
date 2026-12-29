// src/components/landing/LandingHeroSection.tsx
// Compact PLG Hero directing visitors straight to the 2-tab compliance workbench at `/`.

import { ArrowDown, FlaskConical, ShieldCheck, Sparkles } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { COMPLIANCE_DISCLAIMER_TEXT } from '@/utils/complianceDisclaimer'

interface LandingHeroSectionProps {
  isLoggedIn: boolean
}

export function LandingHeroSection({ isLoggedIn }: LandingHeroSectionProps) {
  return (
    <section className="border-b border-border/60 bg-gradient-to-b from-brand-soft/65 via-background to-background pt-5 pb-4 sm:pt-10 sm:pb-7">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <div className="flex flex-col items-center space-y-3 sm:space-y-4">
          <Badge
            variant="brand"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            className="max-w-full whitespace-normal px-3 py-1 text-center leading-snug"
          >
            Skincluv • Asisten Jualan &amp; Konten Beauty
          </Badge>

          <h1 className="max-w-3xl font-display text-2xl font-extrabold leading-[1.16] tracking-tight text-foreground sm:text-4xl">
            Cek Skrip Aman Tayang &amp; Bahan Skincare Sebelum Posting.
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Bantu kreator, affiliate, dan brand skincare cek cepat naskah LIVE, caption, serta
            daftar bahan agar terhindar dari pelanggaran BPOM, TikTok Shop, Shopee, dan klaim halal.
          </p>

          <div className="flex w-full flex-col justify-center gap-2 pt-0.5 sm:w-auto sm:flex-row sm:gap-2.5">
            <Button
              variant="primary"
              size="md"
              stackMobile
              href="#alat-gratis"
              iconLeft={<ArrowDown className="h-4 w-4" aria-hidden="true" />}
            >
              Mulai Cek Gratis Sekarang
            </Button>
            {isLoggedIn ? (
              <Button variant="outline" size="md" stackMobile to="/dashboard">
                Buka Ruang Kerja
              </Button>
            ) : (
              <Button variant="outline" size="md" stackMobile to="/login">
                Masuk Gratis
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Cek Cepat Aturan BPOM, TikTok &amp; Shopee</span>
            </span>
            <span className="hidden text-border sm:inline" aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Gratis 3x/Hari Tanpa Login</span>
            </span>
          </div>

          <p className="hidden max-w-2xl text-[11px] leading-relaxed text-muted-foreground sm:block">
            {COMPLIANCE_DISCLAIMER_TEXT}
          </p>
        </div>
      </div>
    </section>
  )
}
