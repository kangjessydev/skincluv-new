// src/components/landing/LandingTrustAndFaqSection.tsx
// Seksi 6-9 Landing Page — Pure Tailwind CSS v4 (Scenario Cards, Trust Bento, FAQ Accordion, CTA akhir).

import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Heart,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { LANDING_FAQS, SCENARIO_CARDS } from './landingData'
import { cn } from '@/lib/utils'

interface LandingTrustAndFaqSectionProps {
  isLoggedIn: boolean
  openFaq: number | null
  onToggleFaq: (idx: number) => void
}

export function LandingTrustAndFaqSection({
  isLoggedIn,
  openFaq,
  onToggleFaq,
}: LandingTrustAndFaqSectionProps) {
  return (
    <>
      {/* 6. SKENARIO PENGGUNAAN NYATA (PENGGANTI TESTIMONI FIKTIF) */}
      <section className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="rose" icon={<Heart className="h-3.5 w-3.5" aria-hidden="true" />}>
              Cocok untuk Berbagai Situasi
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Dirancang untuk 3 Momen Paling Sering Terjadi
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Ilustrasi bagaimana Skincluv membantu keputusan perawatan kulit harian Anda secara
              lebih tenang dan terencana.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {SCENARIO_CARDS.map((item) => (
              <Card key={item.title} className="flex flex-col justify-between gap-5">
                <p className="text-sm leading-relaxed text-foreground/90">{item.quote}</p>
                <div className="flex items-center gap-3 border-t border-border/80 pt-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand-foreground tabular-nums">
                    {item.initial}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground">{item.role}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. RUANG AMAN & BATAS EDUKASI */}
      <section className="border-y border-border/60 bg-muted/45 py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="brand" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
              Privasi &amp; Batas Layanan
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Prinsip Keamanan &amp; Keterbukaan Skincluv
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Setiap foto wajah dan riwayat komposisi Anda dikelola dengan kontrol privasi
              eksplisit serta batasan layanan yang jujur.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">Privasi Dilindungi UU PDP</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Foto wajah dan catatan kulit Anda diproses sesuai prinsip UU PDP No. 27/2022. Anda
                dapat mengatur izin penggunaan konteks untuk AI langsung di Pusat Privasi.
              </p>
            </Card>

            <Card className="space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-soft text-destructive">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">Hak Dihapus Sekali Klik</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Anda memegang kendali atas jejak akun (<em>Right to be Forgotten</em>). Foto wajah,
                riwayat scan, dan memori chat dapat dihapus permanen kapan saja.
              </p>
            </Card>

            <Card className="space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">
                Pendamping Edukasi, Bukan Dokter
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Skincluv menyajikan pemetaan visual kosmetik dan edukasi bahan aktif. Layanan ini
                bukan alat kesehatan dan bukan pengganti konsultasi dokter spesialis kulit
                (Sp.DVE/Sp.KK).
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 8. TANYA JAWAB UMUM */}
      <section className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="brand" icon={<HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
              Pertanyaan Umum
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Hal yang Sering Ditanyakan Sebelum Mencoba
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Jawaban singkat dan apa adanya tentang privasi, cara pakai, dan batasan layanan kami.
            </p>
          </div>

          <Card padding="none" className="divide-y divide-border overflow-hidden">
            {LANDING_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx
              const bodyId = `landing-faq-body-${idx}`
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => onToggleFaq(idx)}
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-foreground transition-colors duration-150 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:text-base"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 text-muted-foreground transition-transform duration-150',
                        isOpen && 'rotate-180'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={bodyId}
                      className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground animate-in fade-in duration-150"
                    >
                      <p className="m-0">{faq.a}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </Card>
        </div>
      </section>

      {/* 9. SECTION PENUTUP */}
      <section className="relative overflow-hidden border-t border-border/60 bg-gradient-to-b from-brand-soft/60 to-background py-14 sm:py-18 lg:py-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <svg
            width="72"
            height="46"
            viewBox="0 0 64 42"
            fill="none"
            className="absolute left-[6%] top-12 hidden text-destructive/15 lg:block"
          >
            <path
              d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
              fill="currentColor"
            />
          </svg>
          <svg
            width="64"
            height="40"
            viewBox="0 0 64 42"
            fill="none"
            className="absolute bottom-12 right-[6%] hidden text-brand-line/70 lg:block"
          >
            <path
              d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
              fill="currentColor"
            />
          </svg>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Card className="p-7 text-center shadow-sm sm:p-10">
            <Badge variant="rose" icon={<Heart className="h-3.5 w-3.5" aria-hidden="true" />} className="mb-4">
              Siap Merawat Lebih Terarah
            </Badge>
            <h2 className="mx-auto max-w-2xl font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Kenali Kondisi Kulitmu Hari Ini, Pantau Pelan-pelan Selama 28 Hari
            </h2>
            <p className="mx-auto mb-7 mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Siklus regenerasi alami kulit berlangsung sekitar 28 hari. Mulai langkah pertamamu
              dengan pemetaan yang tenang dan daftar komposisi yang lebih jelas.
            </p>

            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              {isLoggedIn ? (
                <Button
                  variant="primary"
                  size="lg"
                  stackMobile
                  to="/dashboard"
                  iconLeft={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
                  iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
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
                  iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Mulai Skin Assessment Gratis
                </Button>
              )}
              <Button variant="secondary" size="lg" stackMobile to="/paket">
                Lihat Paket Akses
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Gratis Pendaftaran</span>
              </span>
              <span className="text-border" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Tanpa Kartu Kredit</span>
              </span>
              <span className="text-border" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Kendali Privasi UU PDP</span>
              </span>
            </div>
          </Card>
        </div>
      </section>
    </>
  )
}
