# Draf Naskah Resmi & Audit Copywriting Landing Page Skincluv (`role-copywriter`)

- **Tanggal:** 2026-12-15
- **Peran:** `role-copywriter`
- **Handoff Acuan:** [`docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md) (Bagian B — status tetap `in_progress` hingga copy disetujui user dan dipasang oleh `role-frontend`)
- **Handoff Tindak Lanjut:** [`docs/handoff/064-copywriter-to-frontend-landing-official-copy.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/064-copywriter-to-frontend-landing-official-copy.md)
- **Atribusi Kerangka Kerja (`.agents/references/copywriting-frameworks.md`):**
  1. **Direct-Response & Landing Page Conversion** (`coreyhaines31/marketingskills` — formula PAS/BAB, *outcome-driven*, kejelasan di atas puitisasi).
  2. **Systematic UX Writing & Microcopy** (`content-designer/ux-writing-skill` — *Purposeful, Concise, Conversational, Clear* pada tombol aksi & dialog contoh).
  3. **Protokol Kejujuran (*Anti-Ngasal*)** — memisahkan kepastian kepatuhan produk dari opsi nada/CTA yang menunggu persetujuan user.

---

## 1. Audit Temuan Copy Saat Ini (`src/components/landing/*`)

| Lokasi File & Baris | Teks / Klaim Lama | Masalah Kepatuhan & Akurasi Produk | Arah Perbaikan Resmi |
|---|---|---|---|
| `landingData.ts:97-119`, `LandingTrustAndFaqSection.tsx:41` | 3 testimoni fiktif (`Nadia Amanda`, `Tara Clarissa`, `Rania Putri`) berlabel *"Cerita nyata"* | Klaim palsu pra-MVP (`Handoff 013` Bagian B); tidak ada pengguna nyata bernama tersebut | Hapus testimoni fiktif & ganti dengan **3 Skenario Penggunaan Nyata** berlabel jujur |
| `LandingHeroSection.tsx:55`, `LandingStoryChapters.tsx:79,151,170-171`, `landingData.ts:70-73` | *"tanpa vonis angka"*, *"tidak pernah memberi angka merah 40/100"*, *"gak ada grafik angka"* | Kontradiksi langsung dengan aplikasi (`FaceScanPage` memakai `ScoreRing` 0–100 & `DashboardPage` memakai grafik tren 28 hari) | Akui keberadaan skor & tren 28 hari secara positif sebagai kompas observasi (selaras Invarian 14 MCID 5 poin), bukan vonis |
| `LandingStoryChapters.tsx:66` | *"Cermin Alami 3 Detik"* | Overclaim kecepatan: pipeline `face_validation` + `face_analysis` Gemini Vision tidak dijamin 3 detik | Ganti ke deskripsi fitur akurat: **"Pemetaan 3 Zona Wajah"** |
| `landingData.ts:41` | *"check-in pagi dan malam"* | Misi harian WIB hanya berjalan 1x check-in harian + misi scan/profil | Ubah ke **"check-in harian & misi rutin"** sesuai `MissionsPage` |
| `LandingStoryChapters.tsx:256`, `LandingTrustAndFaqSection.tsx:225` | *"Rahasia Diary 100% Aman"*, *"100% Aman Privasi"* | Klaim mutlak `"100% Aman"` dilarang untuk keamanan & regulasi (Invarian 13/UU PDP) | Ganti ke klaim faktual terverifikasi: **"Kendali Privasi UU PDP"** |
| `LandingTrustAndFaqSection.tsx:104-107`, `LandingStoryChapters.tsx:56,151`, `landingData.ts:44-45` | Judul *"Batas Kasih & Etika Medis"*, frasa *"istilah medis"*, *"diagnosis medis"*, *"resep dokter spesialis dermatologi"* | Mengandung register kata tereservasi *Medis / Diagnosis / Resep / Dermatologi* (Invarian 19) | Ganti ke *"Pendamping Edukasi, Bukan Dokter"*, *"istilah rumit"*, *"bukan pengganti konsultasi dokter spesialis kulit (Sp.DVE/Sp.KK)"* |
| Multi-lokasi (`landingData.ts:36`, `LandingHeroSection.tsx:46,54`, dll.) | *"Cek Kandungan Skincare"*, *"Cek Bahan Aktif"*, *"Skinsistant"* | Belum seragam dengan kosakata baku [`docs/glossary.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/glossary.md) | Gunakan **AI Skin Assessment**, **Analisis Komposisi**, **Skinsistant AI**, **AI Credits**, **Glow Missions** |

---

## 2. Naskah Resmi Final per Seksi (Seksi 1–9)

Setiap seksi disusun sesuai struktur komponen saat ini agar dapat dipetakan 1:1 tanpa mengubah tata letak atau CSS.

### Seksi 1 — Hero (`LandingHeroSection.tsx`)
- **Badge Atas:** `Teman Rapat Meja Riasmu` *(Opsi ringkas mobile: `Pendamping Skincare Harian`)*
- **H1 — Opsi Standar (Desktop, rekomendasi):**
  `Pahami Kebutuhan Kulitmu Sebelum Salah Pilih Skincare.`
- **H1 — Opsi Ringkas (Mobile / padat):**
  `Kenali Kulitmu, Cegah Salah Beli Skincare.`
- **Subheadline:**
  `Satu foto wajah santai atau foto label komposisi produk sudah cukup. AI Skin Assessment dan Skinsistant AI membantumu membaca kondisi 3 zona wajah, mengecek kecocokan bahan, serta memantau tren 28 hari tanpa menebak-nebak.`
- **CTA Primer:**
  - Belum login: `Mulai Skin Assessment Gratis` *(Opsi ringkas: `Coba Scan Gratis`)* → `/register`
  - Sudah login: `Buka Dashboard Saya` → `/dashboard`
- **CTA Sekunder:** `Unduh Aplikasi Android` → `/download`
- **3 Trust Items:** `Panduan Skor Jelas` • `Gratis AI Credits Awal` • `Kendali Privasi UU PDP`
- **2 Floating Stickers:** `Foto Natural` · `Cek Komposisi`
- **Floating Bubble Contoh `Skinsistant AI`:**
  - Meta: `Skinsistant AI • Contoh Catatan`
  - Teks: `“Skor area pipi hari ini stabil. Karena selisihnya baru 2 poin dari 5 hari lalu, lanjutkan dulu pelembap lembut dan sunscreen tanpa menambah eksfoliator baru ya.”`
- **Rasional Psikologi:** Mengubah pendekatan dari klaim emosional yang kontradiktif ("tanpa angka") menjadi manfaat konkret (*outcome*: cegah salah beli + tenang membaca fluktuasi angka).

---

### Seksi 2 — Cerita Masalah (`LandingStoryChapters.tsx` + `PROBLEM_CARDS`)
- **Badge:** `Masalah Sehari-hari`
- **H2:** `Pernah Mengalami Kebingungan Ini Saat Merawat Kulit?`
- **Subjudul:** `Sering kali kulit bukan rewel tanpa sebab—kita hanya kekurangan konteks yang jujur sebelum memakai atau membeli produk baru.`
- **3 Problem Cards (`PROBLEM_CARDS`):**
  1. **Kartu 1 (Peach — `bag`):**
     - Quote: `“Sudah beli produk viral, hasilnya malah perih?”`
     - Deskripsi: `Terbujuk ulasan media sosial, lalu baru dipakai tiga hari kulit terasa ketarik dan muncul bruntusan baru. Produk menumpuk di meja, anggaran belanja habis.`
  2. **Kartu 2 (Mint — `layers`):**
     - Quote: `“Botol skincare lengkap, tapi takut bahannya tabrakan...”`
     - Deskripsi: `Serum, toner, dan pelembap sudah siap. Namun setiap pagi tetap ragu: apakah retinol ini aman dipakai bergantian dengan produk eksfoliasimu yang lama?`
  3. **Kartu 3 (Pink — `heart`):**
     - Quote: `“Bingung membaca angka skor wajah tanpa penjelasan yang jelas?”`
     - Deskripsi: `Melihat skor berubah beberapa poin tiap minggu sering bikin panik. Padahal fluktuasi kecil bisa sekadar efek cahaya atau sudut kamera, bukan tanda rutinitasmu gagal.`
- **Rasional Psikologi:** Menjembatani kecemasan pengguna soal skor mentah agar langsung terhubung ke solusi MCID 5 poin Skincluv (Invarian 14).

---

### Seksi 2.5 — Tiga Fitur Utama (`LandingStoryChapters.tsx`)
- **Badge:** `Tiga Fitur Utama Skincluv`
- **H2:** `Tiga Langkah Praktis di Satu Aplikasi Ringan`
- **Subjudul:** `Dirancang untuk dipakai harian sebelum merawat wajah atau sebelum checkout di toko, dengan bahasa sederhana tanpa istilah teknis yang membingungkan.`
- **Kartu Fitur 1 — AI Skin Assessment:**
  - Mock tags: `Pemetaan 3 Zona Wajah` / `Skor 78 • Hidrasi Perlu Dijaga`
  - Badge jam: `Pagi / Rutin`
  - H3: `AI Skin Assessment`
  - Deskripsi: `Unggah satu foto natural dekat cahaya alami. Sistem memvalidasi kelayakan foto (0 AI Credits jika gagal) lalu memetakan Dahi, Pipi/T-Zone, dan Dagu secara terstruktur.`
- **Kartu Fitur 2 — Analisis Komposisi:**
  - Mock tags: `Niacinamide: Sesuai Profil` / `Retinol + AHA: Pisahkan Waktu Pakai`
  - Badge jam: `Sebelum Beli`
  - H3: `Analisis Komposisi`
  - Deskripsi: `Foto tabel komposisi (INCI) di kemasan atau tempel daftar bahannya. Lihat skor kesesuaian formula, potensi komedogenik, serta peringatan bahan berisiko bagi profil kulitmu.`
- **Kartu Fitur 3 — Skinsistant AI:**
  - Mock chat: User `"Toner dulu atau serum dulu malam ini?"` → Assistant `"Pakai toner menghidrasi dulu ya, tunggu meresap sebentar baru lanjutkan serumnya."`
  - Badge jam: `Konsultasi AI`
  - H3: `Skinsistant AI`
  - Deskripsi: `Tanyakan urutan pemakaian produk atau pertimbangan bahan aktif kapan saja. Konteks riwayat scan hanya dibaca jika Anda mengaktifkan izin privasi.`
- **Rasional Psikologi:** Memakai nama kanonikal tepat sesuai menu aplikasi (`AI Skin Assessment`, `Analisis Komposisi`, `Skinsistant AI`) agar pengguna tidak kaget saat masuk dashboard.

---

### Seksi 3 — Babak 1: Alur Harian & Komitmen Skor (`LandingStoryChapters.tsx` + `MORNING_STEPS`)
- **Badge:** `Langkah 1 • Pemetaan Rutin`
- **H2:** `Mulai dari 3 Kebiasaan Pagi yang Terukur`
- **Subjudul:** `Alih-alih menumpuk banyak produk baru sekaligus, gunakan observasi berkala agar perubahan kulit terbaca lebih jernih.`
- **3 Langkah (`MORNING_STEPS`):**
  1. `Ambil Foto di Cahaya Alami` — `Gunakan pencahayaan jendela yang merata tanpa riasan tebal agar pemetaan tekstur dan kelembapan tetap konsisten.`
  2. `Baca Catatan per Zona` — `Tinjau bagian mana yang sudah cukup terjaga dan area mana yang masih membutuhkan hidrasi atau penyesuaian rutinitas.`
  3. `Fokus pada Kebutuhan Inti` — `Prioritaskan pembersih lembut, pelembap pendukung skin barrier, dan sunscreen sebelum menambah bahan aktif baru.`
- **Alert Komitmen Skincluv:**
  `Komitmen Skincluv: Skor 0–100 dan grafik tren 28 hari kami hadir sebagai panduan perawatan, bukan alat penentu benar-salah. Selisih di bawah 5 poin atau rentang kurang dari 7 hari selalu kami tandai sebagai variasi cahaya dan sudut foto yang wajar.`

---

### Seksi 4 — Babak 2: Cek Sebelum Checkout (`LandingStoryChapters.tsx`)
- **Badge:** `Langkah 2 • Sebelum Belanja`
- **H2:** `Ragu di Depan Rak Toko atau Keranjang Belanja?`
- **Paragraf 1:** `Promo sedang ramai, botolnya menarik, dan semua orang membicarakannya. Sebelum menekan tombol bayar, sempatkan cek: “Cocokkah formulanya dengan profil kulitku sekarang?”`
- **Paragraf 2:** `Gunakan Analisis Komposisi lewat foto kemasan atau salinan daftar INCI. Sistem memeriksa kecocokan bahan, peringatan iritasi kulit sensitif, dan kombinasi bahan aktif:`
- **Bubble Contoh `Skinsistant AI`:**
  `“Formula pelembap ini ringan untuk kulit berminyak. Namun karena serum malammu sudah memakai eksfoliator kuat, sebaiknya pisahkan jadwal pemakaian agar skin barrier tetap nyaman.”`

---

### Seksi 5 — Babak 3: Skinsistant AI & Kendali Privasi (`LandingStoryChapters.tsx`)
- **Badge:** `Langkah 3 • Ruang Konsultasi Pribadi`
- **H2:** `Tanya Jawab Rutinitas Tanpa Bingung Sendiri`
- **Paragraf 1:** `Sepulang beraktivitas, wajar muncul pertanyaan sederhana: “Kenapa pipiku terasa kering setelah seharian di ruangan ber-AC, ya?”`
- **Paragraf 2:** `Skinsistant AI merangkum jawaban edukatif berdasarkan profil kulit Anda beserta aturan interaksi bahan dari basis data Skincluv—bukan sekadar tebakan acak.`
- **2 Trust Items Malam:**
  - `Kendali Izin Memori (UU PDP)`
  - `Hapus Riwayat Kapan Saja`
- **Dialog Contoh:**
  - User: `“Hari ini seharian di ruang ber-AC, pipiku terasa agak ketarik dan kering…”`
  - Skinsistant AI: `“Jika kulit terasa kering setelah terpapar AC, malam ini cukup fokus ke pembersih lembut tanpa bilas berulang, pelembap berfokus hidrasi, dan tunda dulu bahan aktif yang berisiko membuat kulit kering. Besok pagi jangan lupa sunscreen ya.”`

---

### Seksi 6 — Pengganti Testimoni Fiktif: 3 Skenario Penggunaan Nyata (`LandingTrustAndFaqSection.tsx` + `TESTIMONIALS` → disarankan rename label UI saja tanpa ubah struktur atau `SCENARIO_CARDS` kompatibel tipe)
- **Badge:** `Cocok untuk Berbagai Situasi`
- **H2:** `Dirancang untuk 3 Momen Paling Sering Terjadi`
- **Subjudul:** `Ilustrasi bagaimana Skincluv membantu keputusan perawatan kulit harian Anda secara lebih tenang dan terencana.`
- **3 Kartu Skenario (pengganti `Nadia Amanda`, `Tara Clarissa`, `Rania Putri`):**
  1. **Kartu 1 (Inisial ikon/huruf `1` · `Sebelum Checkout Skincare Viral` · `Skenario Pembeli Cermat`):**
     `“Daripada ikut tren tanpa cek daftar INCI, Anda bisa memotret komposisi produk dulu untuk melihat potensi komedogenik dan kecocokannya dengan sensitivitas kulit Anda.”`
  2. **Kartu 2 (Inisial `2` · `Saat Merangkai Rutinitas Pagi & Malam` · `Skenario Pengguna Bahan Aktif`):**
     `“Bingung menggabungkan Vitamin C, Niacinamide, atau Retinol? Skinsistant AI membantu mengingatkan pasangan bahan yang saling melengkapi maupun yang sebaiknya dipakai terpisah.”`
  3. **Kartu 3 (Inisial `3` · `Saat Memantau Siklus Kulit 28 Hari` · `Skenario Pemantauan Berkala`):**
     `“Foto wajah berkala dirangkum menjadi tren 28 hari dengan batas ukur yang realistis—membantu Anda membedakan kemajuan nyata dari sekadar beda cahaya ruangan.”`
- **Rasional Psikologi:** Menghilangkan 100% klaim testimoni fiktif tanpa kehilangan relevansi emosional dan konkret bagi calon pengguna.

---

### Seksi 7 — Ruang Aman & Batas Edukasi (`LandingTrustAndFaqSection.tsx`)
- **Badge:** `Privasi & Batas Layanan`
- **H2:** `Prinsip Keamanan & Keterbukaan Skincluv`
- **Subjudul:** `Setiap foto wajah dan riwayat komposisi Anda dikelola dengan kontrol privasi eksplisit serta batasan layanan yang jujur.`
- **3 Kartu Bento:**
  1. `Privasi Dilindungi UU PDP` — `Foto wajah dan catatan kulit Anda diproses sesuai prinsip UU PDP No. 27/2022. Anda dapat mengatur izin penggunaan konteks untuk AI langsung di Pusat Privasi.`
  2. `Hak Dihapus Sekali Klik` — `Anda memegang kendali atas jejak akun (Right to be Forgotten). Foto wajah, riwayat scan, dan memori chat dapat dihapus permanen kapan saja.`
  3. `Pendamping Edukasi, Bukan Dokter` — `Skincluv menyajikan pemetaan visual kosmetik dan edukasi bahan aktif. Layanan ini bukan alat kesehatan dan bukan pengganti konsultasi dokter spesialis kulit (Sp.DVE/Sp.KK).`

---

### Seksi 8 — FAQ (`LANDING_FAQS` di `landingData.ts` + `LandingTrustAndFaqSection.tsx`)
- **Badge:** `Pertanyaan Umum`
- **H2:** `Hal yang Sering Ditanyakan Sebelum Mencoba`
- **Subjudul:** `Jawaban singkat dan apa adanya tentang privasi, cara pakai, dan batasan layanan kami.`
- **4 Item FAQ:**
  1. **Q:** `Apakah foto wajah saya aman dan bisa dihapus kapan saja?`
     **A:** `Ya. Pemrosesan data mengikuti aturan privasi UU PDP No. 27/2022 dan tidak dibagikan ke pengiklan. Di menu Pusat Privasi, Anda bisa mencabut izin memori AI atau menghapus seluruh foto wajah dan riwayat scan kapan saja.`
  2. **Q:** `Bagaimana cara kerja Analisis Komposisi (Ingredient Scan)?`
     **A:** `Anda cukup mengunggah foto label komposisi (Ingredients/INCI) pada kemasan atau menempel teks daftar bahannya. Skincluv memetakan setiap bahan berdasarkan kecocokan profil kulit, potensi komedogenik, serta interaksi antar-bahan aktif.`
  3. **Q:** `Apakah Skincluv bisa dipakai gratis tanpa kartu kredit?`
     **A:** `Bisa. Saat mendaftar pertama kali, akun Anda langsung menerima AI Credits awal untuk mencoba layanan. Anda juga dapat mengumpulkan AI Credits tambahan lewat Glow Missions seperti check-in harian WIB atau melengkapi profil kulit—tanpa perlu kartu kredit.`
  4. **Q:** `Apakah hasil AI Skin Assessment sama dengan pemeriksaan dokter kulit?`
     **A:** `Tidak. AI Skin Assessment adalah pemetaan kondisi visual kulit untuk edukasi dan perawatan mandiri, bukan pengganti konsultasi maupun pemeriksaan langsung oleh dokter spesialis kulit (Sp.DVE/Sp.KK). Jika muncul keluhan kulit yang parah atau berkepanjangan, segera konsultasikan ke dokter.`

---

### Seksi 9 — CTA Akhir (`LandingTrustAndFaqSection.tsx`)
- **Badge:** `Siap Merawat Lebih Terarah`
- **H2:** `Kenali Kondisi Kulitmu Hari Ini, Pantau Pelan-pelan Selama 28 Hari`
- **Subjudul:** `Siklus regenerasi alami kulit berlangsung sekitar 28 hari. Mulai langkah pertamamu dengan pemetaan yang tenang dan daftar komposisi yang lebih jelas.`
- **CTA Primer:** `Mulai Skin Assessment Gratis` *(jika sudah login: `Buka Dashboard Saya`)* *(Opsi ringkas: `Coba Scan Gratis`)*
- **CTA Sekunder:** `Unduh Aplikasi Android`
- **3 Trust Items:** `Gratis Pendaftaran` • `Tanpa Kartu Kredit` • `Kendali Privasi UU PDP`

---

## 3. Deklarasi Batas Keyakinan & Kejujuran (*Anti-Ngasal*)

1. **Bagian yang Saya Yakin Sudah Kuat:**
   - Seluruh klaim produk kini 100% sinkron dengan implementasi nyata aplikasi (`face_validation` 0 AI Credits, `ScoreRing` 0–100 + guardrail MCID 5 poin / 7 hari, `Glow Missions` 1x check-in harian WIB, Pusat Privasi UU PDP, dan input foto/teks INCI di `Analisis Komposisi`).
   - Bersih dari testimoni fiktif (`Nadia Amanda`, `Tara Clarissa`, `Rania Putri`), bersih dari klaim mutlak `"100% Aman"`, bersih dari register terlarang Invarian 19 (*Medis / Diagnosis / Resep / Terapi / Klinis / Dermatologis*), bersih dari klise AI-slop, dan memakai glosarium resmi (`AI Skin Assessment`, `Analisis Komposisi`, `Skinsistant AI`, `AI Credits`, `Glow Missions`).
2. **Bagian yang Masih Terbuka / Butuh Arahan Anda:**
   - **Gaya Sapaan (Persona Nada):** Naskah di atas memadukan kehangatan ramah dengan bahasa rapi menggunakan sapaan **"kamu"** di dialog santai dan **"Anda"** di bagian privasi/FAQ (konsisten dengan halaman legal Skincluv), namun jika Anda ingin keseluruhan Landing Page 100% pakai **"kamu"** (atau 100% **"Anda"**), silakan pilih salah satu sebelum pemasangan ke kode UI.
   - **Teks Tombol Utama Hero:** Pilihan antara **`Mulai Skin Assessment Gratis`** (tepat sasaran fungsional) vs **`Yuk, Kenali Kulitmu`** (lebih lembut/emosional) — menunggu pilihan Anda.
