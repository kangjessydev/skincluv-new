// src/components/privacy/PrivacySummarySheet.tsx
// Ringkasan Kebijakan Privasi Mobile Skincluv Sintesis sesuai UU PDP No. 27/2022 & Invarian 20.

import { Lock } from 'lucide-react'
import { BottomSheet, Button } from '@/components/ui'
import { PRIVACY_EMAIL } from '@/config/contact'

interface PrivacySummarySheetProps {
  isOpen: boolean
  onClose: () => void
}

const SUMMARY_POINTS = [
  {
    num: '01',
    title: 'Minimisasi Data & Mesin Deterministik (Rp 0 AI)',
    body: 'Pemeriksaan 116 aturan kepatuhan naskah, cek bentrok bahan INCI, dan Hosted Brand Widget berjalan deterministik tanpa menyimpan foto biometrik pengguna.',
  },
  {
    num: '02',
    title: 'Pemroses AI (Google Gemini) Opsional',
    body: 'Fitur Tulis Ulang Aman (AI) hanya dipanggil saat Anda mengkliknya secara eksplisit menggunakan Google Gemini, tanpa melatih model publik umum.',
  },
  {
    num: '03',
    title: 'Pemusnahan Dual-Track (Invarian 20)',
    body: 'Saat akun dihapus permanen, seluruh data akun, konfigurasi widget, kredensial login, serta berkas historis tersimpan dimusnahkan seketika, sementara catatan pembukuan kas Tripay dianonimkan (user_id NULL).',
  },
  {
    num: '04',
    title: 'Kontak Pelindungan Data (DPO)',
    body: `Hubungi ${PRIVACY_EMAIL} untuk permintaan hak pemilik data (estimasi respons maksimal 3 x 24 jam kerja).`,
  },
] as const

export function PrivacySummarySheet({ isOpen, onClose }: PrivacySummarySheetProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-brand-soft text-primary">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Kebijakan Privasi Skincluv</span>
        </span>
      }
      subtitle="Ringkasan kepatuhan UU Pelindungan Data Pribadi (UU PDP No. 27/2022)"
      footer={
        <div className="flex w-full flex-col gap-2">
          <Button variant="primary" size="sm" to="/privacy" block>
            Baca Dokumen Lengkap (/privacy)
          </Button>
          <Button variant="outline" size="sm" onClick={onClose} block>
            Tutup
          </Button>
        </div>
      }
    >
      <div className="divide-y divide-border/70">
        {SUMMARY_POINTS.map((point) => (
          <div key={point.num} className="space-y-1.5 py-3.5 first:pt-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-brand-soft px-1.5 text-[11px] font-extrabold text-brand-foreground tabular-nums">
                {point.num}
              </span>
              <h4 className="text-sm font-bold text-foreground">{point.title}</h4>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{point.body}</p>
          </div>
        ))}
      </div>
    </BottomSheet>
  )
}
