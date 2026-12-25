// src/components/landing/LandingHeroSection.tsx
// Hero section Landing Page Skincluv — Pure Tailwind CSS v4 (zero inline style, zero #hex).

import { Cloud, Gift, Heart, LayoutDashboard, ShieldCheck, Sparkles } from 'lucide-react'
import { Badge, Button } from '@/components/ui'

interface LandingHeroSectionProps {
  isLoggedIn: boolean
}

export function LandingHeroSection({ isLoggedIn }: LandingHeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-brand-soft/65 via-background to-background py-10 sm:py-16 lg:py-20">
      {/* Subtle Ambient Shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <svg
          width="76"
          height="48"
          viewBox="0 0 64 42"
          fill="none"
          className="absolute left-[6%] top-10 hidden text-brand-line/65 lg:block"
        >
          <path
            d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
            fill="currentColor"
          />
        </svg>
        <Sparkles className="absolute right-[12%] top-14 hidden h-5 w-5 text-gold/55 lg:block" />
        <svg
          width="84"
          height="54"
          viewBox="0 0 64 42"
          fill="none"
          className="absolute bottom-10 right-[5%] hidden text-gold-line/70 lg:block"
        >
          <path
            d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
            fill="currentColor"
          />
        </svg>
        <Heart className="absolute bottom-16 left-[42%] hidden h-4 w-4 text-destructive/40 lg:block" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <div className="space-y-5 lg:col-span-6">
            <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
              Teman Rapat Meja Riasmu
            </Badge>

            <h1 className="font-display text-3xl font-extrabold leading-[1.14] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Pahami Kebutuhan Kulitmu Sebelum Salah Pilih Skincare.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Satu foto wajah santai atau foto label komposisi produk sudah cukup. AI Skin Assessment
              dan Skinsistant AI membantumu membaca kondisi 3 zona wajah, mengecek kecocokan bahan,
              serta memantau tren 28 hari tanpa menebak-nebak.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
              {isLoggedIn ? (
                <Button
                  variant="primary"
                  size="lg"
                  stackMobile
                  to="/dashboard"
                  iconLeft={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
                >
                  Buka Dashboard Saya
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  stackMobile
                  to="/register"
                  iconLeft={<Heart className="h-4 w-4" aria-hidden="true" />}
                >
                  Mulai Skin Assessment Gratis
                </Button>
              )}
              <Button variant="secondary" size="lg" stackMobile to="/paket">
                Lihat Paket Akses
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs font-semibold text-muted-foreground sm:gap-x-3">
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                <span>Panduan Skor Jelas</span>
              </span>
              <span className="hidden text-border sm:inline" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Gift className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Cek Aturan Dasar Gratis</span>
              </span>
              <span className="hidden text-border sm:inline" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Kendali Privasi UU PDP</span>
              </span>
            </div>

            <p className="max-w-xl text-[11px] leading-relaxed text-muted-foreground">
              Alat bantu pre-check edukatif berbasis referensi regulasi, bukan nasihat hukum resmi
              maupun jaminan mutlak bebas penalti platform.
            </p>
          </div>

          {/* Visual Showcase Column */}
          <div className="relative mx-auto w-full max-w-md lg:col-span-6 lg:max-w-lg">
            <div className="relative">
              <div className="absolute -left-2 top-5 z-10 inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-card/95 px-3 py-1.5 text-xs font-bold text-foreground shadow-sm sm:-left-4">
                <Cloud className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Foto Natural</span>
              </div>
              <div className="absolute -right-2 top-10 z-10 inline-flex items-center gap-1.5 rounded-full border border-gold-line bg-card/95 px-3 py-1.5 text-xs font-bold text-foreground shadow-sm sm:-right-4">
                <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>Cek Komposisi</span>
              </div>

              <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
                <img
                  src="/images/notion-2d-girl.webp"
                  alt="Ilustrasi manis 2D cermin selfie santai ditemani stiker skincare"
                  className="aspect-square w-full object-cover"
                  width={600}
                  height={600}
                  fetchPriority="high"
                  decoding="async"
                />
              </div>

              <div className="relative z-10 -mt-10 mx-3 rounded-2xl border border-border bg-card/95 p-4 shadow-md backdrop-blur-sm sm:mx-6">
                <div className="mb-1 flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Skinsistant AI • Contoh Catatan
                  </span>
                </div>
                <p className="m-0 text-xs font-semibold leading-relaxed text-foreground sm:text-sm">
                  &ldquo;Skor area pipi hari ini stabil. Karena selisihnya baru 2 poin dari 5 hari
                  lalu, lanjutkan dulu pelembap lembut dan sunscreen tanpa menambah eksfoliator baru
                  ya.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
