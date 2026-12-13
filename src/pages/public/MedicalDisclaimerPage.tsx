// src/pages/public/MedicalDisclaimerPage.tsx
// Halaman Penyangkalan Medis & Batasan Layanan Non-Terapeutik Skincluv (Invarian 19/22).

import { AlertTriangle, Scale, Stethoscope } from 'lucide-react'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { MEDICAL_DISCLAIMER_CLAUSES } from '@/components/legal/medicalDisclaimerClauses'

export default function MedicalDisclaimerPage() {
  return (
    <LegalDocumentShell
      badgeIcon={<Scale size={14} />}
      badgeLabel="Dokumen Kepatuhan Hukum & Kesehatan"
      title="Penyangkalan Medis & Batasan Layanan"
      lead="Standar transparansi hukum operasional non-terapeutik platform kecerdasan buatan Skincluv berdasarkan UU Kesehatan No. 17/2023 dan Permenkes No. 20/2019."
      updatedAt="Terakhir diperbarui: 13 Desember 2026"
      scopeText="Berlaku efektif bagi seluruh pengguna"
      tocTitle="Daftar Klausul"
      drawerPrompt="Pilih klausul untuk langsung melompat ke bagian yang dituju:"
      drawerIcon={<Scale size={18} className="cluv-text-teal" />}
      clauses={MEDICAL_DISCLAIMER_CLAUSES}
      calloutBanner={{
        variant: 'danger',
        icon: <AlertTriangle size={22} className="cluv-alert-icon" />,
        title: 'Bukan untuk Kondisi Darurat Medis',
        expandLabel: 'Lihat rincian darurat',
        collapseLabel: 'Tutup rincian darurat',
        message: (
          <>
            Jika Anda mengalami reaksi alergi anafilaktik, infeksi kulit bernanah parah, luka terbuka akut,
            pembengkakan wajah mendadak, atau sensasi terbakar hebat,{' '}
            <strong>segera hubungi 112/119 atau kunjungi Instalasi Gawat Darurat (IGD) fasilitas pelayanan kesehatan terdekat</strong>.
            Skincluv sama sekali tidak dapat digunakan untuk penanganan gawat darurat.
          </>
        ),
      }}
      sidebarNoteIcon={<Stethoscope size={16} className="cluv-text-teal cluv-flex-shrink-0 cluv-mt-0.5" />}
      sidebarNote="Butuh evaluasi medis pasti? Selalu konsultasikan dengan dokter spesialis dermatologi (Sp.DVE/Sp.KK)."
    />
  )
}
