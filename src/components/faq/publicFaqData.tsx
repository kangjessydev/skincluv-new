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
  const complyLabel = ctx.complyPriceText ? `${ctx.complyPriceText}/30 hari` : 'harga prabayar 30 hari'
  const brandLabel = ctx.brandSuitePriceText
    ? `${ctx.brandSuitePriceText}/30 hari`
    : 'harga prabayar 30 hari'

  return [
    {
      category: 'Alat Cek Kepatuhan & Hosted Widget',
      icon: Sparkles,
      items: [
        {
          id: 'tool-1',
          question: 'Apakah saya harus login untuk cek skrip anti-AHR dan bentrok bahan INCI?',
          answer: (
            <p>
              <strong>Tidak perlu login.</strong> Alat pemeriksaan Lapis 0 di halaman utama{' '}
              <Link to="/" className="font-semibold text-primary underline underline-offset-2">
                Skincluv Sintesis
              </Link>{' '}
              dapat digunakan gratis hingga <strong>3x/hari</strong> secara deterministik (Rp 0 AI) untuk
              mendeteksi potensi overclaim PerBPOM 3/2022 &amp; 18/2024, batas bahan PerBPOM 25/2025,
              pelanggaran TikTok Shop AHR/CHR, klaim halal BPJPH, serta bentrok bahan INCI.
            </p>
          ),
        },
        {
          id: 'tool-2',
          question: 'Apa bedanya pemeriksaan Lapis 0 (gratis) dengan Tulis Ulang Aman (AI)?',
          answer: (
            <p>
              <strong>Lapis 0</strong> berjalan 100% deterministik terhadap 116 aturan regulasi dan basis data
              interaksi bahan tanpa memanggil model AI. Fitur <strong>Tulis Ulang Aman (AI)</strong> bersifat
              opsional (hanya berjalan jika kamu klik tombolnya setelah masuk via OTP Email 6 digit) dengan
              kuota gratis 3x/bulan, 100x/bulan di Skincluv Comply, dan 300x/bulan di Skincluv Brand Suite.
            </p>
          ),
        },
        {
          id: 'tool-3',
          question: 'Apa itu Hosted Link-in-Bio Widget (/w/:brandSlug) untuk brand skincare?',
          answer: (
            <p>
              Hosted Widget adalah halaman pencocokan produk dan interaksi bahan khusus untuk katalog brand UMKM
              (hingga 30 SKU lengkap dengan QR Code PNG/SVG siap cetak pada kartu paket). Pengunjung dapat
              mengecek kecocokan tipe kulit, kondisi hamil/menyusui, kulit sensitif, dan bahan aktif di rumah
              secara instan tanpa login (Rp 0 AI). Lihat contohnya di{' '}
              <Link to="/w/demo-glowlab" className="font-semibold text-primary underline underline-offset-2">
                Demo GlowLab
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Paket Akses & Pembayaran Bebas Auto-Debit',
      icon: CreditCard,
      items: [
        {
          id: 'pay-1',
          question: 'Apakah saldo rekening atau e-wallet saya akan terpotong otomatis tiap bulan?',
          answer: (
            <p>
              <strong>Sama sekali tidak — 100% bebas auto-debit.</strong> Skincluv menerapkan sistem{' '}
              <strong>Prepaid 30-Day Pass</strong>: kamu bayar satu kali untuk masa aktif 30 hari melalui
              Tripay. Kami tidak menyimpan data kartu maupun rekening, dan perpanjangan hanya terjadi jika kamu
              membeli kembali secara mandiri.
            </p>
          ),
        },
        {
          id: 'pay-2',
          question: 'Paket berbayar apa saja yang tersedia di Skincluv Sintesis?',
          answer: (
            <p className="tabular-nums">
              Tersedia dua paket prabayar 30 hari: <strong>Skincluv Comply</strong> ({complyLabel}
              {ctx.complyOriginalPriceText && ctx.complyPromoEndsText
                ? `, promo Early Bird dari ${ctx.complyOriginalPriceText} hingga ${ctx.complyPromoEndsText}`
                : ''}
              ) untuk kreator &amp; seller beauty, serta <strong>Skincluv Brand Suite</strong> ({brandLabel})
              untuk brand UMKM &amp; maklon lengkap dengan Hosted Widget 30 SKU. Lihat detail lengkap di{' '}
              <Link to="/paket" className="font-semibold text-primary underline underline-offset-2">
                Paket Akses
              </Link>
              .
            </p>
          ),
        },
        {
          id: 'pay-3',
          question: 'Metode pembayaran apa saja yang didukung melalui Tripay?',
          answer: (
            <p>
              Pembayaran diproses melalui gerbang resmi berizin Bank Indonesia <strong>Tripay</strong>. Untuk
              transaksi di bawah Rp 50.000, sistem mengaktifkan <strong>QRIS &amp; e-wallet</strong> (GoPay,
              OVO, Dana, ShopeePay, BCA Mobile) tanpa biaya tambahan MDR QRIS ke pembeli. Untuk transaksi
              &ge; Rp 50.000, tersedia juga <strong>Virtual Account Bank</strong> (BCA, Mandiri, BRI, BNI,
              Permata) serta gerai <strong>Alfamart &amp; Indomaret</strong>.
            </p>
          ),
        },
        {
          id: 'pay-4',
          question: 'Apakah saya bisa mengajukan refund jika terjadi kendala pembayaran?',
          answer: (
            <p>
              Ya. Sesuai UU Perlindungan Konsumen No. 8/1999, kami menjamin pengembalian dana 100% untuk
              pemotongan ganda (<em>double charge</em>) atau jika paket gagal aktif karena gangguan teknis
              sistem. Rincian lengkap tersedia di{' '}
              <Link to="/refund-policy" className="font-semibold text-primary underline underline-offset-2">
                Kebijakan Pengembalian Dana
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Privasi Data & Kepatuhan UU PDP',
      icon: ShieldCheck,
      items: [
        {
          id: 'priv-1',
          question: 'Bagaimana Skincluv melindungi data akun dan naskah promosi saya?',
          answer: (
            <p>
              Seluruh data akun, katalog brand, dan riwayat pemeriksaan dilindungi enkripsi TLS 1.3 serta
              isolasi baris <em>Row Level Security</em> (RLS) ketat per akun sesuai{' '}
              <strong>UU Pelindungan Data Pribadi No. 27/2022</strong> &amp; <strong>PP No. 33/2026</strong>{' '}
              (batas usia 18+). Data pengguna tidak pernah diperjualbelikan kepada pihak mana pun.
            </p>
          ),
        },
        {
          id: 'priv-2',
          question: 'Bagaimana cara menghapus riwayat atau akun Skincluv saya secara permanen?',
          answer: (
            <p>
              Kamu memegang kendali penuh melalui hak <em>Right to be Forgotten</em>. Setelah masuk, kamu dapat
              mengekspor data atau menghapus riwayat serta akun permanen melalui{' '}
              <Link to="/privacy-center" className="font-semibold text-primary underline underline-offset-2">
                Pusat Privasi &amp; Data
              </Link>
              .
            </p>
          ),
        },
      ],
    },
    {
      category: 'Batasan Layanan & Regulasi',
      icon: HeartHandshake,
      items: [
        {
          id: 'med-1',
          question: 'Apakah hasil cek Skincluv menjamin konten bebas penalti atau menggantikan dokter?',
          answer: (
            <p>
              <strong>Tidak.</strong> Skincluv adalah alat bantu pre-check edukatif berbasis referensi regulasi
              (<strong>UU Kesehatan No. 17/2023</strong>,{' '}
              <strong>Kepmenkes No. HK.01.07/MENKES/951/2026</strong>, <strong>PerBPOM No. 3/2022</strong>,{' '}
              <strong>PerBPOM No. 18/2024</strong>, dan <strong>PerBPOM No. 25/2025</strong>), bukan nasihat
              hukum resmi, bukan jaminan mutlak bebas penalti platform, dan bukan pengganti konsultasi dokter
              spesialis kulit (Sp.DVE/Sp.KK). Baca selengkapnya di{' '}
              <Link to="/medical-disclaimer" className="font-semibold text-primary underline underline-offset-2">
                Penyangkalan Regulasi &amp; Non-Medis
              </Link>
              .
            </p>
          ),
        },
      ],
    },
  ]
}
