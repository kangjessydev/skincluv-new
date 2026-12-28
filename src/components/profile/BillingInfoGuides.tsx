// src/components/profile/BillingInfoGuides.tsx
// Pintasan riwayat tagihan serta panduan manfaat paket Skincluv Sintesis & FAQ billing (Invarian 19/23/26).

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
                Invoice paket akses prabayar &amp; status pembayaran Tripay
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>

      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Manfaat Paket Skincluv Sintesis</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              1
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Pre-Check Skrip Anti-AHR, PerBPOM &amp; Halal (Rp 0 AI)
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Periksa naskah LIVE, caption, dan deskripsi produk secara deterministik terhadap 116
                aturan PerBPOM 3/2022, 18/2024, 25/2025, TikTok Shop AHR/CHR, dan klaim halal BPJPH.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-foreground">
              2
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Cek Bentrok Bahan INCI &amp; Tulis Ulang Aman (AI)
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Evaluasi bentrok komposisi bahan deterministik serta jatah bulanan Tulis Ulang Aman
                (AI) sesuai paket aktif: Gratis 3x/bln, Comply 100x/bln, dan Brand Suite 300x/bln.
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
                  ? 'Hosted Brand Widget Aktif (Maks 30 SKU + QR Code)'
                  : 'Hosted Brand Widget & QR Kemasan (Brand Suite)'}
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {isBrandSuite
                  ? 'Publikasikan tautan /w/:brandSlug untuk Bio IG/TikTok, WhatsApp CS, dan sisipan kemasan fisik dengan mesin cek bentrok bahan Rp 0 AI.'
                  : 'Tingkatkan ke Skincluv Brand Suite kapan saja untuk menayangkan Hosted Widget /w/:brandSlug hingga 30 SKU lengkap dengan ekspor QR Code.'}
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
                Tidak. Skincluv hanya menerapkan paket prabayar 30 hari sekali bayar tanpa
                auto-renewal. Transaksi hanya diproses saat Anda checkout mandiri.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-xs font-extrabold text-gold">
              3
            </div>
            <div>
              <strong className="block text-sm font-bold text-foreground">
                Apa yang terjadi jika kuota Tulis Ulang Aman (AI) bulanan habis?
              </strong>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pemeriksaan kepatuhan Lapis 0 (116 aturan regulasi) dan cek bentrok bahan INCI tetap
                dapat digunakan dengan saran kalimat aman bawaan. Kuota Tulis Ulang AI direset pada
                awal bulan WIB berikutnya atau dapat ditingkatkan lewat halaman Paket Akses.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
