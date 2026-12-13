// src/pages/public/TermsPage.tsx
// Syarat dan Ketentuan Layanan Resmi Skincluv (Invarian 18/19/22/23).

import { AlertCircle, HelpCircle, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { TERMS_CLAUSES } from '@/components/legal/termsClauses'

export default function TermsPage() {
  return (
    <LegalDocumentShell
      badgeIcon={<Scale size={14} />}
      badgeLabel="Dokumen Perjanjian Pengguna"
      title="Syarat dan Ketentuan Layanan"
      lead="Perjanjian hukum yang mengikat antara Anda sebagai pengguna dengan pengembang platform Skincluv terkait akses, fitur komputasi AI, sistem pembayaran, dan batasan tanggung jawab."
      updatedAt="Terakhir diperbarui: 13 Desember 2026"
      scopeText="Berlaku untuk seluruh pengguna Skincluv"
      tocTitle="Daftar Bagian"
      drawerPrompt="Pilih bagian untuk langsung melompat ke konten yang dituju:"
      drawerIcon={<Scale size={18} className="cluv-text-teal" />}
      clauses={TERMS_CLAUSES}
      calloutBanner={{
        variant: 'warning',
        icon: <AlertCircle size={22} className="cluv-alert-icon" />,
        title: 'Pemberitahuan Non-Terapeutik & Batasan Layanan',
        expandLabel: 'Lihat ringkasan batasan',
        collapseLabel: 'Tutup ringkasan batasan',
        message: (
          <>
            Skincluv adalah software edukasi kosmetik berbasis kecerdasan buatan (AI), bukan fasilitas pelayanan
            kesehatan dan bukan penyedia telemedisin klinis. Seluruh hasil analisis BUKAN diagnosis medis. Baca
            selengkapnya di{' '}
            <Link to="/medical-disclaimer" className="cluv-link is-underline">Penyangkalan Medis Resmi</Link>.
          </>
        ),
      }}
      sidebarNoteIcon={<HelpCircle size={16} className="cluv-text-teal cluv-flex-shrink-0 cluv-mt-0.5" />}
      sidebarNote={
        <>
          Pertanyaan seputar ketentuan hukum? Kunjungi menu{' '}
          <Link to="/contact" className="cluv-link">Bantuan &amp; Kontak</Link>.
        </>
      }
    />
  )
}
