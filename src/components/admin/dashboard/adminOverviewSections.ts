import {
  Activity,
  BarChart3,
  BookMarked,
  BookOpen,
  Cpu,
  CreditCard,
  FileText,
  FlaskConical,
  Inbox,
  Layers,
  Package,
  Server,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { AdminPermissions } from '@/utils/adminPermissions'

export interface AdminOverviewCardConfig {
  id: string
  to?: string
  icon: LucideIcon
  iconVariantClass?: string
  ctaVariantClass?: string
  title: string
  description: string
  ctaLabel: string
  staticBadge?: boolean
}

export interface AdminOverviewSectionConfig {
  id: string
  title: string
  description: string
  cards: AdminOverviewCardConfig[]
}

export function buildAdminOverviewSections(perms: AdminPermissions): AdminOverviewSectionConfig[] {
  const sections: AdminOverviewSectionConfig[] = []

  if (perms.canSeeBusiness || perms.canSeeUsers) {
    const cards: AdminOverviewCardConfig[] = []
    if (perms.canSeeBusiness) {
      cards.push(
        {
          id: 'market-intelligence',
          to: '/admin/market-intelligence',
          icon: BarChart3,
          iconVariantClass: 'is-blue',
          ctaVariantClass: 'is-blue',
          title: 'Tren & Riset Pasar',
          description:
            'Demografi jenis kulit, top 10 keluhan terbanyak, dan matriks korelasi kebutuhan vs produk kosmetik (100% anonim).',
          ctaLabel: 'Lihat Riset Pasar',
        },
        {
          id: 'transactions',
          to: '/admin/transactions',
          icon: CreditCard,
          title: 'Riwayat Tagihan',
          description:
            'Catatan invoice pembayaran paket Tripay, status lunas, nominal omzet, dan sinkronisasi status transaksi.',
          ctaLabel: 'Buka Tagihan',
        },
        {
          id: 'financials',
          to: '/admin/financials',
          icon: TrendingUp,
          iconVariantClass: 'is-gold',
          ctaVariantClass: 'is-gold',
          title: 'Unit Economics AI',
          description:
            'Kalkulasi gross profit margin, perbandingan omzet vs biaya token LLM, deposit vendor, dan simulator promo.',
          ctaLabel: 'Analisis Finansial',
        },
        {
          id: 'pricing',
          to: '/admin/pricing',
          icon: Layers,
          iconVariantClass: 'is-purple',
          ctaVariantClass: 'is-purple',
          title: 'Paket Akses & AI Credits',
          description:
            'Atur tarif paket akses (Free, Glow, Pro), matriks kuota bulanan, dan biaya AI Credits per fitur.',
          ctaLabel: 'Kelola Paket',
        }
      )
    }

    if (perms.canSeeUsers) {
      cards.push(
        {
          id: 'users',
          to: '/admin/users',
          icon: Users,
          iconVariantClass: 'is-rose',
          ctaVariantClass: 'is-rose',
          title: 'Manajemen Pengguna',
          description:
            'Daftar akun pelanggan, paket akses aktif, saldo AI Credits, dan ringkasan bantuan CS bebas data biometrik.',
          ctaLabel: 'Kelola Pengguna',
        },
        {
          id: 'contact-inbox',
          to: '/admin/inbox',
          icon: Inbox,
          iconVariantClass: 'is-teal',
          ctaVariantClass: 'is-teal',
          title: 'Kotak Masuk Sahabat CS',
          description:
            'Baca pesan masuk dari formulir publik /contact, pantau kendala tagihan, dan perbarui status penanganan.',
          ctaLabel: 'Buka Kotak Masuk',
        }
      )
    }

    sections.push({
      id: 'business-crm',
      title: 'Bisnis, Finansial & Riset Pasar',
      description:
        'Pantau omzet tagihan, unit economics model AI, paket akses, riset pasar, dan manajemen pelanggan.',
      cards,
    })
  }

  if (perms.canSeeConfig) {
    sections.push({
      id: 'config',
      title: 'Konfigurasi Sistem AI & Operasional',
      description:
        'Atur model LLM, prompt engineering, katalog produk rekomendasi, dan gamifikasi Misi Glow.',
      cards: [
        {
          id: 'prompts',
          to: '/admin/prompts',
          icon: FileText,
          iconVariantClass: 'is-blue',
          ctaVariantClass: 'is-blue',
          title: 'Prompt & Fitur AI',
          description:
            'Atur system prompt aktif, riwayat versi prompt, dan catatan kalibrasi per fitur AI.',
          ctaLabel: 'Kelola Prompt',
        },
        {
          id: 'models',
          to: '/admin/models',
          icon: Cpu,
          title: 'Model & API Key',
          description:
            'Konfigurasi model LLM terdukung (Gemini, Claude, Groq) dan simpan API key terenkripsi ke Vault.',
          ctaLabel: 'Kelola Model',
        },
        {
          id: 'missions',
          to: '/admin/missions',
          icon: Target,
          iconVariantClass: 'is-gold',
          ctaVariantClass: 'is-gold',
          title: 'Misi Glow',
          description:
            'Kelola misi harian, mingguan, target pencapaian, cooldown, dan reward AI Credits pengguna.',
          ctaLabel: 'Kelola Misi',
        },
        {
          id: 'products',
          to: '/admin/products',
          icon: Package,
          iconVariantClass: 'is-rose',
          ctaVariantClass: 'is-rose',
          title: 'Produk Rekomendasi',
          description:
            'Katalog produk skincare terkurasi untuk rekomendasi engine AI di Scan Wajah dan Skinsistant.',
          ctaLabel: 'Kelola Produk',
        },
        {
          id: 'rbac-security',
          icon: ShieldCheck,
          iconVariantClass: 'is-purple',
          ctaVariantClass: 'is-emerald',
          title: 'Keamanan RBAC & Vault',
          description:
            'Sistem diamankan dengan PostgreSQL RLS granular, trigger audit otomatis, dan enkripsi Supabase Vault.',
          ctaLabel: 'Sistem Aktif & Terlindungi',
          staticBadge: true,
        },
      ],
    })
  }

  if (perms.canSeeAiBrain) {
    sections.push({
      id: 'ai-hub',
      title: 'AI Knowledge & Observability Hub',
      description:
        'Panduan ontologi produk, kamus bahan kosmetik, aturan interaksi deterministik, formula cache, dan log telemetri.',
      cards: [
        {
          id: 'handbook',
          to: '/admin/knowledge/handbook',
          icon: BookMarked,
          iconVariantClass: 'is-blue',
          ctaVariantClass: 'is-blue',
          title: 'Buku Panduan Fitur (Handbook)',
          description:
            'Ontologi resmi produk internal untuk mencegah Skinsistant salah scope fitur dan batas layanan.',
          ctaLabel: 'Kelola Panduan Fitur',
        },
        {
          id: 'ingredients',
          to: '/admin/knowledge/ingredients',
          icon: BookOpen,
          title: 'Kamus Bahan AI (Knowledge Base)',
          description:
            'Ensiklopedia bahan skincare, status regulasi BPOM, interaksi bahan, serta aturan kondisi kulit deterministik.',
          ctaLabel: 'Buka Kamus Bahan',
        },
        {
          id: 'formulas',
          to: '/admin/knowledge/formulas',
          icon: FlaskConical,
          iconVariantClass: 'is-rose',
          ctaVariantClass: 'is-rose',
          title: 'Formula & Semantic Cache',
          description:
            'Repositori formula produk yang menghemat token AI sekaligus menjaga konsistensi skor analisis komposisi.',
          ctaLabel: 'Lihat Formula Cache',
        },
        {
          id: 'logs',
          to: '/admin/logs',
          icon: Activity,
          iconVariantClass: 'is-gold',
          ctaVariantClass: 'is-gold',
          title: 'Log Metrik & Observabilitas',
          description:
            'Telemetri latensi, konsumsi token, diagnostik error AI, dan feedback tanpa mengekspos prompt pelanggan.',
          ctaLabel: 'Lihat Metrik & Log',
        },
      ],
    })
  }

  if (perms.isSuper) {
    sections.push({
      id: 'governance',
      title: 'Tata Kelola & Observabilitas Sistem',
      description:
        'Pusat audit tata kelola platform, jejak aktivitas staf, dan probe kesehatan layanan backend.',
      cards: [
        {
          id: 'audit-logs',
          to: '/admin/audit-logs',
          icon: ShieldCheck,
          iconVariantClass: 'is-purple',
          ctaVariantClass: 'is-purple',
          title: 'Audit Log Tata Kelola',
          description:
            'Jejak audit aktivitas staf admin, perubahan konfigurasi, mutasi harga, dan kepatuhan privasi UU PDP.',
          ctaLabel: 'Lihat Log Audit',
        },
        {
          id: 'system-health',
          to: '/admin/system-health',
          icon: Server,
          title: 'Status & Kesehatan Sistem',
          description:
            'Diagnostik langsung basis data Supabase, Cloud Storage, Google Gemini, Tavily, Tripay, dan telemetri 24 jam.',
          ctaLabel: 'Periksa Kesehatan Sistem',
        },
      ],
    })
  }

  return sections
}
