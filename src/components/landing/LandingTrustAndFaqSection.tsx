// src/components/landing/LandingTrustAndFaqSection.tsx
// Skenario pemakaian, prinsip privasi, FAQ, & CTA penutup Skincluv Sintesis.

import { ArrowUp, CheckCircle2, ChevronDown, HelpCircle, Lock, ShieldCheck } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import { COMPLIANCE_DISCLAIMER_TEXT } from '@/utils/complianceDisclaimer'
import { LANDING_FAQS, SCENARIO_CARDS } from './landingData'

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
      <section className="border-t border-border/60 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl space-y-2.5 text-center">
            <Badge variant="brand" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
              Skenario Pemakaian
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Dipakai di 3 Momen Kritis Promosi Skincare
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {SCENARIO_CARDS.map((item) => (
              <Card key={item.title} className="flex flex-col justify-between gap-4">
                <p className="text-sm leading-relaxed text-foreground/90">{item.quote}</p>
                <div className="flex items-center gap-3 border-t border-border/80 pt-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand-foreground tabular-nums">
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

      <section className="border-y border-border/60 bg-muted/45 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl space-y-2.5 text-center">
            <Badge variant="brand" icon={<HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
              Pertanyaan Umum
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Transparansi Cara Kerja &amp; Batasan
            </h2>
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
                    <div id={bodyId} className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                      <p className="m-0">{faq.a}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </Card>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Card className="space-y-4 p-6 text-center shadow-sm sm:p-10">
            <Badge variant="brand" icon={<Lock className="h-3.5 w-3.5" aria-hidden="true" />}>
              Cek Dulu Sebelum Tayang
            </Badge>
            <h2 className="mx-auto max-w-2xl font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Lindungi Toko &amp; Akun Kreator dari Klaim Berisiko
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground">
              Coba cek gratis 3x/hari tanpa login sekarang. Kalau timmu sering posting atau butuh
              Link Konsultasi Toko, lihat paket Skincluv Comply dan Brand Suite.
            </p>
            <div className="flex flex-col justify-center gap-3 pt-1 sm:flex-row">
              <Button
                variant="primary"
                size="lg"
                stackMobile
                href="#alat-gratis"
                iconLeft={<ArrowUp className="h-4 w-4" aria-hidden="true" />}
              >
                Kembali ke Alat Gratis
              </Button>
              <Button variant="secondary" size="lg" stackMobile to={isLoggedIn ? '/dashboard' : '/paket'}>
                {isLoggedIn ? 'Buka Ruang Kerja' : 'Lihat Pilihan Paket'}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Tanpa Login Wajib</span>
              </span>
              <span className="text-border" aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Masuk Cepat Pakai Kode Email</span>
              </span>
              <span className="text-border" aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Privasi Data Terjaga</span>
              </span>
            </div>
            <p className="mx-auto max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
              {COMPLIANCE_DISCLAIMER_TEXT}
            </p>
          </Card>
        </div>
      </section>
    </>
  )
}
