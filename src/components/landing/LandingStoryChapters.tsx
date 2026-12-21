// src/components/landing/LandingStoryChapters.tsx
// Seksi cerita 2-5 Landing Page — Pure Tailwind CSS v4 (Invarian 13/19/23).

import {
  Camera, CheckCircle2, Clock, Flower2, Heart, Layers, Lock,
  Moon, Scan, ShoppingBag, Smile, Sparkles, Sun, Trash2,
} from 'lucide-react'
import { Alert, Badge, Card } from '@/components/ui'
import { MORNING_STEPS, PROBLEM_CARDS, type ProblemCardData } from './landingData'
import { cn } from '@/lib/utils'

function renderProblemIcon(name: ProblemCardData['iconName'], toneClass: string) {
  if (name === 'bag') return <ShoppingBag className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
  if (name === 'layers') return <Layers className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
  return <Heart className={cn('h-5 w-5', toneClass)} aria-hidden="true" />
}

export function LandingStoryChapters() {
  return (
    <>
      {/* 2. THE RELATABLE MOMENT */}
      <section className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="rose" icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}>
              Masalah Sehari-hari
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Pernah Mengalami Kebingungan Ini Saat Merawat Kulit?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Sering kali kulit bukan rewel tanpa sebab—kita hanya kekurangan konteks yang jujur
              sebelum memakai atau membeli produk baru.
            </p>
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

      {/* 2.5 THE 3 SUPERPOWERS */}
      <section className="border-y border-border/60 bg-muted/45 py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
              Tiga Fitur Utama Skincluv
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Tiga Langkah Praktis di Satu Aplikasi Ringan
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Dirancang untuk dipakai harian sebelum merawat wajah atau sebelum checkout di toko,
              dengan bahasa sederhana tanpa istilah teknis yang membingungkan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="flex flex-col gap-3">
              <div className="flex min-h-[112px] flex-col justify-center gap-2 rounded-xl border border-border/70 bg-muted/50 p-3.5">
                <div className="inline-flex items-center gap-2 rounded-lg border border-brand-line bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand-foreground">
                  <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Pemetaan 3 Zona Wajah</span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-lg border border-success/25 bg-success-soft px-3 py-1.5 text-xs font-bold text-brand-foreground tabular-nums">
                  <Smile className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Skor 78 • Hidrasi Perlu Dijaga</span>
                </div>
              </div>
              <Badge variant="gold" size="sm" icon={<Sun className="h-3 w-3" aria-hidden="true" />} className="self-start">
                Pagi / Rutin
              </Badge>
              <h3 className="text-base font-bold text-foreground">AI Skin Assessment</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Unggah satu foto natural dekat cahaya alami. Sistem memvalidasi kelayakan foto (0 AI
                Credits jika gagal) lalu memetakan Dahi, Pipi/T-Zone, dan Dagu secara terstruktur.
              </p>
            </Card>

            <Card className="flex flex-col gap-3">
              <div className="flex min-h-[112px] flex-col justify-center gap-2 rounded-xl border border-border/70 bg-muted/50 p-3.5">
                <div className="inline-flex items-center gap-2 rounded-lg border border-success/25 bg-success-soft px-3 py-1.5 text-xs font-bold text-brand-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Niacinamide: Sesuai Profil</span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-lg border border-gold-line bg-gold-soft px-3 py-1.5 text-xs font-bold text-gold">
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Retinol + AHA: Pisahkan Waktu Pakai</span>
                </div>
              </div>
              <Badge variant="brand" size="sm" icon={<Scan className="h-3 w-3" aria-hidden="true" />} className="self-start">
                Sebelum Beli
              </Badge>
              <h3 className="text-base font-bold text-foreground">Analisis Komposisi</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Foto tabel komposisi (INCI) di kemasan atau tempel daftar bahannya. Lihat skor
                kesesuaian formula, potensi komedogenik, serta peringatan bahan berisiko bagi profil
                kulitmu.
              </p>
            </Card>

            <Card className="flex flex-col gap-3">
              <div className="flex min-h-[112px] flex-col justify-center gap-2 rounded-xl border border-border/70 bg-muted/50 p-3.5">
                <div className="ml-auto max-w-[90%] rounded-xl rounded-br-sm bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                  Toner dulu atau serum dulu malam ini?
                </div>
                <div className="mr-auto max-w-[95%] rounded-xl rounded-bl-sm border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground">
                  <span className="inline-flex items-center gap-1">
                    Pakai toner menghidrasi dulu ya, tunggu meresap sebentar baru lanjutkan serumnya.
                    <Flower2 className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                  </span>
                </div>
              </div>
              <Badge variant="purple" size="sm" icon={<Moon className="h-3 w-3" aria-hidden="true" />} className="self-start">
                Konsultasi AI
              </Badge>
              <h3 className="text-base font-bold text-foreground">Skinsistant AI</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Tanyakan urutan pemakaian produk atau pertimbangan bahan aktif kapan saja. Konteks
                riwayat scan hanya dibaca jika Anda mengaktifkan izin privasi.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 3. BABAK 1: PAGI */}
      <section className="relative overflow-hidden border-b border-border/60 bg-muted/30 py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
            <Badge variant="gold" icon={<Sun className="h-3.5 w-3.5" aria-hidden="true" />}>
              Langkah 1 • Pemetaan Rutin
            </Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Mulai dari 3 Kebiasaan Pagi yang Terukur
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Alih-alih menumpuk banyak produk baru sekaligus, gunakan observasi berkala agar
              perubahan kulit terbaca lebih jernih.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {MORNING_STEPS.map((step) => (
              <Card key={step.num} className="space-y-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-sm font-extrabold text-gold tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </Card>
            ))}
          </div>

          <Alert
            variant="info"
            icon={<Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />}
            className="mx-auto mt-8 max-w-3xl text-center"
          >
            <p className="m-0 font-semibold">
              <strong>Komitmen Skincluv:</strong> Skor 0–100 dan grafik tren 28 hari kami hadir
              sebagai panduan perawatan, bukan alat penentu benar-salah. Selisih di bawah 5 poin
              atau rentang kurang dari 7 hari selalu kami tandai sebagai variasi cahaya dan sudut
              foto yang wajar.
            </p>
          </Alert>
        </div>
      </section>

      {/* 4. BABAK 2: SIANG */}
      <section className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="order-2 overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:order-1">
              <img
                src="/images/skincare-routine-warmth.webp"
                alt="Botol skincare di meja rias yang hangat"
                className="aspect-[4/3] w-full object-cover"
                width={560} height={420} loading="lazy" decoding="async"
              />
            </div>

            <div className="order-1 space-y-4 lg:order-2">
              <Badge variant="brand" icon={<ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />}>
                Langkah 2 • Sebelum Belanja
              </Badge>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Ragu di Depan Rak Toko atau Keranjang Belanja?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Promo sedang ramai, botolnya menarik, dan semua orang membicarakannya. Sebelum
                menekan tombol bayar, sempatkan cek:{' '}
                <em className="text-foreground">&ldquo;Cocokkah formulanya dengan profil kulitku sekarang?&rdquo;</em>
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Gunakan Analisis Komposisi lewat foto kemasan atau salinan daftar INCI. Sistem
                memeriksa kecocokan bahan, peringatan iritasi kulit sensitif, dan kombinasi bahan aktif:
              </p>
              <div className="rounded-2xl border border-brand-line bg-brand-soft/60 p-4 text-sm leading-relaxed text-foreground">
                <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                  <Heart className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                  <span>Skinsistant AI</span>
                </div>
                <p className="m-0">
                  &ldquo;Formula pelembap ini ringan untuk kulit berminyak. Namun karena serum
                  malammu sudah memakai eksfoliator kuat, sebaiknya pisahkan jadwal pemakaian agar
                  skin barrier tetap nyaman.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BABAK 3: MALAM */}
      <section className="relative overflow-hidden bg-foreground py-14 text-primary-foreground sm:py-18 lg:py-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Moon className="absolute right-[8%] top-12 hidden h-9 w-9 text-purple-soft/35 lg:block" />
          <Sparkles className="absolute left-[10%] bottom-12 hidden h-5 w-5 text-brand-line/40 lg:block" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="space-y-4">
              <Badge variant="purple" icon={<Moon className="h-3.5 w-3.5" aria-hidden="true" />} className="border-primary-foreground/20 bg-card/95">
                Langkah 3 • Ruang Konsultasi Pribadi
              </Badge>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-primary-foreground sm:text-3xl">
                Tanya Jawab Rutinitas Tanpa Bingung Sendiri
              </h2>
              <p className="text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
                Sepulang beraktivitas, wajar muncul pertanyaan sederhana:{' '}
                <em>&ldquo;Kenapa pipiku terasa kering setelah seharian di ruangan ber-AC, ya?&rdquo;</em>
              </p>
              <p className="text-sm leading-relaxed text-primary-foreground/75">
                Skinsistant AI merangkum jawaban edukatif berdasarkan profil kulit Anda beserta
                aturan interaksi bahan dari basis data Skincluv—bukan sekadar tebakan acak.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2 text-xs font-semibold text-primary-foreground/80">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-brand-line" aria-hidden="true" />
                  <span>Kendali Izin Memori (UU PDP)</span>
                </span>
                <span className="text-primary-foreground/35" aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="h-3.5 w-3.5 text-destructive/80" aria-hidden="true" />
                  <span>Hapus Riwayat Kapan Saja</span>
                </span>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-primary-foreground/15 bg-card/10 p-5 backdrop-blur-sm">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm font-medium text-primary-foreground">
                &ldquo;Hari ini seharian di ruang ber-AC, pipiku terasa agak ketarik dan kering…&rdquo;
              </div>
              <div className="mr-auto max-w-[92%] rounded-2xl rounded-bl-sm border border-primary-foreground/15 bg-card/95 px-4 py-3 text-sm leading-relaxed text-foreground">
                <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Heart className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                  <span>Skinsistant AI</span>
                </div>
                <p className="m-0">
                  &ldquo;Jika kulit terasa kering setelah terpapar AC, malam ini cukup fokus ke
                  pembersih lembut tanpa bilas berulang, pelembap berfokus hidrasi, dan tunda dulu
                  bahan aktif yang berisiko membuat kulit kering. Besok pagi jangan lupa sunscreen ya.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
