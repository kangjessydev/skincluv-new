// src/pages/public/RefundPolicyPage.tsx
// Kebijakan Pengembalian Dana & Pembatalan Transaksi Skincluv (Invarian 17/18/22/23).

import { HelpCircle, RotateCcw, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LegalDocumentShell } from '@/components/legal/LegalDocumentShell'
import { REFUND_POLICY_CLAUSES } from '@/components/legal/refundPolicyClauses'

export default function RefundPolicyPage() {
  return (
    <LegalDocumentShell
      badgeIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Standar Transaksi & Konsumen Tripay"
      title="Kebijakan Pengembalian Dana & Pembatalan Transaksi"
      lead={
        <>
          Transparansi hak konsumen dan tata kelola pengembalian dana (<em>refund</em>) transaksi digital sesuai UU
          Perlindungan Konsumen No. 8/1999 dan standar gerbang pembayaran resmi.
        </>
      }
      updatedAt="Terakhir diperbarui: 13 Desember 2026"
      scopeText="Berlaku untuk seluruh transaksi Tripay"
      tocTitle="Daftar Klausul"
      drawerPrompt="Pilih klausul untuk langsung melompat ke bagian yang dituju:"
      drawerIcon={<RotateCcw className="h-[18px] w-[18px] text-primary" aria-hidden="true" />}
      clauses={REFUND_POLICY_CLAUSES}
      calloutBanner={{
        variant: 'info',
        icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
        title: 'Prinsip Dasar Transaksi Skincluv',
        expandLabel: 'Lihat rincian transaksi',
        collapseLabel: 'Tutup rincian transaksi',
        message: (
          <>
            Skincluv menggunakan sistem <strong>Prepaid 30-Day Access Pass</strong> (sekali bayar tanpa auto-debit).
            Kami menjamin pengembalian dana 100% jika terjadi kesalahan teknis sistem atau pemotongan ganda. Kuota yang
            telah aktif dan digunakan secara sadar tidak dapat diuangkan kembali.
          </>
        ),
      }}
      sidebarNoteIcon={<HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
      sidebarNote={
        <>
          Mengalami kendala tagihan? Hubungi Layanan Pelanggan Resmi Skincluv melalui halaman{' '}
          <Link to="/contact">Kontak</Link>.
        </>
      }
    />
  )
}
