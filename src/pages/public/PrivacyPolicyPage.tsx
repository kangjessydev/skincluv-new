// src/pages/public/PrivacyPolicyPage.tsx
// Kebijakan Privasi Resmi Skincluv (Invarian 4, 16, 19, 20, 22, 23).

import { Database, EyeOff, HelpCircle, Lock, ShieldCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { PRIVACY_CLAUSES } from '@/components/legal/privacyPolicyClauses'

const COMMITMENT_CARDS = [
  {
    icon: Lock,
    title: 'Minimisasi Data Biometrik',
    body: 'Foto wajah diproses secara terenkripsi per sesi tanpa URL gambar permanen, dilengkapi hash SHA-256 dan kontrol Row Level Security.',
  },
  {
    icon: Trash2,
    title: (
      <>
        Hak untuk Dihapus (<em>Right to be Forgotten</em>)
      </>
    ),
    body: 'Pengguna memegang kendali penuh untuk menghapus riwayat analisis kulit, percakapan AI, atau akun permanen lewat Pusat Privasi & Data.',
  },
  {
    icon: EyeOff,
    title: 'Tanpa Penjualan Data ke Pihak Ketiga',
    body: 'Data profil dan foto Anda tidak pernah diperjualbelikan kepada broker data, biro periklanan, atau pihak eksternal mana pun.',
  },
  {
    icon: Database,
    title: 'Pemisahan Transaksi Finansial',
    body: 'Data kas Tripay dipisahkan dari data biometrik untuk kepatuhan hukum pembukuan tanpa mempertahankan tautan identitas akun terhapus.',
  },
] as const

export default function PrivacyPolicyPage() {
  const commitmentsSlot = (
    <div className="cluv-grid cols-2 cluv-mb-6">
      {COMMITMENT_CARDS.map((card) => {
        const Icon = card.icon
        return (
          <div key={card.body} className="cluv-card is-row is-compact">
            <div className="cluv-card-icon-wrap is-teal">
              <Icon size={20} />
            </div>
            <div>
              <h3 className="cluv-title-card is-sm">{card.title}</h3>
              <p className="cluv-caption cluv-text-muted cluv-line-normal">{card.body}</p>
            </div>
          </div>
        )
      })}
    </div>
  )

  return (
    <LegalDocumentShell
      badgeIcon={<ShieldCheck size={14} />}
      badgeLabel="Kepatuhan UU PDP No. 27/2022"
      title="Kebijakan Privasi & Perlindungan Data Biometrik"
      lead="Standar tata kelola, pemrosesan, perlindungan data pribadi spesifik (data biometrik wajah), dan jaminan hak pengguna sesuai Undang-Undang Pelindungan Data Pribadi Republik Indonesia."
      updatedAt="Terakhir diperbarui: 13 Desember 2026"
      scopeText="Berlaku untuk seluruh pengguna Skincluv"
      tocTitle="Daftar Klausul"
      drawerPrompt="Pilih klausul untuk langsung melompat ke bagian yang dituju:"
      drawerIcon={<ShieldCheck size={18} className="cluv-text-teal" />}
      clauses={PRIVACY_CLAUSES}
      beforeLayoutSlot={commitmentsSlot}
      sidebarNoteIcon={<HelpCircle size={16} className="cluv-text-teal cluv-flex-shrink-0 cluv-mt-0.5" />}
      sidebarNote={
        <>
          Ingin mengajukan hak privasi? Hubungi tim DPO kami di{' '}
          <Link to="/contact" className="cluv-link">Kontak Resmi</Link>.
        </>
      }
    />
  )
}
