// src/components/privacy/PrivacySummarySheet.tsx
// Ringkasan Kebijakan Privasi Mobile yang sinkron dengan Migration 088 (Gemini) & Invarian 4/20.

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
    title: 'Data Biometrik & Isolasi Storage',
    body: 'Foto wajah dienkripsi saat transit & simpan, disimpan terisolasi di private bucket ber-RLS ketat, dan tidak dapat diakses tim operasional.',
  },
  {
    num: '02',
    title: 'Pemroses AI (Google Gemini) & Privasi Search',
    body: 'Analisis dijalankan melalui Google Gemini (tidak melatih model publik umum). Pencarian web Tavily hanya menerima kueri bahan skincare ter-sanitasi tanpa kata ganti pribadi.',
  },
  {
    num: '03',
    title: 'Memori Percakapan AI (Invarian 4 UU PDP)',
    body: 'Menonaktifkan izin memori akan langsung membersihkan catatan ingatan dan ringkasan percakapan AI Anda secara atomik tanpa mengunci sesi obrolan manual.',
  },
  {
    num: '04',
    title: 'Pemusnahan Dual-Track (Invarian 20)',
    body: 'Saat akun dihapus permanen, seluruh data biometrik, scan komposisi, profil kulit, memori AI, dan kredensial login dimusnahkan, sementara catatan kas Tripay dianonimkan (user_id NULL).',
  },
  {
    num: '05',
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
