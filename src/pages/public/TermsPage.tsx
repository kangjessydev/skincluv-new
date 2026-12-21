// src/pages/public/TermsPage.tsx
// Syarat dan Ketentuan Layanan Resmi Skincluv (Invarian 18/19/22/23).

import { AlertCircle, HelpCircle, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { TERMS_CLAUSES } from '@/components/legal/termsClauses'

export default function TermsPage() {
  return (
    <LegalDocumentShell
      badgeIcon={<Scale className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Dokumen Perjanjian Pengguna"
      title="Syarat dan Ketentuan Layanan"
      lead="Perjanjian hukum yang mengikat antara Anda sebagai pengguna dengan pengembang platform Skincluv terkait akses, fitur komputasi AI, sistem pembayaran, dan batasan tanggung jawab."
      updatedAt="Terakhir diperbarui: 13 Desember 2026"
      scopeText="Berlaku untuk seluruh pengguna Skincluv"
      tocTitle="Daftar Bagian"
      drawerPrompt="Pilih bagian untuk langsung melompat ke konten yang dituju:"
      drawerIcon={<Scale className="h-[18px] w-[18px] text-primary" aria-hidden="true" />}
      clauses={TERMS_CLAUSES}
      calloutBanner={{
        variant: 'warning',
        icon: <AlertCircle className="h-5 w-5" aria-hidden="true" />,
        title: 'Pemberitahuan Non-Terapeutik & Batasan Layanan',
        expandLabel: 'Lihat ringkasan batasan',
        collapseLabel: 'Tutup ringkasan batasan',
        message: (
          <>
            Skincluv adalah software edukasi kosmetik berbasis kecerdasan buatan (AI), bukan fasilitas pelayanan
            kesehatan dan bukan penyedia telemedisin klinis. Seluruh hasil analisis BUKAN diagnosis medis. Baca
            selengkapnya di{' '}
            <Link to="/medical-disclaimer" className="underline">
              Penyangkalan Medis Resmi
            </Link>
            .
          </>
        ),
      }}
      sidebarNoteIcon={<HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
      sidebarNote={
        <>
          Pertanyaan seputar ketentuan hukum? Kunjungi menu{' '}
          <Link to="/contact">Bantuan &amp; Kontak</Link>.
        </>
      }
    />
  )
}
