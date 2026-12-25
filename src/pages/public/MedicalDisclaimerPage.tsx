// src/pages/public/MedicalDisclaimerPage.tsx
// Halaman Penyangkalan Medis & Batasan Layanan Non-Terapeutik Skincluv (Invarian 19/22).

import { AlertTriangle, Scale, Stethoscope } from 'lucide-react'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { MEDICAL_DISCLAIMER_CLAUSES } from '@/components/legal/medicalDisclaimerClauses'

export default function MedicalDisclaimerPage() {
  return (
    <LegalDocumentShell
      badgeIcon={<Scale className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Dokumen Kepatuhan Hukum & Kesehatan"
      title="Penyangkalan Medis & Batasan Layanan"
      lead="Alat bantu pre-check edukatif berbasis referensi regulasi (UU Kesehatan No. 17/2023, Kepmenkes No. HK.01.07/MENKES/951/2026, PerBPOM No. 3/2022, PerBPOM No. 18/2024, dan PerBPOM No. 25/2025), bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform."
      updatedAt="Terakhir diperbarui: 25 Desember 2026"
      scopeText="Berlaku efektif bagi seluruh pengguna"
      tocTitle="Daftar Klausul"
      drawerPrompt="Pilih klausul untuk langsung melompat ke bagian yang dituju:"
      drawerIcon={<Scale className="h-[18px] w-[18px] text-primary" aria-hidden="true" />}
      clauses={MEDICAL_DISCLAIMER_CLAUSES}
      calloutBanner={{
        variant: 'danger',
        icon: <AlertTriangle className="h-5 w-5" aria-hidden="true" />,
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
      sidebarNoteIcon={<Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
      sidebarNote="Butuh evaluasi medis pasti? Selalu konsultasikan dengan dokter spesialis dermatologi (Sp.DVE/Sp.KK)."
    />
  )
}
