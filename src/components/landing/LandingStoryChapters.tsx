// src/components/landing/LandingStoryChapters.tsx
// Ringkasan masalah & alur kerja Skincluv Sintesis (ADR 005 — bebas klaim Scan Wajah beku).

import { CheckCircle2, Clock, FlaskConical, Heart, Layers, ShieldCheck, ShoppingBag, Sparkles, Wand2 } from 'lucide-react'
import { Alert, Badge, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import { PROBLEM_CARDS, WORKFLOW_STEPS, type ProblemCardData } from './landingData'

function renderProblemIcon(name: ProblemCardData['iconName'], toneClass: string) {
  if (name === 'bag') return <ShoppingBag className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
  if (name === 'layers') return <Layers className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
  return <Heart className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
}

export function LandingStoryChapters() {
  return (
    <>
      <section className="border-t border-border/60 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl space-y-2.5 text-center">
            <Badge variant="rose" icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}>
              Risiko Nyata Seller &amp; Kreator
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Cegah Pelanggaran Mahal Sebelum Klik Tayang
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {PROBLEM_CARDS.map((card) => (
              <div
                key={card.quote}
                className={cn(
                  'flex flex-col gap-3 rounded-2xl border p-6 transition-shadow duration-150 hover:shadow-sm',
                  card.surfaceClass
                )}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-card shadow-xs">
                  {renderProblemIcon(card.iconName, card.iconToneClass)}
                </div>
                <h3 className="text-base font-bold leading-snug text-foreground">{card.quote}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-muted/45 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl space-y-2.5 text-center">
            <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
              Cek Cepat, Jualan Lebih Tenang
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Cek Otomatis Dulu, Rapikan Kalimat dalam Sekali Klik
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">Cek Skrip Aman Tayang</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Sorotan Merah (Risiko Tinggi) &amp; Kuning (Perlu Perhatian) untuk mendeteksi klaim
                berlebihan BPOM, pelanggaran LIVE TikTok &amp; Shopee, dan klaim halal BPJPH.
              </p>
            </Card>
            <Card className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">Cek Bentrok Bahan &amp; Batas BPOM</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Cari nama produk skincare atau tempel daftar bahan kemasan untuk cek kombinasi bahan
                aktif yang rawan iritasi serta batas kadar aman sesuai aturan BPOM terbaru.
              </p>
            </Card>
            <Card className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <Wand2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-foreground">Tulis Ulang Aman (AI)</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Malas revisi manual? Masuk gratis pakai kode email (kuota 3x/bulan) untuk bantu
                merapikan naskah jualanmu biar tetap menarik tapi lebih aman saat tayang.
              </p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl space-y-2.5 text-center">
            <Badge variant="gold" icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}>
              3 Langkah Ringkas
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Cek Sat-Set Langsung dari HP Tanpa Instal Aplikasi
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((step) => (
              <Card key={step.num} className="space-y-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-sm font-extrabold text-gold tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </Card>
            ))}
          </div>

          <Alert variant="info" className="mx-auto mt-8 max-w-3xl text-center">
            <p className="m-0 text-xs font-semibold sm:text-sm">
              Cukup tempel teks skrip atau daftar bahan — Skincluv tidak meminta foto wajah maupun
              akses kameramu.
            </p>
          </Alert>
        </div>
      </section>
    </>
  )
}
