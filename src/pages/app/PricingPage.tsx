import { useNavigate } from 'react-router-dom'
import { ArrowRight, Crown, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { AppPricingView } from '@/components/billing/AppPricingView'
import { PricingTierCard } from '@/components/billing/PricingTierCard'
import { Alert, Badge, Button, Card, SkeletonCard } from '@/components/ui'

export default function PricingPage() {
  const navigate = useNavigate()
  const { user, subscription, coinBalance } = useAuthStore()
  const isLoggedIn = Boolean(user)
  const { tiers, loading, error, refetch } = useSubscriptionTiers({ paidOnly: isLoggedIn })

  useScrollReveal({ depKey: tiers.length })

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
        coinBalanceValue={coinBalance?.balance ?? 0}
        tiers={tiers}
        loading={loading}
        error={error}
        onRefetch={() => void refetch()}
        onSelectPlan={handleSelectPlan}
      />
    )
  }

  return (
    <div className="cluv-page cluv-surface-public">
      <section className="cluv-section">
        <div className="cluv-container">
          <header className="cluv-section-header cluv-reveal">
            <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} className="mb-3">
              Pilihan Paket Sahabat
            </Badge>
            <h1 className="cluv-title-hero">Pilih Cara Nyamanmu Merawat Diri</h1>
            <p className="cluv-lead cluv-mt-3">
              Sekali bayar untuk 30 hari penuh ketenangan. Tanpa perpanjangan otomatis diam-diam,
              tanpa jebakan kartu kredit.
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
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {tiers.map((tier) => {
                const isTierFree = tier.slug === 'free'
                const isTierPro = tier.slug === 'premium' || tier.slug === 'pro'
                const priceText = `Rp ${tier.price_idr.toLocaleString('id-ID')}`

                return (
                  <PricingTierCard
                    key={tier.slug}
                    tier={tier}
                    variant="public"
                    actionSlot={
                      <Button
                        variant={isTierPro ? 'primary' : 'secondary'}
                        size="md"
                        block
                        iconLeft={isTierPro ? <Crown className="h-4 w-4" aria-hidden="true" /> : undefined}
                        iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => handleSelectPlan(tier.slug)}
                        className="tabular-nums"
                      >
                        {isTierFree
                          ? 'Mulai Gratis Sekarang'
                          : isTierPro
                            ? `Pilih PRO (${priceText})`
                            : `Beli GLOW (${priceText})`}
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
                  Transaksi Tenang, Transparan, &amp; Tanpa Jebakan
                </h2>
                <p className="text-xs text-muted-foreground">
                  Komitmen privasi dan etika pembayaran resmi Skincluv
                </p>
              </div>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-foreground">
                  Q: Apakah saldo saya akan terpotong otomatis tiap bulan?
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Sama sekali tidak.</strong> Skincluv memakai sistem{' '}
                  <strong className="text-foreground">Paket Akses Prabayar sekali bayar</strong> melalui payment
                  gateway resmi Tripay (QRIS / Virtual Account / Alfamart / Indomaret). Kami tidak menyimpan
                  rekening atau kartu kreditmu, sehingga tidak ada tagihan berulang diam-diam.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-foreground">
                  Q: Kalau 30 hari berakhir, bagaimana dengan akun dan data saya?
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Tenang, tidak ada yang hilang!</strong> Akunmu otomatis
                  kembali ke <strong className="text-foreground">Paket Gratis</strong> dan tetap bisa lanjut
                  pemindaian menggunakan AI Credits dari misi harian. Seluruh riwayat scan dan catatan profil
                  kulitmu tetap tersimpan aman sesuai kendali privasimu.
                </p>
              </div>
            </div>

            <Alert variant="success" compact>
              <strong>Pemberitahuan Layanan:</strong> Skincluv adalah perangkat lunak edukasi analitik
              kosmetik mandiri, bukan layanan kesehatan atau apotek. Hasil observasi adalah informasi perawatan
              kosmetik harian, bukan pengganti konsultasi dokter spesialis kulit (UU Kesehatan No. 17/2023).
            </Alert>
          </Card>
        </div>
      </section>
    </div>
  )
}
