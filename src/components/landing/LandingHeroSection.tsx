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
    <section className="border-b border-border/60 bg-gradient-to-b from-brand-soft/65 via-background to-background pt-8 pb-6 sm:pt-12 sm:pb-8">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <div className="flex flex-col items-center space-y-4">
          <Badge
            variant="brand"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            className="max-w-full whitespace-normal px-3 py-1 text-center leading-snug"
          >
            Skincluv Sintesis • Pre-Check Kepatuhan Beauty Indonesia
          </Badge>

          <h1 className="max-w-3xl font-display text-2xl font-extrabold leading-[1.16] tracking-tight text-foreground sm:text-4xl">
            Cek Skrip Anti-AHR &amp; Bentrok Bahan INCI Sebelum Tayang.
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Alat gratis tanpa login untuk kreator, seller, dan UMKM beauty Indonesia. Deteksi cepat
            overclaim PerBPOM 3/2022 &amp; 18/2024, batas bahan PerBPOM 25/2025, pelanggaran TikTok
            Shop AHR/CHR, serta klaim halal BPJPH.
          </p>

          <div className="flex w-full flex-col justify-center gap-2.5 pt-1 sm:w-auto sm:flex-row">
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
                Buka Workspace
              </Button>
            ) : (
              <Button variant="outline" size="md" stackMobile to="/login">
                Masuk OTP Email 6 Digit
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>116 Aturan Regulasi (Rp 0 AI)</span>
            </span>
            <span className="hidden text-border sm:inline" aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Gratis 3x/Hari Tanpa Login</span>
            </span>
          </div>

          <p className="max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
            {COMPLIANCE_DISCLAIMER_TEXT}
          </p>
        </div>
      </div>
    </section>
  )
}
