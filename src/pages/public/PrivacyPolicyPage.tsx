// src/pages/public/PrivacyPolicyPage.tsx
// Kebijakan Privasi Resmi Skincluv (Invarian 4, 16, 19, 20, 22, 23).

import { Database, EyeOff, HelpCircle, Lock, ShieldCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { PRIVACY_CLAUSES } from '@/components/legal/privacyPolicyClauses'
import { Card } from '@/components/ui'

const COMMITMENT_CARDS = [
  {
    icon: Lock,
    title: 'Minimisasi Data & Non-Biometrik',
    body: 'Pemindaian biometrik wajah dinonaktifkan sesuai PP No. 33/2026; seluruh data akun & katalog diisolasi ketat dengan enkripsi TLS 1.3 dan Row Level Security.',
  },
  {
    icon: Trash2,
    title: (
      <>
        Hak untuk Dihapus (<em>Right to be Forgotten</em>)
      </>
    ),
    body: 'Pengguna memegang kendali penuh untuk menghapus riwayat pemeriksaan, arsip data lama, atau akun permanen lewat Pusat Privasi & Data.',
  },
  {
    icon: EyeOff,
    title: 'Tanpa Penjualan Data ke Pihak Ketiga',
    body: 'Data profil, naskah promosi, dan katalog brand Anda tidak pernah diperjualbelikan kepada broker data, biro periklanan, atau pihak eksternal mana pun.',
  },
  {
    icon: Database,
    title: 'Pemisahan Transaksi Finansial',
    body: 'Data kas Tripay dipisahkan dari identitas akun terhapus untuk kepatuhan hukum pembukuan tanpa mempertahankan tautan data pribadi.',
  },
] as const

export default function PrivacyPolicyPage() {
  const commitmentsSlot = (
    <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      {COMMITMENT_CARDS.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.body} padding="sm" className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-bold text-foreground">{card.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{card.body}</p>
            </div>
          </Card>
        )
      })}
    </div>
  )

  return (
    <LegalDocumentShell
      badgeIcon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Kepatuhan UU PDP No. 27/2022"
      title="Kebijakan Privasi & Pelindungan Data Pribadi"
      lead="Standar tata kelola, pemrosesan, minimisasi data pribadi, dan jaminan hak pengguna sesuai Undang-Undang Pelindungan Data Pribadi No. 27/2022 dan PP No. 33/2026."
      updatedAt="Terakhir diperbarui: 27 Desember 2026"
      scopeText="Berlaku untuk seluruh pengguna Skincluv"
      tocTitle="Daftar Klausul"
      drawerPrompt="Pilih klausul untuk langsung melompat ke bagian yang dituju:"
      drawerIcon={<ShieldCheck className="h-[18px] w-[18px] text-primary" aria-hidden="true" />}
      clauses={PRIVACY_CLAUSES}
      beforeLayoutSlot={commitmentsSlot}
      sidebarNoteIcon={<HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
      sidebarNote={
        <>
          Ingin mengajukan hak privasi? Hubungi tim DPO kami di{' '}
          <Link to="/contact">Kontak Resmi</Link>.
        </>
      }
    />
  )
}
