// src/components/legal/medicalDisclaimerClauses.tsx
// Klausul Penyangkalan Medis statis TSX (UU Kesehatan No. 17/2023, Permenkes 20/2019, BPOM 3/2022, Invarian 19/22).

import type { LegalClauseSection } from '@/components/legal/LegalDocumentShell'

export const MEDICAL_DISCLAIMER_CLAUSES: LegalClauseSection[] = [
  {
    id: 'cakupan',
    num: '1',
    title: 'Sifat & Ruang Lingkup Layanan',
    heading: '1. Sifat & Ruang Lingkup Layanan Non-Terapeutik',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Skincluv adalah platform aplikasi perangkat lunak berbasis kecerdasan buatan (AI) yang dirancang secara khusus
          untuk tujuan <strong>edukasi, analisis observasional mandiri, dan evaluasi kompatibilitas bahan kosmetik</strong>.
        </p>
        <div className="cluv-alert is-info cluv-my-4">
          <div className="cluv-alert-content">
            <p className="cluv-alert-title cluv-mb-2">
              Sesuai dengan ketentuan Pasal 1 angka 22 UU Kesehatan No. 17 Tahun 2023 dan Permenkes No. 20 Tahun 2019:
            </p>
            <ul className="cluv-doc-list cluv-body">
              <li>Skincluv <strong>BUKAN alat kesehatan (medical device)</strong>.</li>
              <li>Skincluv <strong>BUKAN fasilitas pelayanan kesehatan</strong> (klinik, rumah sakit, maupun laboratorium patologi).</li>
              <li>Skincluv <strong>BUKAN penyedia layanan telemedisin klinis</strong>.</li>
              <li>Skincluv <strong>BUKAN sarana apotek atau toko obat</strong>.</li>
            </ul>
          </div>
        </div>
        <p className="cluv-body">
          Skincluv tidak mempekerjakan dokter untuk memberikan konsultasi klinis melalui aplikasi ini, dan{' '}
          <strong>tidak ada hubungan dokter&ndash;pasien (<em>doctor-patient relationship</em>) yang terbentuk</strong>{' '}
          melalui penggunaan platform ini.
        </p>
      </>
    ),
  },
  {
    id: 'bukan-diagnosis',
    num: '2',
    title: 'Bukan Diagnosis & Pengganti Dokter',
    heading: '2. Bukan Diagnosis Medis & Bukan Pengganti Dokter',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Seluruh keluaran fitur&mdash;termasuk indeks kondisi visual, penilaian indikator jerawat, kelembapan, kemerahan,
          analisis kecocokan kandungan aktif, serta percakapan edukatif bersama asisten AI (Skinsistant AI):
        </p>
        <ul className="cluv-body cluv-doc-list cluv-mb-4">
          <li>Merupakan <strong>estimasi komputasional algoritmik</strong> semata untuk memandu rutinitas perawatan kosmetik harian pengguna.</li>
          <li><strong>BUKAN diagnosis medis klinis</strong> atas patologi penyakit kulit (seperti Acne Vulgaris parah, Dermatitis Seboroik, Rosacea, Psoriasis, atau Kanker Kulit).</li>
          <li><strong>BUKAN resep obat medis</strong>, instruksi obat keras daftar G, terapi hormon, antibiotik topikal, maupun steroid.</li>
          <li><strong>TIDAK MENGGANTIKAN</strong> pemeriksaan klinis tatap muka, biopsi, atau penanganan medis langsung oleh dokter spesialis dermatologi, venereologi, dan estetika (dr. Sp.DVE / dr. Sp.KK).</li>
        </ul>
        <p className="cluv-body">
          Anda dilarang keras mengabaikan, menunda, atau menghentikan pengobatan maupun terapi medis resmi yang telah
          diresepkan oleh dokter berlisensi Anda hanya karena merujuk pada analisis yang ditampilkan oleh Skincluv.
        </p>
      </>
    ),
  },
  {
    id: 'darurat',
    num: '3',
    title: 'Situasi Gawat Darurat',
    heading: '3. Situasi Gawat Darurat & Kondisi Berat',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Platform Skincluv beroperasi dengan model komputasi asinkron dan tidak dipantau secara langsung oleh manusia
          dalam waktu nyata (<em>real-time</em>). Oleh karena itu, Skincluv dilarang keras digunakan untuk situasi
          kegawatdaruratan klinis apa pun.
        </p>
        <p className="cluv-body">
          Bila Anda mencurigai adanya infeksi bakteri/jamur sistemik, lesi kulit yang mengalami pendarahan terus-menerus,
          atau tahi lalat yang berubah bentuk/ukuran secara asimetris (tanda bahaya ABCDE melanoma), segera temui dokter
          spesialis kulit terdekat.
        </p>
      </>
    ),
  },
  {
    id: 'akurasi',
    num: '4',
    title: 'Keterbatasan Algoritma & Foto',
    heading: '4. Keterbatasan Algoritma & Kualitas Unggahan Foto',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Hasil analisis pemindaian visual wajah sangat dipengaruhi oleh variabel eksternal teknis perangkat keras Anda:
        </p>
        <ul className="cluv-body cluv-doc-list cluv-mb-4">
          <li>Tingkat pencahayaan ruangan (<em>ambient lighting</em>), sudut kemiringan wajah, dan ketajaman fokus kamera ponsel.</li>
          <li>
            Keberadaan filter kamera digital, riasan wajah (<em>makeup</em>), tabir surya fisik yang menyisakan{' '}
            <em>whitecast</em>, atau resolusi sensor optik yang rendah.
          </li>
        </ul>
        <p className="cluv-body">
          Skor kulit bersifat estimasi semi-kuantitatif. Sesuai ambang MCID (<em>Minimal Clinically Important Difference</em>),
          fluktuasi skor di bawah 5 poin antar-foto dalam jarak waktu berdekatan merupakan variasi wajar kalibrasi sudut
          pencahayaan, bukan merupakan perbaikan atau kemunduran fisiologis jaringan kulit nyata.
        </p>
      </>
    ),
  },
  {
    id: 'tanggung-jawab',
    num: '5',
    title: 'Tanggung Jawab Mandiri Pengguna',
    heading: '5. Tanggung Jawab Mandiri Pengguna',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Keputusan untuk membeli, mencoba, mengombinasikan (<em>layering</em>), atau menghentikan penggunaan produk
          kosmetik perawatan kulit adalah hak dan tanggung jawab mandiri Anda sepenuhnya (<em>assumption of risk</em>).
        </p>
        <p className="cluv-body">
          Bagi pengguna dalam kondisi fisiologis khusus&mdash;termasuk wanita hamil, ibu menyusui, penderita eksim atopik
          kronis, atau individu yang sedang menjalani kemoterapi&mdash;wajib melakukan uji tempel (<em>patch test</em>){' '}
          mandiri dan berkonsultasi dengan dokter kandungan/dermatolog sebelum menggunakan bahan aktif dengan konsentrasi
          tinggi (seperti Retinoid, AHA/BHA konsentrasi asam, atau Benzoyl Peroxide).
        </p>
      </>
    ),
  },
  {
    id: 'produk',
    num: '6',
    title: 'Sifat Kosmetik Produk',
    heading: '6. Sifat Kosmetik & Legalitas Izin Edar Produk',
    content: (
      <>
        <p className="cluv-body cluv-mb-3">
          Rekomendasi nama bahan aktif atau produk kosmetik yang terdapat di dalam aplikasi Skincluv bersumber dari basis
          data komposisi kosmetik publik dan referensi ilmiah kosmetik terverifikasi.
        </p>
        <p className="cluv-body">
          Seluruh produk kosmetik yang disebutkan merupakan sediaan kosmetik perawatan (skincare) berizin edar BPOM milik
          masing-masing pemegang merk dagang/pelaku usaha terkait. <strong>Skincluv bukan produsen, bukan distributor, bukan pemilik merk dagang, dan bukan pihak yang menerbitkan Nomor Notifikasi BPOM atas produk-produk tersebut.</strong>
        </p>
      </>
    ),
  },
  {
    id: 'usia',
    num: '7',
    title: 'Batasan Usia Pengguna',
    heading: '7. Batasan Usia Pengguna',
    content: (
      <p className="cluv-body">
        Layanan Skincluv ditujukan bagi individu yang telah berusia <strong>minimal 17 (tujuh belas) tahun</strong>{' '}
        atau telah cakap secara hukum perdata Republik Indonesia. Pengguna di bawah usia 17 tahun hanya diperkenankan
        menggunakan aplikasi di bawah persetujuan dan pengawasan aktif dari orang tua atau wali hukum yang sah.
      </p>
    ),
  },
  {
    id: 'hukum',
    num: '8',
    title: 'Yurisdiksi Hukum RI',
    heading: '8. Pembaruan Klausul & Yurisdiksi Hukum RI',
    content: (
      <p className="cluv-body">
        Penyangkalan Medis ini tunduk, ditafsirkan, dan diberlakukan secara eksklusif berdasarkan hukum materiil Negara
        Kesatuan Republik Indonesia. Pengembang berhak memperbarui klausul kepatuhan ini sewaktu-waktu seiring dengan
        evolusi regulasi teknologi kesehatan dan pedoman Badan Pengawas Obat dan Makanan (BPOM).
      </p>
    ),
  },
]
