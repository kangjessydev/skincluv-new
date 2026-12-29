// src/components/faq/appFaqData.tsx
// Data FAQ statis TSX untuk halaman bantuan dalam aplikasi (ramah beauty seller, bebas jargon IT).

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
  { key: 'paket', label: 'Paket & Pembayaran', icon: <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'ai', label: 'Cek Skrip & Bahan', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'privasi', label: 'Privasi Akun', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'credits', label: 'Link Toko & Kuota', icon: <Store className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export const QUICK_SEARCH_CHIPS = [
  { label: 'Bebas Potong Otomatis', query: 'otomatis', icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Paket Comply & Brand', query: 'comply', icon: <Crown className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Aturan BPOM', query: 'bpom', icon: <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Privasi Akun', query: 'privasi', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Link Toko', query: 'link toko', icon: <Store className="h-3.5 w-3.5" aria-hidden="true" /> },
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
  paket: 'Paket & Pembayaran',
  ai: 'Cek Skrip & Bahan',
  privasi: 'Privasi Akun',
  credits: 'Link Toko & Kuota',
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
      'Apakah saldo rekening atau e-wallet akan terpotong otomatis tiap bulan?',
      ['auto debit', 'autodebit', 'otomatis', 'langganan', 'tagihan', 'tripay', 'potong'],
      renderFaqP(<>
        <strong className="text-foreground">Tidak pernah.</strong> Semua paket Skincluv berlaku{' '}
        <strong className="text-foreground">sekali bayar untuk 30 hari</strong>. Saat masa aktif
        habis, akun otomatis kembali ke paket gratis dan Link Konsultasi Toko berhenti tayang sampai
        kamu perpanjang sendiri.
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
            Pilih paket 30 hari sesuai kebutuhanmu di{' '}
            <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>:
          </>)}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-1 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3">
              <Badge variant="teal" size="sm">Skincluv Comply</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{complyPrice}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                100x/bln Tulis Ulang Aman (AI), cek skrip aman tayang, dan cek bentrok bahan skincare.
              </span>
            </div>
            <div className="flex flex-col items-start gap-1 rounded-xl border border-gold-line bg-gold-soft/70 p-3">
              <Badge variant="gold" size="sm">Skincluv Brand Suite</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{brandPrice}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground">
                Link Konsultasi Toko hingga 30 produk + QR Code siap cetak &amp; 300x/bln Tulis Ulang Aman (AI).
              </span>
            </div>
          </div>
        </div>
      ),
      true
    ),
    faqItem(
      'pay-3', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana jika pembayaran QRIS atau Virtual Account belum berubah jadi Lunas?',
      ['qris', 'va', 'bca', 'mandiri', 'bri', 'pending', 'menunggu', 'tripay', 'pembayaran', 'verifikasi'],
      renderFaqListBlock(
        'Biasanya status langsung berubah dalam beberapa detik setelah bayar. Kalau masih tertahan:',
        [
          <>Buka <Link to="/transactions" className={LINK_CLS}>Riwayat Tagihan</Link>, pilih transaksimu, lalu klik <strong className="text-foreground">&quot;Cek Status Pembayaran&quot;</strong>.</>,
          'Pastikan nominal yang dibayar sudah sesuai persis dengan instruksi.',
          <>Jika masih belum berubah, hubungi tim bantuan dengan menyertakan nomor tagihan (contoh: <code className="rounded bg-muted px-1 py-0.5 text-xs">INV-...</code>).</>,
        ]
      )
    ),
    faqItem(
      'pay-4', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah pembayaran bisa dikembalikan (Refund)?',
      ['refund', 'kembali', 'dana', 'batal', 'uang'],
      renderFaqP(<>
        Bisa. Sesuai UU Perlindungan Konsumen No. 8/1999, pengembalian dana diproses untuk kondisi
        pembayaran ganda atau paket gagal aktif karena kendala di sisi kami. Cek detailnya di{' '}
        <Link to="/refund-policy" className={LINK_CLS}>Kebijakan Pengembalian Dana</Link> atau email
        ke <code className="rounded bg-muted px-1 py-0.5 text-xs">{SUPPORT_EMAIL}</code>.
      </>)
    ),
    faqItem(
      'ai-1', 'ai', <FlaskConical className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa saja yang diperiksa saat saya cek skrip jualan?',
      ['ahr', 'bpom', 'halal', 'tiktok', 'shopee', 'skrip', 'caption', 'live', 'overclaim'],
      renderFaqListBlock(
        <>Skincluv membantu mengecek naskah LIVE, caption, dan deskripsi produk dari hal-hal yang sering bikin kena teguran:</>,
        [
          'Klaim berlebihan yang dilarang PerBPOM No. 3/2022 & PerBPOM No. 18/2024.',
          'Batas kadar bahan aktif dan bahan dilarang sesuai PerBPOM No. 25/2025.',
          'Pemicu pelanggaran TikTok Shop & Shopee (janji hasil instan, ajakan transaksi ke luar/nomor WA).',
          'Klaim halal tanpa nomor sertifikat BPJPH aktif.',
        ]
      ),
      true
    ),
    faqItem(
      'ai-2', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara kerja Cek Bahan Skincare & Tulis Ulang Aman (AI)?',
      ['inci', 'bahan aktif', 'retinol', 'aha bha', 'rewrite', 'tulis ulang'],
      renderFaqP(<>
        Daftar bahan yang kamu tempel dicocokkan langsung dengan panduan interaksi bahan aktif dan
        batas aman BPOM. Kalau naskah jualanmu punya bagian berisiko, klik tombol{' '}
        <strong className="text-foreground">Tulis Ulang Aman (AI)</strong> agar dirapikan otomatis
        dan langsung dicek ulang sebelum kamu pakai.
      </>)
    ),
    faqItem(
      'ai-3', 'ai', <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah hasil cek Skincluv menggantikan nasihat hukum atau dokter kulit?',
      ['dokter', 'kesehatan', 'hukum', 'edukasi', 'kecantikan', 'bpom'],
      renderFaqP(<>
        <strong className="text-foreground">Tidak.</strong> Hasil cek di Skincluv bersifat panduan
        edukatif berbasis referensi regulasi (<strong>UU Kesehatan No. 17/2023</strong>,{' '}
        <strong>Kepmenkes No. HK.01.07/MENKES/951/2026</strong>,{' '}
        <strong>PerBPOM No. 3/2022</strong>, <strong>PerBPOM No. 18/2024</strong>, dan{' '}
        <strong>PerBPOM No. 25/2025</strong>), bukan nasihat hukum resmi, bukan jaminan mutlak bebas
        penalti platform, dan bukan pengganti dokter spesialis kulit.
      </>)
    ),
    faqItem(
      'priv-1', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana Skincluv menjaga keamanan data akun saya?',
      ['privasi', 'uu pdp', 'keamanan', 'bocor', '18+'],
      renderFaqListBlock(
        <>Skincluv mematuhi <strong className="text-foreground">UU Pelindungan Data Pribadi No. 27/2022</strong> &amp; <strong className="text-foreground">PP No. 33/2026</strong> (batas usia 18+):</>,
        [
          'Data akun, katalog toko, dan riwayatmu tersimpan terpisah khusus untuk akunmu sendiri.',
          'Akses tim internal dibatasi ketat sesuai tugas masing-masing.',
          'Data kamu tidak pernah dijual atau dipakai untuk melatih AI publik.',
        ]
      ),
      true
    ),
    faqItem(
      'priv-2', 'privasi', <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara menghapus akun secara permanen?',
      ['hapus akun', 'hapus data', 'lupa', 'musnahkan'],
      renderFaqP(<>
        Kamu bisa mengunduh salinan data atau menghapus akun secara permanen langsung dari halaman{' '}
        <Link to="/privacy-center" className={LINK_CLS}>Privasi Akun</Link>.
      </>)
    ),
    faqItem(
      'cred-1', 'credits', <Store className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara kerja Link Konsultasi Toko dan batas 30 produk?',
      ['widget', 'link toko', 'produk', 'sku', 'qr', 'brand', 'bio', 'shopee', 'tiktok'],
      renderFaqP(<>
        Dengan paket <strong className="text-foreground">Skincluv Brand Suite</strong>, kamu bisa
        menambahkan hingga <strong className="text-foreground">30 produk</strong> ke Link Konsultasi
        Toko dan mengunduh QR Code siap cetak untuk kartu ucapan paket, brosur, atau bio IG/TikTok.
        Hindari menaruh link luar di chat/deskripsi Shopee &amp; TikTok Shop agar tokomu tetap aman.
      </>)
    ),
    faqItem(
      'cred-2', 'credits', <Zap className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Berapa kuota gratis harian dan bulanan yang saya dapat?',
      ['gratis', 'akses gratis', 'kuota', 'kuota gratis'],
      renderFaqP(<>
        Tanpa login, kamu bisa cek skrip dan cek bahan gratis{' '}
        <strong className="text-foreground">3x/hari</strong>. Setelah masuk cepat pakai kode email,
        akun gratis juga dapat <strong className="text-foreground">3x/bulan</strong> kuota Tulis
        Ulang Aman (AI).
      </>)
    ),
  ]
}
