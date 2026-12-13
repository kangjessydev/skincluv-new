// src/components/privacy/PrivacySummarySheet.tsx
// Ringkasan Kebijakan Privasi Mobile yang sinkron dengan Migration 088 (Gemini) & Invarian 4/20.

import { Lock } from 'lucide-react'
import { BottomSheet, Button } from '@/components/ui'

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
    body: 'Hubungi privacy@skincluv.com atau support@skincluv.com untuk permintaan hak pemilik data (estimasi respons maksimal 3 x 24 jam kerja).',
  },
] as const

export function PrivacySummarySheet({ isOpen, onClose }: PrivacySummarySheetProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="cluv-flex-row cluv-items-center cluv-gap-2.5">
          <div className="cluv-card-icon-wrap is-sm is-teal">
            <Lock size={16} />
          </div>
          <span>Kebijakan Privasi Skincluv</span>
        </div>
      }
      subtitle="Ringkasan kepatuhan UU Pelindungan Data Pribadi (UU PDP No. 27/2022)"
    >
      <div className="cluv-reader cluv-py-2">
        {SUMMARY_POINTS.map((point) => (
          <div key={point.num} className="cluv-reader-section">
            <div className="cluv-reader-header">
              <span className="cluv-reader-num">{point.num}</span>
              <h4 className="cluv-reader-title">{point.title}</h4>
            </div>
            <p className="cluv-reader-desc">{point.body}</p>
          </div>
        ))}

        <div className="cluv-flex-col cluv-gap-2 cluv-pt-2">
          <Button variant="primary" size="sm" to="/privacy" block>
            Baca Dokumen Lengkap (/privacy)
          </Button>
          <Button variant="outline" size="sm" onClick={onClose} block>
            Tutup
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
