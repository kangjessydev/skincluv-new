// src/components/profile/BillingInfoGuides.tsx
// Pintasan riwayat tagihan serta panduan manfaat paket Skincluv & FAQ pembayaran.

import { Link } from 'react-router-dom'
import { ChevronRight, HelpCircle, Receipt, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui'
import type { SubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'

interface BillingInfoGuidesProps {
  planMeta: SubscriptionBadgeMeta
}

export function BillingInfoGuides({ planMeta }: BillingInfoGuidesProps) {
  const isBrandSuite = planMeta.tier === 'brand_suite'

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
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
                Daftar pembayaran paket 30 hari lewat Tripay
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>

      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Yang Kamu Dapat di Skincluv</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              1
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Cek Skrip Aman Tayang (BPOM, TikTok &amp; Shopee)
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Periksa skrip LIVE, caption, dan deskripsi produk dari klaim berlebihan, pelanggaran
                marketplace, dan klaim halal yang belum sesuai aturan.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              2
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Cek Bentrok Bahan &amp; Tulis Ulang Aman (AI)
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Cek kombinasi bahan skincare yang rawan iritasi plus kuota bulanan Tulis Ulang Aman
                (AI): Gratis 3x/bln, Comply 100x/bln, dan Brand Suite 300x/bln.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              3
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                {isBrandSuite
                  ? 'Link Konsultasi Toko Aktif (Hingga 30 Produk + QR Code)'
                  : 'Link Konsultasi Toko & QR Paket (Brand Suite)'}
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {isBrandSuite
                  ? 'Pasang link tokomu di bio IG/TikTok, WA CS, dan kartu ucapan paket agar pembeli mudah cek kecocokan bahan.'
                  : 'Upgrade ke Skincluv Brand Suite kapan saja untuk membuat Link Konsultasi Toko hingga 30 produk lengkap dengan QR Code siap cetak.'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Pertanyaan Seputar Pembayaran</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              1
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apakah bisa minta pengembalian dana?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Bisa banget jika terjadi pembayaran ganda atau paket gagal aktif karena kendala di
                sisi kami. Cek syarat lengkapnya di{' '}
                <Link to="/refund-policy" className="font-semibold text-primary underline underline-offset-2">
                  Kebijakan Pengembalian Dana
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              2
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apakah saldo terpotong otomatis bulan depan?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Tidak. Semua paket berlaku sekali bayar untuk 30 hari tanpa perpanjangan otomatis.
                Kamu hanya bayar kalau memilih beli lagi.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              3
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Bagaimana kalau kuota Tulis Ulang Aman (AI) bulan ini habis?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Kamu tetap bisa pakai fitur cek skrip &amp; cek bahan gratis lengkap dengan saran
                kalimat aman. Kuota Tulis Ulang AI terisi ulang setiap awal bulan, atau bisa upgrade
                paket kapan saja.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
