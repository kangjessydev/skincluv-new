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
  const glowLabel = ctx.glowPriceText
    ? `Paket GLOW (${ctx.glowPriceText} / 30 hari)`
    : 'Paket GLOW (Prabayar 30 hari)'
  const proLabel = ctx.proPriceText
    ? `Paket PRO (${ctx.proPriceText} / 30 hari)`
    : 'Paket PRO (Prabayar 30 hari)'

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
          question: 'Apa bedanya Paket GLOW dan Paket PRO?',
          answer: (
            <p className="tabular-nums">
              Pencarian web edukasi skincare di <strong>Skinsistant AI</strong> kini tersedia untuk semua
              pengguna. <strong>{glowLabel}</strong> memberikan {ctx.glowQuotaText} yang pas untuk evaluasi
              rutin dan pemula perawatan kulit, sementara <strong>{proLabel}</strong> menghadirkan{' '}
              {ctx.proQuotaText}, panduan layering rutinitas lebih mendalam, serta konteks riwayat percakapan
              lebih panjang lintas sesi. Cek detail tarif aktif di{' '}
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
              Kamu bisa langsung mendaftar akun gratis dan mengumpulkan <strong>AI Credits</strong> melalui Misi
              Glow—seperti check-in harian atau melengkapi profil kulit. AI Credits ini dapat digunakan untuk
              menikmati fitur analisis tanpa perlu kartu kredit.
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
          question: 'Apakah hasil analisis Skincluv bisa menggantikan diagnosis dokter kulit?',
          answer: (
            <p>
              <strong>Tidak bisa dan tidak boleh.</strong> Skincluv adalah perangkat lunak edukasi kosmetik
              non-terapeutik mandiri (UU Kesehatan No. 17/2023). Hasil pemindaian adalah observasi visual
              algoritmik untuk membantumu memahami sinyal kulit harian. Skincluv tidak mendiagnosis penyakit dan
              tidak meresepkan obat keras dokter. Bila kamu mengalami iritasi akut atau alergi berat, segera
              periksakan diri ke dokter spesialis dermatologi dan venereologi (Sp.DVE/Sp.KK). Baca rincian etika
              lengkap di{' '}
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
