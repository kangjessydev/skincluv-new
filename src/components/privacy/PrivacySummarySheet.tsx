// src/components/privacy/PrivacySummarySheet.tsx
// Ringkasan Kebijakan Privasi Mobile sesuai UU PDP No. 27/2022.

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
    title: 'Data Minimal & Tanpa Foto Wajah',
    body: 'Fitur cek skrip, cek bahan skincare, dan Link Konsultasi Toko bekerja dari teks yang kamu masukkan tanpa menyimpan foto wajahmu.',
  },
  {
    num: '02',
    title: 'Tulis Ulang AI Hanya Saat Diminta',
    body: 'Fitur Tulis Ulang Aman (AI) hanya berjalan saat kamu menekan tombolnya, dan naskahmu tidak dipakai melatih AI publik.',
  },
  {
    num: '03',
    title: 'Hapus Akun Permanen Kapan Saja',
    body: 'Saat akun dihapus permanen, seluruh data akun, Link Konsultasi Toko, dan berkas tersimpan ikut dihapus. Catatan transaksi tetap disimpan secara anonim sesuai aturan perpajakan.',
  },
  {
    num: '04',
    title: 'Kontak Privasi Data',
    body: `Hubungi ${PRIVACY_EMAIL} untuk pertanyaan seputar data pribadimu (balasan maksimal 3 x 24 jam kerja).`,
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
      subtitle="Ringkasan cara kami melindungi data akunmu"
      footer={
        <div className="flex w-full flex-col gap-2">
          <Button variant="primary" size="sm" to="/privacy" block>
            Baca Dokumen Lengkap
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
