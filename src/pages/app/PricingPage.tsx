// src/pages/app/PricingPage.tsx
// Public /paket showcase driven strictly by live subscription_tiers DB data (Invariants 15, 18, 19).

import { useNavigate } from 'react-router-dom'
import { ArrowRight, Crown, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { PricingTierCard } from '@/components/billing/PricingTierCard'
import { Alert, Badge, Button, SkeletonCard } from '@/components/ui'

export default function PricingPage() {
  const navigate = useNavigate()
  const { tiers, loading, error, refetch } = useSubscriptionTiers({ paidOnly: false })

  useScrollReveal({ depKey: tiers.length })

  const handleSelectPlan = (planSlug: string) => {
    if (planSlug === 'free') {
      navigate('/register')
    } else {
      navigate(`/register?plan=${encodeURIComponent(planSlug)}`)
    }
  }

  return (
    <div className="cluv-page cluv-surface-public">
      <section className="cluv-section">
        <div className="cluv-container">
          <header className="cluv-section-header cluv-reveal">
            <Badge variant="teal" icon={<Sparkles size={14} />} className="cluv-mb-3">
              Pilihan Paket Sahabat
            </Badge>
            <h1 className="cluv-title-hero">Pilih Cara Nyamanmu Merawat Diri</h1>
            <p className="cluv-lead cluv-mt-3">
              Sekali bayar untuk 30 hari penuh ketenangan. Tanpa perpanjangan otomatis diam-diam,
              tanpa jebakan kartu kredit.
            </p>
          </header>

          {loading ? (
            <div className="cluv-grid cols-3">
              <SkeletonCard height={380} />
              <SkeletonCard height={380} />
              <SkeletonCard height={380} />
            </div>
          ) : error ? (
            <Alert variant="danger" title="Gagal memuat informasi paket" className="cluv-max-w-md cluv-mx-auto">
              <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-flex-wrap cluv-gap-2">
                <span>{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RefreshCw size={14} />}
                  onClick={() => void refetch()}
                >
                  Coba Lagi
                </Button>
              </div>
            </Alert>
          ) : (
            <div className="cluv-grid cols-3 cluv-reveal-group">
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
                        iconLeft={isTierPro ? <Crown size={15} /> : undefined}
                        iconRight={<ArrowRight size={14} />}
                        onClick={() => handleSelectPlan(tier.slug)}
                        className="cluv-tabular-nums"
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

          <div className="cluv-card cluv-reveal cluv-mt-8 cluv-max-w-lg cluv-mx-auto">
            <div className="cluv-flex-row cluv-gap-3 cluv-mb-5">
              <div className="cluv-card-icon-wrap is-sm">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="cluv-title-card cluv-m-0">
                  Transaksi Tenang, Transparan, &amp; Tanpa Jebakan
                </h2>
                <p className="cluv-caption cluv-text-muted">
                  Komitmen privasi dan etika pembayaran resmi Skincluv
                </p>
              </div>
            </div>

            <div className="cluv-grid cols-2 cluv-gap-6 cluv-mb-5">
              <div>
                <h3 className="cluv-font-bold cluv-text-dark cluv-mb-2 cluv-body">
                  Q: Apakah saldo saya akan terpotong otomatis tiap bulan?
                </h3>
                <p className="cluv-body cluv-line-relaxed">
                  <strong>Sama sekali tidak.</strong> Skincluv memakai sistem{' '}
                  <strong>Paket Akses Prabayar sekali bayar</strong> melalui payment gateway resmi
                  Tripay (QRIS / Virtual Account / Alfamart / Indomaret). Kami tidak menyimpan
                  rekening atau kartu kreditmu, sehingga tidak ada tagihan berulang diam-diam.
                </p>
              </div>

              <div>
                <h3 className="cluv-font-bold cluv-text-dark cluv-mb-2 cluv-body">
                  Q: Kalau 30 hari berakhir, bagaimana dengan akun dan data saya?
                </h3>
                <p className="cluv-body cluv-line-relaxed">
                  <strong>Tenang, tidak ada yang hilang!</strong> Akunmu otomatis kembali ke{' '}
                  <strong>Paket Gratis</strong> dan tetap bisa lanjut pemindaian menggunakan AI
                  Credits dari misi harian. Seluruh riwayat scan dan catatan profil kulitmu tetap
                  tersimpan aman sesuai kendali privasimu.
                </p>
              </div>
            </div>

            <div className="cluv-card-note">
              <ShieldCheck size={18} className="cluv-text-teal cluv-flex-shrink-0" />
              <p className="cluv-caption cluv-line-normal cluv-m-0">
                <strong>Pemberitahuan Layanan:</strong> Skincluv adalah perangkat lunak edukasi
                analitik kosmetik mandiri, bukan layanan kesehatan atau apotek. Hasil observasi
                adalah informasi perawatan kosmetik harian, bukan pengganti konsultasi dokter
                spesialis kulit (UU Kesehatan No. 17/2023).
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
