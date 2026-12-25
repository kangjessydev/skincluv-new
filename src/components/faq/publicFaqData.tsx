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

export function buildPublicFaqData(_ctx: FaqPricingContext): PublicFaqCategory[] {
  return [
    {
      category: 'Paket Akses & Pembayaran Bebas Langganan',
      icon: CreditCard,
      items: [
        {
          id: 'pay-1',
          question: 'Apakah saldo rekening atau e-wallet saya akan terpotong otomatis tiap bulan?',
          answer: (
            <p>
              <strong>Sama sekali tidak — tidak ada auto-debit!</strong> Skincluv menerapkan sistem{' '}
              <strong>Prepaid 30-Day Pass</strong>: kamu bayar satu kali untuk mendapatkan akses penuh 30 hari
              via Tripay (QRIS / Virtual Account / Minimarket). Kami tidak menyimpan rekening maupun data kartu, dan
              perpanjangan hanya terjadi jika kamu membeli kembali atas keputusanmu sendiri.
            </p>
          ),
        },
        {
          id: 'pay-2',
          question: 'Metode pembayaran apa saja yang bisa digunakan?',
          answer: (
            <p>
              Pembayaran diproses secara resmi melalui gerbang pembayaran berizin Bank Indonesia:{' '}
              <strong>Tripay</strong>. Metode yang tersedia mencakup <strong>QRIS</strong> (GoPay, OVO, Dana,
              ShopeePay, BCA Mobile), <strong>Virtual Account Bank</strong> (BCA, Mandiri, BRI, BNI, Permata),
              serta gerai retail <strong>Alfamart &amp; Indomaret</strong>.
            </p>
          ),
        },
        {
          id: 'pay-3',
          question: 'Bagaimana jika pembayaran saya via QRIS atau VA berstatus pending?',
          answer: (
            <p>
              Verifikasi pembayaran biasanya berlangsung instan dalam hitungan detik. Jika terjadi keterlambatan
              jaringan perbankan lebih dari 15 menit, silakan periksa status di <strong>Riwayat Tagihan</strong>{' '}
              atau sapa Layanan Pelanggan kami dengan melampirkan nomor referensi tagihan (contoh:{' '}
              <code>INV-1727...</code>) agar kami bantu cek langsung.
            </p>
          ),
        },
        {
          id: 'pay-4',
          question: 'Apakah saya bisa mengajukan refund jika terjadi kendala pembayaran?',
          answer: (
            <p>
              Tentu saja. Sesuai UU Perlindungan Konsumen No. 8/1999, kami menjamin pengembalian dana 100% untuk
              kondisi pemotongan ganda (<em>double charge</em>) atau jika pass gagal terbit karena gangguan teknis
              sistem. Rincian lengkap dapat dibaca di{' '}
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
      category: 'Kuota Universal AI & AI Credits',
      icon: Sparkles,
      items: [
        {
          id: 'quota-1',
          question: 'Apa yang dimaksud dengan Kuota Universal AI?',
          answer: (
            <p>
              Universal AI adalah <strong>satu kuota fleksibel tanpa sekat</strong>. Kamu tidak perlu membeli kuota
              terpisah untuk analisis wajah, komposisi produk, dan konsultasi AI. Setiap permintaan fitur terpadu
              memotong 1 Kuota Universal AI sesuai kapasitas paket aktifmu.
            </p>
          ),
        },
        {
          id: 'quota-2',
          question: 'Paket berbayar apa saja yang sedang disiapkan Skincluv?',
          answer: (
            <p className="tabular-nums">
              Paket kuota datar lama (Glow &amp; Pro) saat ini dinonaktifkan seiring pembaruan produk ke{' '}
              <strong>Skincluv Comply</strong> (untuk kreator &amp; seller beauty) dan{' '}
              <strong>Skincluv Brand Suite</strong> (untuk brand UMKM &amp; maklon). Cek informasi ketersediaan
              dan pendaftaran Early Bird di{' '}
              <Link to="/paket" className="font-semibold text-primary underline underline-offset-2">
                Paket Akses
              </Link>
              .
            </p>
          ),
        },
        {
          id: 'quota-3',
          question: 'Bagaimana cara menggunakan Skincluv secara gratis?',
          answer: (
            <p>
              Skincluv menyediakan akses pemeriksaan aturan dasar (deterministik) secara gratis tanpa kartu
              kredit. Program check-in harian dan misi berhadiah kredit lama sudah dihentikan untuk menjaga
              transparansi dan keberlanjutan layanan.
            </p>
          ),
        },
      ],
    },
    {
      category: 'Keamanan Foto & Cerita Rahasiamu',
      icon: ShieldCheck,
      items: [
        {
          id: 'priv-1',
          question: 'Apakah foto wajah dan curhatanku aman dan tidak disebarluaskan?',
          answer: (
            <p>
              Privasimu adalah komitmen utama kami. Foto pemindaian diproses melalui saluran terenkripsi dan tidak
              pernah dipublikasikan, sementara riwayat analisis &amp; percakapan diisolasi per akun dengan{' '}
              <em>Row Level Security</em> (RLS) ketat. Data pengguna <strong>tidak pernah diperjualbelikan</strong>{' '}
              kepada pihak mana pun sesuai <strong>UU Pelindungan Data Pribadi No. 27 Tahun 2022</strong>.
            </p>
          ),
        },
        {
          id: 'priv-2',
          question: 'Bagaimana cara menghapus foto wajah atau rekam jejak akun saya?',
          answer: (
            <p>
              Kamu memiliki kendali penuh melalui hak <em>Right to be Forgotten</em>. Setelah masuk ke akun, kamu
              dapat menghapus riwayat pemindaian atau memusnahkan seluruh akun secara permanen melalui{' '}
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
      category: 'Batas Kami & Komitmen Kesehatan',
      icon: HeartHandshake,
      items: [
        {
          id: 'med-1',
          question: 'Apakah hasil analisis Skincluv bisa menggantikan diagnosis dokter kulit atau nasihat hukum?',
          answer: (
            <p>
              <strong>Tidak bisa dan tidak boleh.</strong> Alat bantu pre-check edukatif berbasis referensi
              regulasi (<strong>UU Kesehatan No. 17/2023</strong>,{' '}
              <strong>Kepmenkes No. HK.01.07/MENKES/951/2026</strong>, <strong>PerBPOM No. 3/2022</strong>,{' '}
              <strong>PerBPOM No. 18/2024</strong>, dan <strong>PerBPOM No. 25/2025</strong>), bukan nasihat
              hukum resmi maupun jaminan mutlak bebas penalti platform. Pemrosesan data pribadi tunduk pada{' '}
              <strong>UU PDP No. 27/2022</strong> &amp; <strong>PP No. 33/2026</strong> (batas usia 18+). Bila
              mengalami iritasi akut, segera hubungi dokter spesialis kulit (Sp.DVE/Sp.KK). Baca rincian di{' '}
              <Link to="/medical-disclaimer" className="font-semibold text-primary underline underline-offset-2">
                Penyangkalan Medis
              </Link>
              .
            </p>
          ),
        },
      ],
    },
  ]
}
