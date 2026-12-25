// src/components/profile/BillingInfoGuides.tsx
// Menu riwayat tagihan/credits serta panduan keuntungan paket & FAQ billing (Invarian 13/19/23).

import { Link } from 'react-router-dom'
import { ChevronRight, HelpCircle, History, Receipt, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui'

interface BillingInfoGuidesProps {
  isPro: boolean
}

export function BillingInfoGuides({ isPro }: BillingInfoGuidesProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <Link
          to="/profile/billing?tab=tagihan"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
              <Receipt className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">Riwayat Tagihan</span>
              <span className="block text-xs text-muted-foreground">
                Invoice paket akses &amp; status pembayaran
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>

        <Link
          to="/profile/billing?tab=credits"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
              <History className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                Riwayat Mutasi AI Credits
              </span>
              <span className="block text-xs text-muted-foreground">
                Perolehan riwayat &amp; penggunaan AI
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>

      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Keuntungan Akses Akun Kamu</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              1
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Konsultasi Skinsistant AI 24/7
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Tanya jawab perawatan kulit berbasis referensi sains skincare dengan konteks profil
                pribadi.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              2
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Analisis Kulit AI &amp; Komposisi
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pemetaan kondisi skin barrier dan penandaan bahan sensitif dengan kontrol privasi
                sesuai UU PDP No. 27/2022.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              3
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                {isPro ? 'Prioritas Komputasi & Web Search' : 'Dukungan Fleksibel AI Credits'}
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {isPro
                  ? 'Mesin penalaran AI tercepat serta prioritas penanganan dukungan.'
                  : 'Cek aturan kepatuhan Lapis 0 (Rp 0 AI) setiap hari tanpa biaya tambahan.'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Pertanyaan Umum (FAQ)</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              1
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apakah paket akses bisa di-refund?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Anda berhak mengajukan pengembalian dana atau kompensasi penuh jika terjadi
                kegagalan sistem pembayaran, tagihan ganda, atau layanan berbayar gagal diaktifkan
                sesuai Ketentuan Pengembalian Dana (/refund-policy) dan UUPK No. 8/1999.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              2
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apakah saldo atau kartu otomatis terpotong (auto-debit)?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Tidak. Skincluv tidak menerapkan sistem penagihan berulang (auto-renewal). Anda
                memegang kendali penuh dan transaksi hanya diproses saat melakukan checkout mandiri.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              3
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apa yang terjadi jika kuota Universal AI bulanan habis?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pemeriksaan aturan kepatuhan dasar (Lapis 0) tetap dapat digunakan sesuai batas
                harian. Anda dapat memperpanjang atau meningkatkan paket kapan saja melalui halaman
                Paket Akses tanpa tagihan otomatis.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
