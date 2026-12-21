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
  { key: 'ai', label: 'AI & Analisis Kulit', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'privasi', label: 'Privasi & UU PDP', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'credits', label: 'Credits & Misi', icon: <Coins className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export const QUICK_SEARCH_CHIPS = [
  { label: 'Bebas Auto-Debit', query: 'auto debit', icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Beda GLOW vs PRO', query: 'glow vs pro', icon: <Crown className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Foto Ditolak', query: 'foto ditolak', icon: <Camera className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'Privasi Foto (UU PDP)', query: 'privasi', icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
  { label: 'AI Credits Gratis', query: 'credits gratis', icon: <Coins className="h-3.5 w-3.5" aria-hidden="true" /> },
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
  ai: 'AI & Analisis Kulit',
  privasi: 'Privasi & UU PDP',
  credits: 'Credits & Misi',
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
  const glowBadge = ctx.glowPriceText ? `Skincluv GLOW (${ctx.glowPriceText})` : 'Skincluv GLOW'
  const glowSub = ctx.glowDailyText ? `Smart Starter (${ctx.glowDailyText}/hari)` : 'Tarif aktif 30 hari'
  const proBadge = ctx.proPriceText ? `Skincluv PRO (${ctx.proPriceText})` : 'Skincluv PRO'
  const proSub = ctx.proDailyText ? `Paket Populer (${ctx.proDailyText}/hari)` : 'Tarif aktif 30 hari'

  return [
    faqItem(
      'pay-1', 'paket', <Zap className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apakah saldo rekening atau e-wallet saya akan terpotong otomatis tiap bulan?',
      ['auto debit', 'autodebit', 'langganan', 'tagihan', 'tripay', 'potong'],
      renderFaqP(<>
        <strong className="text-foreground">Tidak. Skincluv 100% bebas auto-debit.</strong> Sistem kami memakai{' '}
        <strong className="text-foreground">Prepaid 30-Day Pass</strong>: pembayaran hanya diproses satu kali saat checkout mandiri melalui
        Tripay. Saat masa aktif berakhir, akun otomatis kembali ke tier Free tanpa denda atau tagihan susulan.
      </>),
      true
    ),
    faqItem(
      'pay-2', 'paket', <Crown className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa perbedaan utama antara paket Skincluv GLOW dan Skincluv PRO?',
      ['glow', 'pro', 'premium', 'beda', 'harga', 'perbedaan', 'kuota'],
      (
        <div className="flex flex-col gap-3">
          {renderFaqP(<>
            Keduanya adalah paket akses prabayar 30 hari dengan akses seluruh fitur AI Skincluv. Perbedaan utamanya
            ada pada kapasitas Universal AI bulanan (lihat detail di{' '}
            <Link to="/paket" className={LINK_CLS}>Paket Akses</Link>):
          </>)}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-1 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3">
              <Badge variant="teal" size="sm">{glowBadge}</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{glowSub}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground tabular-nums">
                {ctx.glowQuotaText} untuk Analisis Kulit, Komposisi &amp; Skinsistant AI.
              </span>
            </div>
            <div className="flex flex-col items-start gap-1 rounded-xl border border-gold-line bg-gold-soft/70 p-3">
              <Badge variant="gold" size="sm">{proBadge}</Badge>
              <span className="mt-1 text-xs font-bold text-foreground tabular-nums">{proSub}</span>
              <span className="text-[11px] leading-relaxed text-muted-foreground tabular-nums">
                {ctx.proQuotaText} + pencarian web edukasi skincare pada Skinsistant AI.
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
        Pembelian paket akses bersifat final kecuali terjadi pemotongan saldo ganda (<em>double charge</em>) atau
        kegagalan aktivasi akibat kendala gateway pembayaran. Pengajuan dikirim ke{' '}
        <code className="rounded bg-muted px-1 py-0.5 text-xs">support@skincluv.com</code> disertai bukti mutasi &amp; referensi tagihan.
      </>)
    ),
    faqItem(
      'pay-5', 'paket', <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Dapatkah saya upgrade dari paket GLOW ke PRO sebelum masa aktif berakhir?',
      ['upgrade', 'pindah', 'naik', 'glow ke pro', 'tambah'],
      renderFaqP(<>
        Bisa! Pilih paket tujuan di <Link to="/paket" className={LINK_CLS}>Paket Akses</Link> kapan saja. Backend
        otomatis menghitung nilai sisa masa aktif secara proporsional (<em>prorata</em>) dan memperbarui kuota sesuai paket barumu.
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
        <>Pada paket GLOW / PRO, setiap permintaan fitur AI terpadu memotong <strong className="text-foreground">1 Kuota Universal AI</strong>. Sementara jika memakai saldo <strong className="text-foreground">AI Credits</strong>, biaya mengikuti tarif tiap fitur di server:</>,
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
      'Apakah hasil analisis Skincluv setara dengan pemeriksaan dokter spesialis kulit?',
      ['dokter', 'kesehatan', 'hukum', 'edukasi', 'kecantikan'],
      renderFaqP(<>
        <strong className="text-foreground">Bukan.</strong> Sesuai regulasi yang berlaku, Skincluv beroperasi sebagai panduan perawatan kulit
        mandiri berbasis AI yang bersifat edukatif (pemetaan kondisi visual kelembapan, sebum, pori &amp; kecocokan
        komposisi). Skincluv tidak memberikan evaluasi kesehatan maupun anjuran pengobatan, dan bukan pengganti
        konsultasi dokter spesialis kulit.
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
      'Apa perbedaan antara AI Credits dengan Kuota Universal AI?',
      ['credits', 'koin', 'kuota', 'misi', 'beda credits'],
      renderFaqP(<>
        <strong className="text-foreground">Kuota Universal AI</strong> berasal dari paket prabayar aktif (GLOW atau PRO) selama siklus 30 hari,
        sedangkan <strong className="text-foreground">AI Credits</strong> adalah saldo permanen dari{' '}
        <Link to="/missions" className={LINK_CLS}>Misi Glow</Link> yang otomatis menjadi cadangan saat paket tidak aktif.
      </>)
    ),
    faqItem(
      'cred-2', 'credits', <Coins className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Bagaimana cara mengumpulkan AI Credits gratis setiap hari?',
      ['credits gratis', 'klaim hadiah', 'misi harian', 'koin gratis'],
      renderFaqP(<>
        Buka <Link to="/missions" className={LINK_CLS}>Misi Glow</Link>, selesaikan misi aktif harian/mingguan
        (check-in harian, analisis kulit, lengkapi profil), lalu tekan{' '}
        <strong className="text-foreground">&quot;Klaim Hadiah&quot;</strong> sesuai reward di halaman misi.
      </>)
    ),
    faqItem(
      'cred-3', 'credits', <Coins className="h-[18px] w-[18px]" aria-hidden="true" />,
      'Apa yang terjadi jika Kuota Universal AI bulanan saya habis sebelum 30 hari?',
      ['kuota habis', 'tambah kuota', 'habis', 'saldo habis'],
      renderFaqP(<>
        Sistem otomatis beralih memakai saldo <strong className="text-foreground">AI Credits</strong> dari Misi Glow, atau kamu dapat
        memperpanjang / upgrade lewat <Link to="/paket" className={LINK_CLS}>Paket Akses</Link> kapan saja ({ctx.proQuotaText}).
      </>)
    ),
  ]
}
