import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, HeartHandshake, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import type { FaqPricingContext } from '@/hooks/useFaqPricingContext'

export interface PublicFaqItem {
  id: string
  question: string
  answer: ReactNode
}

export interface PublicFaqCategory {
  category: string
  icon: LucideIcon
  items: PublicFaqItem[]
}

export function buildPublicFaqData(ctx: FaqPricingContext): PublicFaqCategory[] {
  const complyLabel = ctx.complyPriceText ? `${ctx.complyPriceText}/30 hari` : 'sekali bayar 30 hari'
  const brandLabel = ctx.brandSuitePriceText
    ? `${ctx.brandSuitePriceText}/30 hari`
    : 'sekali bayar 30 hari'

  return [
    {
      category: 'Cek Skrip, Bahan & Link Konsultasi Toko',
      icon: Sparkles,
      items: [
        {
          id: 'tool-1',
          question: 'Apakah harus daftar dulu untuk cek skrip jualan dan bahan skincare?',
          answer: (
            <p>
              <strong>Tidak perlu login.</strong> Kamu bisa langsung memakai alat cek di halaman
              utama{' '}
              <Link to="/" className="font-semibold text-primary underline underline-offset-2">
                Skincluv
              </Link>{' '}
              secara gratis hingga <strong>3x/hari</strong> untuk mengecek klaim BPOM, pelanggaran
              TikTok Shop &amp; Shopee, klaim halal, serta bentrok bahan skincare.
            </p>
          ),
        },
        {
          id: 'tool-2',
          question: 'Apa bedanya cek gratis biasa dengan Tulis Ulang Aman (AI)?',
          answer: (
            <p>
              <strong>Cek gratis</strong> langsung menyorot bagian naskah yang berisiko lengkap
              dengan saran perbaikannya. Kalau mau naskah dirapikan otomatis, pakai tombol{' '}
              <strong>Tulis Ulang Aman (AI)</strong> setelah masuk cepat pakai kode email (kuota
              gratis 3x/bulan, Comply 100x/bulan, dan Brand Suite 300x/bulan).
            </p>
          ),
        },
        {
          id: 'tool-3',
          question: 'Apa itu Link Konsultasi Toko untuk brand skincare?',
          answer: (
            <p>
              Link Konsultasi Toko adalah halaman khusus brand kamu (maks. 30 produk + QR Code siap
              cetak) untuk bio IG/TikTok, balasan WA CS, dan kartu ucapan paket. Pembeli bisa
              langsung cek kecocokan kulit, bumil/busui, dan bentrok bahan tanpa daftar akun. Lihat
              contohnya di{' '}
              <Link
                to="/w/demo-glowlab"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Contoh Toko GlowLab
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Paket & Pembayaran Tanpa Potong Otomatis',
      icon: CreditCard,
      items: [
        {
          id: 'pay-1',
          question: 'Apakah saldo rekening atau e-wallet akan terpotong otomatis tiap bulan?',
          answer: (
            <p>
              <strong>Tidak pernah.</strong> Semua paket Skincluv berlaku{' '}
              <strong>sekali bayar untuk 30 hari</strong> lewat Tripay. Kami tidak menyimpan data
              kartu maupun rekening — perpanjangan hanya terjadi kalau kamu memilih beli lagi.
            </p>
          ),
        },
        {
          id: 'pay-2',
          question: 'Paket berbayar apa saja yang tersedia?',
          answer: (
            <p className="tabular-nums">
              Tersedia dua pilihan paket 30 hari: <strong>Skincluv Comply</strong> ({complyLabel}
              {ctx.complyOriginalPriceText && ctx.complyPromoEndsText
                ? `, harga Early Bird dari ${ctx.complyOriginalPriceText} hingga ${ctx.complyPromoEndsText}`
                : ''}
              ) untuk kreator &amp; seller beauty, serta <strong>Skincluv Brand Suite</strong> (
              {brandLabel}) untuk brand skincare lengkap dengan Link Konsultasi Toko 30 produk. Cek
              detailnya di{' '}
              <Link to="/paket" className="font-semibold text-primary underline underline-offset-2">
                Paket Akses
              </Link>
              .
            </p>
          ),
        },
        {
          id: 'pay-3',
          question: 'Metode pembayaran apa saja yang bisa dipakai?',
          answer: (
            <p>
              Pembayaran diproses aman lewat <strong>Tripay</strong>. Untuk transaksi di bawah Rp
              50.000 tersedia <strong>QRIS &amp; e-wallet</strong> (GoPay, OVO, DANA, ShopeePay,
              mobile banking) tanpa biaya tambahan. Untuk transaksi &ge; Rp 50.000 tersedia juga{' '}
              <strong>Virtual Account Bank</strong> (BCA, Mandiri, BRI, BNI, Permata) dan gerai{' '}
              <strong>Alfamart &amp; Indomaret</strong>.
            </p>
          ),
        },
        {
          id: 'pay-4',
          question: 'Apakah bisa minta pengembalian dana jika ada kendala pembayaran?',
          answer: (
            <p>
              Bisa. Sesuai UU Perlindungan Konsumen No. 8/1999, kami menjamin pengembalian dana 100%
              jika terjadi pembayaran ganda atau paket gagal aktif karena kendala di sisi kami.
              Lihat syarat lengkapnya di{' '}
              <Link
                to="/refund-policy"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Kebijakan Pengembalian Dana
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Privasi Akun & Keamanan Data',
      icon: ShieldCheck,
      items: [
        {
          id: 'priv-1',
          question: 'Bagaimana Skincluv menjaga data akun dan naskah jualan saya?',
          answer: (
            <p>
              Seluruh data akun, katalog brand, dan riwayatmu dilindungi secara ketat per akun
              sesuai <strong>UU Pelindungan Data Pribadi No. 27/2022</strong> &amp;{' '}
              <strong>PP No. 33/2026</strong> (batas usia 18+). Data kamu tidak pernah
              diperjualbelikan kepada pihak mana pun.
            </p>
          ),
        },
        {
          id: 'priv-2',
          question: 'Bagaimana cara menghapus akun Skincluv saya secara permanen?',
          answer: (
            <p>
              Setelah masuk, kamu bisa mengunduh salinan data atau menghapus akun secara permanen
              kapan saja lewat menu{' '}
              <Link
                to="/privacy-center"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Privasi Akun
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Batasan Layanan & Info Regulasi',
      icon: HeartHandshake,
      items: [
        {
          id: 'med-1',
          question: 'Apakah hasil cek Skincluv menjamin konten bebas penalti atau menggantikan dokter?',
          answer: (
            <p>
              <strong>Tidak.</strong> Skincluv adalah alat bantu pengecekan edukatif berbasis
              referensi regulasi (<strong>UU Kesehatan No. 17/2023</strong>,{' '}
              <strong>Kepmenkes No. HK.01.07/MENKES/951/2026</strong>,{' '}
              <strong>PerBPOM No. 3/2022</strong>, <strong>PerBPOM No. 18/2024</strong>, dan{' '}
              <strong>PerBPOM No. 25/2025</strong>), bukan nasihat hukum resmi, bukan jaminan mutlak
              bebas penalti platform, dan bukan pengganti konsultasi dokter spesialis kulit
              (Sp.DVE/Sp.KK). Selengkapnya ada di{' '}
              <Link
                to="/medical-disclaimer"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Info &amp; Ketentuan Layanan
              </Link>
              .
            </p>
          ),
        },
      ],
    },
  ]
}
