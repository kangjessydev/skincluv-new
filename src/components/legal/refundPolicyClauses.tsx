// src/components/legal/refundPolicyClauses.tsx
// Klausul Kebijakan Pengembalian Dana statis TSX (Invarian 17/18/19/22/23).

import { SUPPORT_EMAIL } from '@/config/contact'
import type { LegalClauseSection } from '@/components/legal/LegalDocumentShell'

const P = 'text-sm leading-relaxed text-muted-foreground mb-3 last:mb-0'
const UL = 'list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground'
const OL = 'list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground'

export const REFUND_POLICY_CLAUSES: LegalClauseSection[] = [
  {
    id: 'definisi',
    num: '1',
    title: 'Definisi Produk Digital',
    heading: '1. Definisi & Karakteristik Produk Digital',
    content: (
      <>
        <p className={P}>
          Layanan berbayar pada platform Skincluv disediakan dalam bentuk <strong>Prepaid 30-Day Access Pass</strong>{' '}
          sesuai paket aktif yang tertera pada halaman Paket Akses saat checkout (seperti Skincluv Comply maupun
          Skincluv Brand Suite ketika dibuka secara resmi).
        </p>
        <ul className={UL}>
          <li>
            <strong>Sifat Pengaktifan Instan:</strong> Paket Akses dan Kuota Universal AI diaktifkan secara otomatis
            ke akun pengguna segera setelah konfirmasi notifikasi pembayaran (<em>webhook callback</em>) diterima dari
            gerbang pembayaran Tripay.
          </li>
          <li>
            <strong>Tanpa Penarikan Otomatis (<em>No Auto-Debit</em>):</strong> Skincluv tidak menyimpan nomor kartu
            debit/kredit pengguna dan tidak melakukan pemotongan saldo berkala secara otomatis. Setiap transaksi
            pembelian dilakukan atas keputusan sadar pengguna secara mandiri.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'wajib-refund',
    num: '2',
    title: 'Kondisi Wajib Refund Penuh',
    heading: (
      <>
        2. Kondisi WAJIB Pengembalian Dana Penuh (<em>Eligible Refund</em>)
      </>
    ),
    content: (
      <>
        <p className={P}>
          Berdasarkan <strong>Undang-Undang Perlindungan Konsumen No. 8 Tahun 1999</strong>, Skincluv berkomitmen
          menjamin hak konsumen atas keandalan transaksi. Kami wajib memproses pengembalian dana 100% penuh dalam waktu
          maksimal <strong>3 &times; 24 jam kerja</strong> apabila memenuhi salah satu kondisi berikut:
        </p>
        <div className="my-4 rounded-xl border border-brand-line bg-brand-soft/50 p-4">
          <ul className={UL}>
            <li>
              <strong>Pemotongan Ganda (<em>Double Charge</em>):</strong> Pengguna terdebit lebih dari satu kali untuk
              nomor referensi transaksi atau invoice yang sama akibat keterlambatan respons jaringan perbankan.
            </li>
            <li>
              <strong>Hak Akses Gagal Terbit:</strong> Pembayaran telah berstatus sukses terbayar (<em>PAID</em>) pada
              Tripay, namun kuota pass tidak masuk ke akun pengguna setelah 1 &times; 24 jam dan tim teknis tidak dapat
              mengaktifkannya secara manual.
            </li>
            <li>
              <strong>Gangguan Sistem Internal Kritis:</strong> Terjadi kegagalan infrastruktur server Skincluv yang
              membuat seluruh fitur utama tidak dapat diakses sama sekali selama lebih dari 24 jam berturut-turut pada
              hari pertama aktivasi pass.
            </li>
            <li>
              <strong>Transaksi Tidak Diotorisasi (<em>Fraudulent Transaction</em>):</strong> Terbukti terjadi
              penyalahgunaan instrumen pembayaran oleh pihak ketiga tanpa persetujuan sah pemilik rekening/e-wallet,
              disertai laporan kepolisian resmi atau sanggahan bank penerbit.
            </li>
          </ul>
        </div>
      </>
    ),
  },
  {
    id: 'non-refundable',
    num: '3',
    title: 'Batas Wajar Pengembalian & Hak Konsumen',
    heading: '3. Batas Wajar Pengembalian Dana & Perlindungan Hak Konsumen (UUPK Pasal 18)',
    content: (
      <>
        <p className={P}>
          Sesuai <strong>Pasal 18 UU Perlindungan Konsumen No. 8 Tahun 1999</strong>, ketentuan ini tidak mengurangi
          hak hukum konsumen untuk menuntut pengembalian dana atau kompensasi apabila layanan gagal disediakan sesuai
          janji teknis Skincluv.
        </p>
        <ul className={UL}>
          <li>
            <strong>Porsi Layanan yang Telah Dikonsumsi:</strong> Untuk paket yang aktif normal tanpa gangguan teknis,
            pengajuan pembatalan karena perubahan keputusan (<em>change of mind</em>) hanya dapat dipertimbangkan secara
            proporsional terhadap porsi layanan yang belum dikonsumsi, dikurangi biaya komputasi AI riil yang telah
            dijalankan.
          </li>
          <li>
            <strong>Kegagalan Layanan Tetap Dilindungi:</strong> Apabila fitur inti gagal berfungsi, tidak sesuai
            deskripsi layanan yang dijanjikan, atau terjadi gangguan sistem yang bukan disebabkan kelalaian pengguna,
            pengguna tetap berhak atas perbaikan layanan, perpanjangan masa aktif, atau pengembalian dana penuh.
          </li>
          <li>
            <strong>Sisa Kuota Periode Berakhir:</strong> Sisa kuota pada paket prabayar 30 hari tidak diperpanjang
            otomatis dan berakhir sesuai masa aktif yang diinformasikan secara transparan sebelum pembayaran.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'tripay',
    num: '4',
    title: 'Rekonsiliasi Gangguan Tripay',
    heading: '4. Rekonsiliasi Gangguan Gerbang Pembayaran Tripay',
    content: (
      <>
        <p className={P}>
          Seluruh transaksi diproses melalui PT Trikarya Pratama Sukses (Tripay) yang berizin resmi Bank Indonesia:
        </p>
        <ul className={UL}>
          <li>
            <strong>Tagihan Kedaluwarsa (<em>Expired Invoice</em>):</strong> Apabila pengguna melakukan transfer setelah
            batas waktu masa berlaku invoice habis (melebihi 24 jam), dana tidak akan otomatis masuk ke sistem Skincluv.
            Dana tersebut tertahan di escrow perbankan dan akan dikembalikan oleh sistem rekonsiliasi Tripay ke sumber
            rekening pengirim.
          </li>
          <li>
            <strong>Nominal Salah:</strong> Transfer dengan nominal yang tidak sesuai kode unik pembayaran akan gagal
            terverifikasi secara otomatis. Pengguna wajib melampirkan mutasi bank ke tim dukungan Tripay/Skincluv
            untuk pencocokan manual.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'prosedur',
    num: '5',
    title: 'Prosedur Klaim & SLA',
    heading: '5. Prosedur Pengajuan Sengketa & Standar SLA',
    content: (
      <>
        <p className={P}>
          Untuk mengajukan permohonan pengembalian dana atau melaporkan kendala transaksi:
        </p>
        <ol className={OL}>
          <li>
            <strong>Hubungi Kanal Resmi:</strong> Kirimkan pengaduan melalui Layanan Pelanggan Resmi Skincluv pada
            halaman Kontak atau email ke <code>{SUPPORT_EMAIL}</code> paling lambat{' '}
            <strong>7 (tujuh) hari kalender</strong> sejak tanggal transaksi.
          </li>
          <li>
            <strong>Lampirkan Bukti Valid:</strong>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>Nomor Referensi Tagihan (contoh: <code>INV-1727...-ABCD</code> atau referensi Tripay <code>DEV-T...</code>).</li>
              <li>Alamat email akun Skincluv yang terdaftar.</li>
              <li>Bukti transfer bank / bukti transaksi e-wallet resmi yang memuat tanggal, waktu, dan nomor transaksi.</li>
            </ul>
          </li>
          <li>
            <strong>Verifikasi &amp; Pencairan:</strong> Tim Keuangan Skincluv akan melakukan investigasi dalam waktu{' '}
            <strong>1 &times; 24 jam kerja</strong>. Jika disetujui, dana akan dikembalikan ke rekening/e-wallet
            pengirim dalam waktu <strong>3 &times; 24 jam kerja</strong> tanpa potongan biaya administrasi internal.
          </li>
        </ol>
      </>
    ),
  },
  {
    id: 'force-majeure',
    num: '6',
    title: 'Force Majeure & Kompensasi',
    heading: (
      <>
        6. Keadaan Memaksa (<em>Force Majeure</em>) &amp; Kompensasi Masa Aktif
      </>
    ),
    content: (
      <>
        <p className={P}>
          Apabila terjadi gangguan layanan berskala nasional di luar kendali wajar para pihak (termasuk putusnya kabel
          serat optik bawah laut internasional, pemadaman listrik massal, atau kebijakan darurat telekomunikasi
          pemerintah):
        </p>
        <p className={P}>
          Skincluv akan memberikan <strong>kompensasi berupa perpanjangan durasi masa aktif Paket Akses</strong> secara
          proporsional dengan durasi gangguan teknis yang dialami pengguna, sebagai pengganti pengembalian dana tunai.
        </p>
      </>
    ),
  },
  {
    id: 'perubahan',
    num: '7',
    title: 'Keabsahan & Pembaruan Non-Retroaktif',
    heading: '7. Keabsahan & Pembaruan Kebijakan Non-Retroaktif',
    content: (
      <p className={P}>
        Kebijakan pengembalian dana ini dapat diperbarui sewaktu-waktu demi mengikuti ketentuan regulasi sistem
        pembayaran Bank Indonesia. Pembaruan klausul tidak berlaku surut (<em>non-retroactive</em>) terhadap transaksi
        yang telah diselesaikan sebelum tanggal pembaruan diumumkan.
      </p>
    ),
  },
]
