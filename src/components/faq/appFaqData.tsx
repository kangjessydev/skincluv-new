// src/components/faq/appFaqData.tsx
// Data FAQ statis TSX (Invarian 22 zero-runtime-parser) terhubung konteks harga/kuota DB langsung.

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Camera, CircleHelp, Coins, CreditCard, Crown, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { Badge } from '@/components/ui'
import type { FaqPricingContext } from '@/hooks/useFaqPricingContext'

export type FaqCategoryKey = 'all' | 'paket' | 'ai' | 'privasi' | 'credits'

export interface FaqItem {
  id: string
  category: Exclude<FaqCategoryKey, 'all'>
  categoryLabel: string
  isPopular?: boolean
  icon: ReactNode
  question: string
  answer: ReactNode
  tags: string[]
}

export const CATEGORY_TABS: { key: FaqCategoryKey; label: string; icon: ReactNode }[] = [
  { key: 'all', label: 'Semua Pertanyaan', icon: <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'paket', label: 'Paket & Tagihan', icon: <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'ai', label: 'AI & Regulasi', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'privasi', label: 'Privasi & UU PDP', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'credits', label: 'Akses & Kuota', icon: <Coins className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export const QUICK_SEARCH_CHIPS = [
  { label: 'Bebas Auto-Debit', query: 'auto debit', icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Paket Early Bird', query: 'early bird', icon: <Crown className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Cek Regulasi BPOM', query: 'bpom', icon: <Camera className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Privasi (UU PDP)', query: 'privasi', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Akses Gratis', query: 'gratis', icon: <Coins className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export function matchesFaqSearch(item: FaqItem, rawQuery: string): boolean {
  const q = rawQuery.toLowerCase().trim()
  if (!q) return true
  const tokens = q.split(/\s+/).filter((tok) => tok.length > 0 && tok !== 'vs')
  if (tokens.length === 0) return true
  const haystack = `${item.question} ${item.categoryLabel} ${item.tags.join(' ')}`.toLowerCase()
  return tokens.every((tok) => haystack.includes(tok))
}

const LINK_CLS = 'font-semibold text-primary underline-offset-2 hover:underline'

function renderFaqP(body: ReactNode, extraClass = ''): ReactNode {
  return (
    <p className={`m-0 text-sm leading-relaxed text-muted-foreground ${extraClass}`}>{body}</p>
  )
}

function renderFaqListBlock(
  intro: ReactNode,
  items: ReactNode[],
  tabular = false,
  outro?: ReactNode
): ReactNode {
  return (
    <div className="flex flex-col gap-2">
      {renderFaqP(intro)}
      <ul
        className={`m-0 flex list-disc flex-col gap-1 pl-5 text-xs leading-relaxed text-muted-foreground sm:text-sm ${
          tabular ? 'tabular-nums' : ''
        }`}
      >
        {items.map((node, idx) => (
          <li key={idx}>{node}</li>
        ))}
      </ul>
      {outro && renderFaqP(outro, 'mt-1')}
    </div>
  )
}

const CATEGORY_LABELS: Record<Exclude<FaqCategoryKey, 'all'>, string> = {
  paket: 'Paket & Tagihan',
  ai: 'AI & Regulasi',
  privasi: 'Privasi & UU PDP',
  credits: 'Akses & Kuota',
}

function faqItem(
  id: string,
  category: Exclude<FaqCategoryKey, 'all'>,
  icon: ReactNode,
  question: string,
  tags: string[],
  answer: ReactNode,
  isPopular = false
): FaqItem {
  return { id, category, categoryLabel: CATEGORY_LABELS[category], isPopular, icon, question, tags, answer }
}

export function buildAppFaqItems(ctx: FaqPricingContext): FaqItem[] {
  return [
    faqItem(
      'pay-1', 'paket', <Zap className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah saldo rekening atau e-wallet saya akan terpotong otomatis tiap bulan?',
      ['auto debit', 'autodebit', 'langganan', 'tagihan', 'tripay', 'potong'],
      renderFaqP(<>
        <strong className="text-foreground">Tidak. Skincluv 100% bebas auto-debit.</strong> Sistem kami memakai{' '}
        <strong className="text-foreground">Prepaid 30-Day Pass</strong>: pembayaran hanya diproses satu kali saat checkout mandiri.
        Saat masa aktif berakhir, akun otomatis kembali ke akses dasar gratis tanpa denda atau tagihan susulan.
      </>),
      true
    ),
    faqItem(
      'pay-2', 'paket', <Crown className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Paket apa saja yang tersedia pada Skincluv Sintesis (Early Bird)?',
      ['early bird', 'comply', 'brand suite', 'paket', 'harga'],
      (
        <div className="flex flex-col gap-3">
          {renderFaqP(<>
            Paket datar lama telah dinonaktifkan. Lihat status ketersediaan dan antrean Early Bird di{' '}
            <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>:
          </>)}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-1 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3">
              <Badge variant="teal" size="sm">Skincluv Comply</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">Segera Hadir · Rp 99.000/bln</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                Cek naskah live/deskripsi anti-AHR &amp; PerBPOM 18/2024 + opsi rewrite AI terkendali.
              </span>
            </div>
            <div className="flex flex-col items-start gap-1 rounded-xl border border-gold-line bg-gold-soft/70 p-3">
              <Badge variant="gold" size="sm">Skincluv Brand Suite</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">Segera Hadir · Rp 399.000/bln</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                Hosted Link-in-Bio Widget katalog SKU, QR kartu paket &amp; kepatuhan tim.
              </span>
            </div>
          </div>
        </div>
      ),
      true
    ),
    faqItem(
      'pay-3', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana jika pembayaran saya melalui QRIS atau Virtual Account belum terverifikasi?',
      ['qris', 'va', 'bca', 'mandiri', 'bri', 'pending', 'menunggu', 'tripay', 'verifikasi'],
      renderFaqListBlock(
        'Verifikasi gateway Tripay umumnya berlangsung beberapa detik setelah transfer. Jika tagihan masih tertahan:',
        [
          <>Buka <Link to="/transactions" className={LINK_CLS}>Riwayat Tagihan</Link>, pilih tagihan terkait, lalu klik <strong className="text-foreground">&quot;Cek Status&quot;</strong> untuk sinkronisasi langsung ke Tripay.</>,
          'Pastikan nominal transfer beserta biaya layanan sesuai persis dengan instruksi.',
          <>Jika masih tertahan, hubungi support dengan nomor referensi tagihan (contoh: <code className="rounded bg-muted px-1 py-0.5 text-xs">INV-...</code>).</>,
        ]
      )
    ),
    faqItem(
      'pay-4', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah pembayaran saya bisa dikembalikan (Kebijakan Refund)?',
      ['refund', 'kembali', 'dana', 'batal', 'uang'],
      renderFaqP(<>
        Sesuai UU Perlindungan Konsumen No. 8/1999, pengajuan pengembalian dana diproses untuk kondisi pemotongan ganda,
        kegagalan aktivasi layanan, gangguan sistem kritis, maupun sengketa layanan yang belum dinikmati. Rincian lengkap
        terdapat pada <Link to="/refund-policy" className={LINK_CLS}>Kebijakan Pengembalian Dana</Link> atau hubungi{' '}
        <code className="rounded bg-muted px-1 py-0.5 text-xs">support@skincluv.com</code>.
      </>)
    ),
    faqItem(
      'pay-5', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Kapan paket baru Skincluv Comply & Brand Suite dibuka?',
      ['upgrade', 'pindah', 'early bird', 'kapan', 'buka'],
      renderFaqP(<>
        Paket baru sedang dalam tahap penyiapan. Silakan kunjungi <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>{' '}
        atau hubungi tim kami melalui halaman Kontak untuk mendaftar antrean Early Bird.
      </>)
    ),
    faqItem(
      'ai-1', 'ai', <Camera className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Mengapa foto wajah saya terkadang ditolak saat proses pemindaian?',
      ['foto ditolak', 'buram', 'gelap', 'kamera', 'face validation', 'gagal scan'],
      renderFaqListBlock(
        <>Skincluv memakai <strong className="text-foreground">Validasi Wajah (0 AI Credits / Gratis)</strong> agar kuota tidak terpotong pada foto yang belum layak:</>,
        [
          'Pencahayaan terlalu redup, backlight kuat, atau wajah tidak menghadap lurus ke depan.',
          'Lensa kamera buram atau resolusi foto terlalu rendah.',
          'Wajah tertutup sebagian oleh masker, kacamata hitam, atau rambut tebal.',
        ],
        false,
        'Aturan ini menjaga agar setiap hasil pemetaan visual kondisi kulit tetap konsisten dan dapat diandalkan.'
      ),
      true
    ),
    faqItem(
      'ai-2', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana perbedaan hitungan Kuota Universal AI dan AI Credits?',
      ['kuota universal', 'universal ai', 'cara kerja kuota', 'hitung kuota'],
      renderFaqListBlock(
        <>Pada paket akses aktif, setiap permintaan fitur AI terpadu memotong <strong className="text-foreground">1 Kuota Universal AI</strong>. Sementara jika memakai saldo <strong className="text-foreground">AI Credits</strong> eksisting, biaya mengikuti tarif fitur di server:</>,
        [
          <><strong className="text-foreground">Validasi Foto Wajah:</strong> 0 AI Credits (Gratis).</>,
          <><strong className="text-foreground">Analisis Kulit AI:</strong> 1 Kuota Universal AI atau {ctx.faceCost} AI Credits.</>,
          <><strong className="text-foreground">Analisis Komposisi Produk:</strong> 1 Kuota Universal AI atau {ctx.ingredientCost} AI Credits.</>,
          <><strong className="text-foreground">Konsultasi Skinsistant AI:</strong> 1 Kuota Universal AI atau {ctx.chatCost} AI Credits.</>,
        ],
        true
      )
    ),
    faqItem(
      'ai-3', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah hasil analisis Skincluv setara dengan pemeriksaan dokter atau nasihat hukum?',
      ['dokter', 'kesehatan', 'hukum', 'edukasi', 'kecantikan', 'bpom'],
      renderFaqP(<>
        <strong className="text-foreground">Bukan.</strong> Alat bantu pre-check edukatif berbasis referensi regulasi (
        <strong>UU Kesehatan No. 17/2023</strong>, <strong>Kepmenkes No. HK.01.07/MENKES/951/2026</strong>,{' '}
        <strong>PerBPOM No. 3/2022</strong>, <strong>PerBPOM No. 18/2024</strong>, dan{' '}
        <strong>PerBPOM No. 25/2025</strong>), bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform,
        dan bukan pengganti konsultasi dokter spesialis kulit.
      </>)
    ),
    faqItem(
      'ai-4', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara AI mendeteksi bahaya interaksi bahan aktif skincare?',
      ['bahan aktif', 'interaksi', 'retinol', 'aha bha', 'layering', 'botol'],
      renderFaqP(<>
        OCR Vision membaca daftar komposisi (<em>ingredients list</em>) kemasan lalu mencocokkannya dengan basis data
        interaksi deterministik terverifikasi. Kombinasi berisiko iritasi atau kurang cocok profil kulit langsung
        ditandai agar rutinitasmu lebih terarah.
      </>)
    ),
    faqItem(
      'priv-1', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana Skincluv melindungi data foto wajah dan privasi biometrik saya?',
      ['privasi', 'uu pdp', 'foto', 'biometrik', 'keamanan', 'enkripsi', 'bocor'],
      renderFaqListBlock(
        <>Skincluv patuh penuh pada <strong className="text-foreground">UU Pelindungan Data Pribadi No. 27 Tahun 2022</strong> dengan minimisasi data ketat:</>,
        [
          'Foto wajah diisolasi di private bucket terenkripsi ber-RLS ketat.',
          'Customer Support dan tim operasional internal dilarang mengakses citra wajah pengguna.',
          'Data wajah tidak pernah dijual atau dipakai melatih model AI publik pihak ketiga.',
        ]
      ),
      true
    ),
    faqItem(
      'priv-2', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara menggunakan Hak untuk Dihapus (Right to be Forgotten)?',
      ['hapus akun', 'hapus data', 'right to be forgotten', 'lupa', 'musnahkan'],
      renderFaqP(<>
        Kamu dapat mengunduh salinan data, menghapus riwayat scan wajah maupun komposisi, atau memusnahkan akun permanen
        langsung lewat <Link to="/privacy-center" className={LINK_CLS}>Pusat Privasi &amp; Data</Link>.
      </>)
    ),
    faqItem(
      'priv-3', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah riwayat percakapan konsultasi dengan Skinsistant AI bersifat rahasia?',
      ['chat', 'percakapan', 'rahasia', 'memori'],
      renderFaqP(<>
        Ya, seluruh sesi bersifat privat per akun. Saat toggle <em>Memory Consent</em> dimatikan di chatbot atau
        Pusat Privasi, catatan memori dan ringkasan percakapan AI dibersihkan atomik sesuai Invarian 4 UU PDP.
      </>)
    ),
    faqItem(
      'cred-1', 'credits', <Coins className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa perbedaan antara Kuota Universal AI dengan saldo AI Credits eksisting?',
      ['credits', 'koin', 'kuota', 'beda credits'],
      renderFaqP(<>
        <strong className="text-foreground">Kuota Universal AI</strong> berasal dari paket prabayar aktif selama siklus 30 hari,
        sedangkan saldo <strong className="text-foreground">AI Credits</strong> eksisting yang sudah dimiliki tetap tersimpan
        di akun dan dapat dipakai sesuai tarif fitur.
      </>)
    ),
    faqItem(
      'cred-2', 'credits', <Coins className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah Skincluv masih menyediakan fitur gratis?',
      ['gratis', 'akses gratis', 'kuota gratis'],
      renderFaqP(<>
        Ya. Skincluv berfokus pada alat pemeriksaan aturan dasar gratis (deterministik) yang tidak membutuhkan
        kartu kredit. Program check-in harian dan misi hadiah kredit lama sudah dihentikan secara resmi.
      </>)
    ),
    faqItem(
      'cred-3', 'credits', <Coins className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa yang terjadi jika kuota bulanan saya habis sebelum 30 hari?',
      ['kuota habis', 'tambah kuota', 'habis', 'saldo habis'],
      renderFaqP(<>
        Jika kamu masih memiliki saldo <strong className="text-foreground">AI Credits</strong>, sistem dapat memakainya
        atau kamu dapat melihat status paket terbaru di <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>.
      </>)
    ),
  ]
}
