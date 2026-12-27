// src/components/faq/appFaqData.tsx
// Data FAQ statis TSX (Invarian 22 zero-runtime-parser) terhubung konteks harga subscription_tiers.

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleHelp,
  CreditCard,
  Crown,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react'
import { Badge } from '@/components/ui'
import { SUPPORT_EMAIL } from '@/config/contact'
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
  { key: 'ai', label: 'Kepatuhan & INCI', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'privasi', label: 'Privasi & UU PDP', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'credits', label: 'Widget & Kuota', icon: <Store className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export const QUICK_SEARCH_CHIPS = [
  { label: 'Bebas Auto-Debit', query: 'auto debit', icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Paket Comply & Brand', query: 'comply', icon: <Crown className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Cek Regulasi BPOM', query: 'bpom', icon: <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Privasi (UU PDP)', query: 'privasi', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Hosted Widget', query: 'widget', icon: <Store className="h-3.5 w-3.5" aria-hidden="true" /> },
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
  ai: 'Kepatuhan & INCI',
  privasi: 'Privasi & UU PDP',
  credits: 'Widget & Kuota',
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
  const complyPrice = ctx.complyPriceText ? `${ctx.complyPriceText}/30 hari` : 'Rp 49.000/30 hari'
  const brandPrice = ctx.brandSuitePriceText ? `${ctx.brandSuitePriceText}/30 hari` : 'Rp 399.000/30 hari'

  return [
    faqItem(
      'pay-1', 'paket', <Zap className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah saldo rekening atau e-wallet saya akan terpotong otomatis tiap bulan?',
      ['auto debit', 'autodebit', 'langganan', 'tagihan', 'tripay', 'potong'],
      renderFaqP(<>
        <strong className="text-foreground">Tidak. Skincluv 100% bebas auto-debit.</strong> Sistem kami memakai{' '}
        <strong className="text-foreground">Prepaid 30-Day Pass</strong>: pembayaran hanya diproses satu kali saat checkout mandiri.
        Saat masa aktif berakhir, akun otomatis kembali ke akses dasar gratis dan widget publik berhenti tayang sampai diperpanjang.
      </>),
      true
    ),
    faqItem(
      'pay-2', 'paket', <Crown className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa perbedaan paket Skincluv Comply dan Skincluv Brand Suite?',
      ['early bird', 'comply', 'brand suite', 'paket', 'harga'],
      (
        <div className="flex flex-col gap-3">
          {renderFaqP(<>
            Pilih paket prabayar 30 hari sesuai kebutuhan operasionalmu di{' '}
            <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>:
          </>)}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-1 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3">
              <Badge variant="teal" size="sm">Skincluv Comply</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{complyPrice}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                100x/bln Tulis Ulang Aman (AI), cek skrip anti-AHR &amp; PerBPOM 18/2024, dan cek bentrok INCI.
              </span>
            </div>
            <div className="flex flex-col items-start gap-1 rounded-xl border border-gold-line bg-gold-soft/70 p-3">
              <Badge variant="gold" size="sm">Skincluv Brand Suite</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{brandPrice}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                1 Hosted Widget (/w/:brandSlug) hingga 30 SKU + QR PNG/SVG &amp; 300x/bln Tulis Ulang Aman (AI).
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
        kegagalan aktivasi layanan, maupun gangguan sistem kritis. Rincian lengkap terdapat pada{' '}
        <Link to="/refund-policy" className={LINK_CLS}>Kebijakan Pengembalian Dana</Link> atau kirim email ke{' '}
        <code className="rounded bg-muted px-1 py-0.5 text-xs">{SUPPORT_EMAIL}</code>.
      </>)
    ),
    faqItem(
      'ai-1', 'ai', <FlaskConical className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa saja yang diperiksa oleh Cek Skrip Anti-AHR & BPOM?',
      ['ahr', 'bpom', 'halal', 'tiktok', 'skrip', 'caption', 'live', 'overclaim'],
      renderFaqListBlock(
        <>Mesin Lapis 0 Skincluv memeriksa naskah secara deterministik (Rp 0 AI) terhadap 116 aturan regulasi aktif:</>,
        [
          'Overclaim kosmetik yang dilarang PerBPOM No. 3/2022 & PerBPOM No. 18/2024.',
          'Batas kadar bahan aktif dan bahan dilarang berdasarkan PerBPOM No. 25/2025.',
          'Pemicu penalti TikTok Shop AHR/CHR (klaim absolut, ajakan transaksi eksternal/nomor WA).',
          'Klaim halal tanpa rujukan sertifikat BPJPH aktif.',
        ]
      ),
      true
    ),
    faqItem(
      'ai-2', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara kerja Cek Bentrok Bahan INCI & Tulis Ulang Aman (AI)?',
      ['inci', 'bahan aktif', 'retinol', 'aha bha', 'rewrite', 'tulis ulang'],
      renderFaqP(<>
        Daftar komposisi INCI dicocokkan secara deterministik dengan basis data interaksi bahan dan batas PerBPOM
        25/2025. Untuk naskah promosi yang memiliki sorotan merah/kuning, tombol <strong className="text-foreground">Tulis Ulang Aman (AI)</strong>{' '}
        bersifat opsional dan hasil drafnya otomatis diperiksa ulang oleh 116 aturan sebelum ditampilkan.
      </>)
    ),
    faqItem(
      'ai-3', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah hasil analisis Skincluv setara dengan nasihat hukum resmi atau pemeriksaan dokter?',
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
      'priv-1', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana Skincluv melindungi privasi akun dan data pengguna?',
      ['privasi', 'uu pdp', 'keamanan', 'enkripsi', 'bocor', '18+'],
      renderFaqListBlock(
        <>Skincluv patuh penuh pada <strong className="text-foreground">UU Pelindungan Data Pribadi No. 27/2022</strong> &amp; <strong className="text-foreground">PP No. 33/2026</strong> (batas usia 18+):</>,
        [
          'Seluruh data akun, katalog brand, dan riwayat pemeriksaan diisolasi dengan Row Level Security (RLS) ketat.',
          'Akses operasional tim dibatasi melalui RBAC dan audit log tanpa akses ke data pribadi sensitif.',
          'Data pengguna tidak pernah dijual atau dipakai melatih model AI publik pihak ketiga.',
        ]
      ),
      true
    ),
    faqItem(
      'priv-2', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara menggunakan Hak untuk Dihapus (Right to be Forgotten)?',
      ['hapus akun', 'hapus data', 'right to be forgotten', 'lupa', 'musnahkan'],
      renderFaqP(<>
        Kamu dapat mengunduh salinan data, menghapus riwayat pemeriksaan, atau memusnahkan akun permanen langsung
        melalui <Link to="/privacy-center" className={LINK_CLS}>Pusat Privasi &amp; Data</Link>.
      </>)
    ),
    faqItem(
      'cred-1', 'credits', <Store className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara kerja Hosted Widget (/w/:brandSlug) dan batas 30 SKU?',
      ['widget', 'sku', 'qr', 'brand', 'link in bio', 'shopee', 'tiktok'],
      renderFaqP(<>
        Pemegang paket <strong className="text-foreground">Skincluv Brand Suite</strong> dapat mengelola hingga{' '}
        <strong className="text-foreground">30 SKU aktif</strong>, menghasilkan halaman publik{' '}
        <code>/w/nama-brand</code>, dan mengunduh QR Code PNG/SVG untuk kartu paket atau bio media sosial.
        Seluruh pencocokan tipe kulit, ibu hamil/menyusui, dan interaksi bahan berjalan Rp 0 AI.
      </>)
    ),
    faqItem(
      'cred-2', 'credits', <Zap className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Berapa kuota gratis harian dan bulanan yang tersedia?',
      ['gratis', 'akses gratis', 'kuota gratis', 'credits'],
      renderFaqP(<>
        Pengunjung tanpa login memperoleh <strong className="text-foreground">3x/hari</strong> pemeriksaan Lapis 0
        (Cek Skrip &amp; Cek Bentrok INCI). Setelah masuk OTP Email 6 digit, akun gratis juga mendapat{' '}
        <strong className="text-foreground">3x/bulan</strong> kuota Tulis Ulang Aman (AI).
      </>)
    ),
  ]
}
