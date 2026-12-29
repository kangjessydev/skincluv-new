import { useNavigate } from 'react-router-dom'
import { ArrowRight, RefreshCw, ShieldCheck, Sparkles, Store } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { formatTierDisplayName, useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { AppPricingView } from '@/components/billing/AppPricingView'
import { PricingComingSoonState } from '@/components/billing/PricingComingSoonState'
import { PricingTierCard } from '@/components/billing/PricingTierCard'
import { Alert, Badge, Button, Card, SkeletonCard } from '@/components/ui'

export default function PricingPage() {
  const navigate = useNavigate()
  const { user, subscription } = useAuthStore()
  const isLoggedIn = Boolean(user)
  const { tiers, loading, error, refetch } = useSubscriptionTiers({ paidOnly: isLoggedIn })

  const handleSelectPlan = (planSlug: string) => {
    if (isLoggedIn) {
      navigate(`/checkout?plan=${encodeURIComponent(planSlug)}`)
      return
    }
    if (planSlug === 'free') {
      navigate('/register')
    } else {
      navigate(`/register?plan=${encodeURIComponent(planSlug)}`)
    }
  }

  if (isLoggedIn) {
    return (
      <AppPricingView
        subscription={subscription}
        tiers={tiers}
        loading={loading}
        error={error}
        onRefetch={() => void refetch()}
        onSelectPlan={handleSelectPlan}
      />
    )
  }

  return (
    <div className="bg-background py-10 sm:py-14 lg:py-16">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
          <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Paket Skincluv
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Cek Skrip Aman &amp; Link Konsultasi Toko Tanpa Ribet
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Sekali bayar untuk 30 hari. Tanpa potong otomatis, dan setiap promo selalu mencantumkan
            tanggal berakhir yang jelas.
          </p>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <SkeletonCard height={380} />
            <SkeletonCard height={380} />
            <SkeletonCard height={380} />
          </div>
        ) : error ? (
          <Alert variant="danger" title="Gagal memuat informasi paket" className="mx-auto max-w-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => void refetch()}
              >
                Coba Lagi
              </Button>
            </div>
          </Alert>
        ) : tiers.filter((t) => t.slug !== 'free').length === 0 ? (
          <PricingComingSoonState />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {tiers.map((tier) => {
              const isTierFree = tier.slug === 'free'
              const isTierBrandSuite = tier.slug === 'brand_suite_monthly'
              const priceText = `Rp ${tier.price_idr.toLocaleString('id-ID')}`

              return (
                <PricingTierCard
                  key={tier.slug}
                  tier={tier}
                  variant="public"
                  actionSlot={
                    <Button
                      variant={isTierBrandSuite ? 'primary' : 'secondary'}
                      size="md"
                      block
                      iconLeft={
                        isTierBrandSuite ? (
                          <Store className="h-4 w-4" aria-hidden="true" />
                        ) : undefined
                      }
                      iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => handleSelectPlan(tier.slug)}
                      className="tabular-nums"
                    >
                      {isTierFree
                        ? 'Mulai Gratis Sekarang'
                        : `Pilih ${formatTierDisplayName(tier.slug, tier.name)} (${priceText})`}
                    </Button>
                  }
                />
              )
            })}
          </div>
        )}

        <Card className="mx-auto mt-8 max-w-3xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-foreground">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Pembayaran Aman &amp; Tanpa Biaya Tersembunyi
              </h2>
              <p className="text-xs text-muted-foreground">
                Transparan, praktis, dan tidak pernah memotong saldo otomatis
              </p>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-foreground">
                Q: Metode pembayaran apa saja yang tersedia?
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Pembayaran diproses aman lewat <strong>Tripay</strong>. Untuk paket di bawah{' '}
                <strong className="text-foreground">Rp 50.000</strong>, kamu bisa langsung bayar
                pakai <strong className="text-foreground">QRIS &amp; e-wallet</strong> tanpa biaya
                tambahan. Transfer Virtual Account &amp; minimarket tersedia untuk transaksi ≥ Rp
                50.000.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-foreground">
                Q: Apakah saldo terpotong otomatis tiap bulan?
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Tidak pernah.</strong> Semua paket berlaku{' '}
                <strong className="text-foreground">sekali bayar untuk 30 hari</strong>. Saat masa
                aktif habis, akun kembali ke kuota gratis dan Link Konsultasi Toko berhenti tayang
                sampai kamu perpanjang sendiri.
              </p>
            </div>
          </div>

          <Alert variant="success" compact>
            <strong>Catatan:</strong> Alat bantu pengecekan edukatif berbasis referensi regulasi
            (UU Kesehatan No. 17/2023, Kepmenkes No. HK.01.07/MENKES/951/2026, PerBPOM No. 3/2022,
            PerBPOM No. 18/2024, dan PerBPOM No. 25/2025), bukan nasihat hukum resmi maupun jaminan
            mutlak bebas penalti platform.
          </Alert>
        </Card>
      </section>
    </div>
  )
}
