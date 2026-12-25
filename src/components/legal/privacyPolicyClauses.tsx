// src/components/legal/privacyPolicyClauses.tsx
// Klausul Kebijakan Privasi statis TSX (Invarian 4, 16, 19, 20, 22, 23, 24 & UU PDP No. 27/2022 + PP No. 33/2026).

import { Link } from 'react-router-dom'
import type { LegalClauseSection } from '@/components/legal/LegalDocumentShell'

const P = 'text-sm leading-relaxed text-muted-foreground mb-3 last:mb-0'
const UL = 'list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground'

export const PRIVACY_CLAUSES: LegalClauseSection[] = [
  {
    id: 'data-dikumpulkan',
    num: '1',
    title: 'Jenis Data yang Dikumpulkan',
    heading: '1. Jenis Data Pribadi yang Dikumpulkan',
    content: (
      <>
        <p className={P}>
          Dalam rangka menyediakan layanan komputasi kosmetik, Skincluv mengumpulkan kategori data berikut:
        </p>
        <ul className={UL}>
          <li>
            <strong>Data Pribadi Umum:</strong> Alamat email, nama tampilan profil, dan preferensi tipe kulit
            pengguna yang diisi secara sukarela.
          </li>
          <li>
            <strong>Status Pemrosesan Biometrik Wajah (PP No. 33/2026):</strong> Fitur pemindaian wajah biometrik saat
            ini <strong>dibekukan secara default</strong> (<code>VITE_ENABLE_FACE_SCAN=false</code>). Selama dinonaktifkan,
            Skincluv tidak meminta akses kamera wajah, tidak mengunggah foto wajah ke Storage, dan tidak mengirim foto
            wajah ke penyedia LLM mana pun. Pendaftaran akun juga menerapkan verifikasi batas usia minimal 18 tahun
            (<em>age gate</em> 18+) dengan pencatatan timestamp server.
          </li>
          <li>
            <strong>Data Transaksi Finansial:</strong> Catatan tagihan pembayaran dari Tripay Gateway (nomor
            referensi transaksi, metode pembayaran, nominal, dan status pembayaran). Kami <em>tidak pernah</em>{' '}
            mengumpulkan atau menyimpan nomor kartu kredit/debit maupun PIN bank pengguna.
          </li>
          <li>
            <strong>Data Teknis Telemetri:</strong> Alamat IP, jenis peramban, dan sistem operasi yang digunakan
            semata-mata untuk pencegahan penyalahgunaan API dan pembatasan laju permintaan.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'tujuan-pemrosesan',
    num: '2',
    title: 'Dasar Hukum & Tujuan Pemrosesan',
    heading: '2. Dasar Hukum & Tujuan Pemrosesan Data',
    content: (
      <>
        <p className={P}>
          Pemrosesan data pribadi Anda dilakukan berdasarkan <strong>persetujuan eksplisit (<em>explicit consent</em>)</strong>{' '}
          saat mendaftar dan mengunggah foto wajah, dengan tujuan terbatas untuk:
        </p>
        <ul className={UL}>
          <li>Mengekstraksi indikator visual kondisi kulit (kelembapan, kemerahan, sebum, dan pori-pori) melalui model visi komputer.</li>
          <li>Memberikan rekomendasi bahan aktif skincare edukatif non-terapeutik yang relevan dengan tipe kulit Anda.</li>
          <li>Mengelola saldo Kuota Universal AI, AI Credits, dan riwayat aktivasi Paket Akses 30 hari.</li>
          <li>Menghasilkan grafik tren perkembangan kondisi kulit mandiri dalam jangka waktu 28 hari.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'keamanan-penyimpanan',
    num: '3',
    title: 'Keamanan, Enkripsi & Penyimpanan',
    heading: '3. Keamanan, Enkripsi & Penyimpanan Data',
    content: (
      <>
        <p className={P}>
          Kami menerapkan standar arsitektur keamanan <em>Zero-Trust</em>:
        </p>
        <ul className={UL}>
          <li>
            <strong>Enkripsi In-Transit &amp; Idempotensi Hash:</strong> Seluruh komunikasi jaringan memakai
            protokol TLS 1.3. Pemrosesan foto wajah dilakukan secara terenkripsi seketika dengan hash
            kanonikal SHA-256 (tanpa menyimpan URL gambar permanen atau tautan publik pada rekaman scan aktif).
          </li>
          <li>
            <strong>Isolasi Storage Tertutup:</strong> Bila terdapat berkas aset gambar sementara di ruang
            penyimpanan tertutup (<em>private bucket</em>), berkas terisolasi berdasarkan ID pemilik dan
            dibersihkan lewat Storage API resmi saat pengguna menghapus riwayat atau akun.
          </li>
          <li>
            <strong>Row Level Security (RLS):</strong> Basis data PostgreSQL mengaktifkan RLS ketat di level baris
            tabel; pengguna lain maupun peran Customer Support secara teknis tidak dapat mengueri foto ataupun
            hasil analisis kulit Anda.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'pihak-ketiga',
    num: '4',
    title: 'Pihak Ketiga & Pemroses AI',
    heading: '4. Keterlibatan Pihak Ketiga & Pemroses AI',
    content: (
      <>
        <p className={P}>
          Untuk menjalankan komputasi awan, Skincluv bekerja sama dengan mitra pemroses data berikut:
        </p>
        <ul className={UL}>
          <li>
            <strong>Penyedia Model AI (Google Gemini API &mdash; Google LLC):</strong> Foto atau teks pertanyaan
            dikirimkan melalui saluran HTTPS terenkripsi semata-mata untuk inferensi analitik seketika sesuai
            ketentuan layanan Google Gemini API yang berlaku. Skincluv tidak menggunakan foto wajah Anda untuk
            melatih model AI mandiri maupun memperjualbelikan data pelatihan kepada pihak ketiga.
          </li>
          <li>
            <strong>Penyedia Gerbang Pembayaran (Tripay):</strong> Untuk memproses verifikasi transaksi perbankan
            dan penerbitan kode QRIS / Virtual Account.
          </li>
          <li>
            <strong>Penyedia Pencarian Web Terverifikasi (Tavily Search):</strong> Hanya menerima kueri bahan aktif
            perawatan kulit yang telah disanitasi dari kata ganti orang pertama demi privasi percakapan.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'hak-pengguna',
    num: '5',
    title: 'Hak-Hak Pemilik Data (UU PDP)',
    heading: '5. Hak-Hak Pemilik Data Pribadi (UU PDP No. 27/2022)',
    content: (
      <>
        <p className={P}>
          Sebagai subjek data, Anda memiliki hak penuh yang dijamin oleh undang-undang:
        </p>
        <ul className={UL}>
          <li><strong>Hak Akses &amp; Portabilitas:</strong> Hak untuk melihat seluruh rekam jejak scan dan mengunduh salinan lengkap data Anda dalam format JSON.</li>
          <li>
            <strong>Hak Penarikan Persetujuan (<em>Consent Withdrawal</em>):</strong> Anda dapat mematikan fitur
            memori asisten kapan saja melalui pengaturan Skinsistant AI atau{' '}
            <Link to="/privacy-center">Pusat Privasi &amp; Data</Link>, yang secara otomatis
            memicu pembersihan atomik memori dan ringkasan percakapan.
          </li>
          <li><strong>Hak Penghapusan Mandiri:</strong> Hak untuk menghapus riwayat scan wajah, analisis komposisi, atau seluruh akun secara permanen.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'penghapusan-akun',
    num: '6',
    title: 'Siklus Penghapusan & Retensi',
    heading: '6. Siklus Penghapusan Data & Kebijakan Retensi Backup',
    content: (
      <>
        <p className={P}>Sesuai prinsip kepatuhan hukum yang dapat dipertanggungjawabkan:</p>
        <div className="my-4 space-y-2 rounded-xl border border-brand-line bg-brand-soft/50 p-4">
          <p className="text-sm font-bold text-foreground">Mekanisme Dual-Track Penghapusan:</p>
          <ul className={UL}>
            <li>
              <strong>Data Biometrik &amp; Observasi:</strong> Saat Anda menghapus akun atau riwayat scan,
              berkas gambar di Storage API (jika ada), riwayat pemindaian wajah &amp; komposisi, profil kulit,
              riwayat percakapan, serta memori preferensi kulit akan <strong>dimusnahkan secara menyeluruh dari sistem operasional aktif</strong>.
            </li>
            <li>
              <strong>Catatan Transaksi Finansial:</strong> Untuk memenuhi kewajiban rekonsiliasi dan hukum
              perpajakan Republik Indonesia, catatan invoice kas Tripay tetap dipertahankan dengan melepaskan
              referensi identitas pengguna (<code>user_id</code> dialihkan menjadi <code>NULL</code>) sehingga
              tidak lagi terhubung ke identitas pribadi Anda.
            </li>
          </ul>
        </div>
        <p className={P}>
          <strong>Siklus Cadangan Terenkripsi (<em>Encrypted Backup Lifecycle</em>):</strong> Data aktif segera
          dihapus dari sistem operasional. Salinan cadangan (<em>disaster recovery snapshot</em>) yang terenkripsi
          akan terhapus secara alami mengikuti siklus retensi backup berkala (maksimal 30 hari) dan tidak pernah
          diproses kembali untuk operasional apa pun.
        </p>
      </>
    ),
  },
  {
    id: 'kontak-dpo',
    num: '7',
    title: 'Kontak Tim Pelindungan Data (DPO)',
    heading: '7. Kontak Petugas Pelindungan Data (DPO)',
    content: (
      <>
        <p className={P}>
          Apabila Anda memiliki pertanyaan, keberatan, atau ingin mengajukan permohonan hak atas data pribadi Anda,
          silakan hubungi tim kepatuhan privasi kami:
        </p>
        <div className="my-4 space-y-1 rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
          <p className="mb-1 font-bold text-foreground">Tim Pelindungan Data Pribadi Skincluv:</p>
          <p>Email: <code>privacy@skincluv.com</code> / <code>support@skincluv.com</code></p>
          <p>
            Kanal Dukungan Resmi: Melalui halaman <Link to="/contact">Kontak Resmi</Link>
          </p>
          <p>Waktu Respons: Maksimal 3 &times; 24 jam kerja sesuai ketentuan UU PDP.</p>
        </div>
      </>
    ),
  },
]
