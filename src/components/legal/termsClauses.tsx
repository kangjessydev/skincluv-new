// src/components/legal/termsClauses.tsx
// Klausul Syarat & Ketentuan Layanan statis TSX (UU ITE 1/2024, Invarian 18/19/22/23).

import { Link } from 'react-router-dom'
import type { LegalClauseSection } from '@/components/legal/LegalDocumentShell'

export const TERMS_CLAUSES: LegalClauseSection[] = [
  {
    id: 'penerimaan',
    num: '1',
    title: 'Penerimaan Ketentuan Layanan',
    heading: '1. Penerimaan Ketentuan Layanan',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Dengan mengakses, mendaftar, menggunakan situs web, atau memanfaatkan API Skincluv, Anda menyatakan telah
          membaca, memahami, dan menyetujui untuk terikat secara hukum oleh Syarat dan Ketentuan ini serta Kebijakan
          Privasi kami.
        </p>
        <p className="cluv-body">
          Apabila Anda tidak menyetujui salah satu butir ketentuan dalam dokumen ini, Anda tidak diperkenankan untuk
          mengakses atau menggunakan layanan Skincluv lebih lanjut.
        </p>
      </>
    ),
  },
  {
    id: 'kelayakan',
    num: '2',
    title: 'Kelayakan Pengguna & Keamanan Akun',
    heading: '2. Kelayakan Pengguna & Keamanan Akun',
    content: (
      <ul className="cluv-body cluv-doc-list">
        <li>
          <strong>Batasan Usia:</strong> Anda menyatakan bahwa Anda telah berusia minimal 17 (tujuh belas) tahun atau
          telah berada di bawah bimbingan dan izin sah dari orang tua/wali hukum.
        </li>
        <li>
          <strong>Kerahasiaan Kredensial:</strong> Anda bertanggung jawab penuh untuk menjaga kerahasiaan kata sandi
          dan token autentikasi akun Anda. Segala tindakan atau transaksi yang dilakukan melalui akun Anda dianggap
          sebagai tindakan sah Anda.
        </li>
        <li>
          <strong>Kebenaran Data:</strong> Anda wajib memberikan informasi email yang valid dan aktif untuk keperluan
          verifikasi autentikasi serta pengiriman bukti tagihan pembayaran.
        </li>
      </ul>
    ),
  },
  {
    id: 'layanan-ai',
    num: '3',
    title: 'Karakteristik Layanan Analitik AI',
    heading: '3. Karakteristik Layanan Analitik Kecerdasan Buatan',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Skincluv memanfaatkan model komputasi kecerdasan buatan (<em>Large Language Models</em> dan algoritma visi
          komputer) untuk memproses observasi visual kondisi kulit dan kandungan kosmetik.
        </p>
        <ul className="cluv-body cluv-doc-list">
          <li>
            <strong>Sifat Estimasi:</strong> Hasil pemindaian (Analisis Kulit AI &amp; Analisis Komposisi) bersifat
            komputasi estimatif probabilistik untuk tujuan edukasi perawatan preventif.
          </li>
          <li>
            <strong>Penolakan Status Medis:</strong> Skincluv secara mutlak bukan merupakan alat diagnostik medis, bukan
            fasilitas telemedisin klinis, dan dilarang digunakan untuk mengobati penyakit kulit klinis akut. Ketentuan
            lengkap diatur dalam <Link to="/medical-disclaimer" className="cluv-link">Penyangkalan Medis</Link>.
          </li>
          <li>
            <strong>Idempotensi Pemindaian:</strong> Untuk melindungi kuota pengguna, sistem menerapkan hashing kanonikal
            SHA-256 pada foto yang identik dalam kurun waktu 48 jam sehingga tidak memotong kuota ganda secara keliru.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'kuota-pembayaran',
    num: '4',
    title: 'Kuota & Pembayaran Tripay',
    heading: '4. Kuota, Paket Akses & Pembayaran Gerbang Tripay',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Model komersial Skincluv beroperasi dengan skema <strong>Prepaid 30-Day Access Pass</strong>:
        </p>
        <ul className="cluv-body cluv-doc-list">
          <li>
            <strong>Tanpa Penagihan Otomatis:</strong> Tidak ada skema <em>auto-debit</em> berkala. Pengguna hanya
            membayar satu kali untuk mendapatkan masa aktif 30 hari dan Kuota Universal AI yang bersangkutan.
          </li>
          <li>
            <strong>Gerbang Pembayaran Resmi:</strong> Pembayaran diproses melalui PT Trikarya Pratama Sukses (Tripay
            Payment Gateway) yang terdaftar dan diawasi oleh Bank Indonesia. Saluran pembayaran mencakup QRIS, Virtual
            Account, Minimarket, dan E-Wallet.
          </li>
          <li>
            <strong>Kebijakan Pengembalian Dana:</strong> Ketentuan mengenai pengembalian dana penuh akibat kegagalan
            sistem, pemotongan ganda, serta batasan produk digital diatur secara khusus dalam{' '}
            <Link to="/refund-policy" className="cluv-link">Kebijakan Pengembalian Dana</Link>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'larangan',
    num: '5',
    title: 'Batasan Penggunaan yang Dilarang',
    heading: (
      <>
        5. Batasan Penggunaan yang Dilarang (<em>Prohibited Uses</em>)
      </>
    ),
    content: (
      <>
        <p className="cluv-body cluv-mb-3">Pengguna dilarang keras untuk:</p>
        <ul className="cluv-body cluv-doc-list">
          <li>
            Mengunggah foto bukan wajah manusia, gambar eksplisit/pornografi, ujaran kebencian, atau gambar milik orang
            lain tanpa izin tertulis.
          </li>
          <li>
            Melakukan rekayasa balik (<em>reverse engineering</em>), dekompilasi, penyusupan keamanan (
            <em>penetration testing</em> tanpa izin), scraping data otomatis tanpa izin tertulis, atau manipulasi
            kuota dan saldo AI Credits secara tidak sah.
          </li>
          <li>
            Menyalahgunakan output Skincluv untuk mengklaim kualifikasi medis palsu atau menjual rekomendasi Skincluv
            sebagai layanan diagnosis dokter kepada pihak ketiga.
          </li>
          <li>Mengelabui gerbang pembayaran Tripay melalui manipulasi callback request atau transaksi palsu.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'kekayaan-intelektual',
    num: '6',
    title: 'Hak Kekayaan Intelektual',
    heading: '6. Hak Kekayaan Intelektual',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Seluruh hak cipta, merk dagang, logo, desain antarmuka, algoritma pemindaian, dan kode sumber perangkat lunak
          Skincluv adalah aset intelektual milik pengembang Skincluv yang dilindungi oleh Undang-Undang Hak Cipta
          Republik Indonesia.
        </p>
        <p className="cluv-body">
          Pengguna tetap memegang hak kepemilikan atas foto wajah asli yang diunggah. Dengan mengunggah foto, pengguna
          memberikan lisensi terbatas kepada Skincluv semata-mata untuk memproses komputasi analisis visual dan
          mengekstrak matriks kondisi kulit sesuai Kebijakan Privasi.
        </p>
      </>
    ),
  },
  {
    id: 'tanggung-jawab',
    num: '7',
    title: 'Batasan Tanggung Jawab Hukum',
    heading: (
      <>
        7. Batasan Tanggung Jawab Hukum (<em>Limitation of Liability</em>)
      </>
    ),
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Sejauh diizinkan oleh hukum yang berlaku, Skincluv dan tim pengembangnya tidak bertanggung jawab atas kerugian
          materiil, immateriil, cedera fisik, atau reaksi alergi/iritasi kulit akibat penggunaan mandiri atas produk
          kosmetik yang diulas pada platform ini.
        </p>
        <p className="cluv-body">
          Pengguna memahami bahwa respon biologis kulit terhadap bahan kosmetik bersifat unik. Pengguna wajib melakukan
          uji coba (<em>patch test</em>) dan memeriksa nomor notifikasi BPOM resmi sebelum menggunakan produk kosmetik baru.
        </p>
      </>
    ),
  },
  {
    id: 'hukum',
    num: '8',
    title: 'Hukum & Penyelesaian Sengketa',
    heading: '8. Hukum yang Mengatur & Penyelesaian Sengketa',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Syarat dan Ketentuan ini tunduk dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia. Setiap
          perselisihan yang timbul akan diupayakan diselesaikan terlebih dahulu melalui musyawarah mufakat.
        </p>
        <p className="cluv-body">
          Jika dalam waktu 30 (tiga puluh) hari musyawarah tidak mencapai mufakat, perselisihan akan diselesaikan melalui
          yurisdiksi Badan Arbitrase Nasional Indonesia (BANI) atau Pengadilan Negeri yang berwenang di wilayah hukum
          domisili pengembang Skincluv.
        </p>
      </>
    ),
  },
]
