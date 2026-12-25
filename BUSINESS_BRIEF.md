# Skincluv — Brief Strategi Bisnis

> Dokumen ini khusus **sisi bisnis**, untuk bahan riset strategi. Pasangannya: [ABOUT_PROJECT.md](ABOUT_PROJECT.md) (gambaran umum proyek, status teknis, dan peta dokumen).
> Disusun 2026-12-22 dari: `docs/reports/2026-12-15-research-business-technical-pivot-analysis.md`, `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md`, `docs/decisions.md`, `docs/ai_sync/RFC_003/004/005/010/014/015/017` + catatan konsensusnya, `docs/archive/legacy-notes/*`, `CHANGELOG.md`, isi halaman hukum dan FAQ di `src/`, serta migrasi `supabase/migrations/` (harga, kuota, misi).
>
> **Label:** ✅ fakta di kode/DB/ADR · 🟡 rencana atau usulan, belum jadi kenyataan · 🧮 hitungan saya dari angka di dokumen (bukan angka resmi) · ❓ belum ada bukti, perlu keputusan atau data.
>
> **Peringatan jujur:** semua proyeksi uang di bawah adalah **asumsi**. Tidak ada satu pun data pengguna nyata, konversi, atau retensi di repo. Angka pasar dikutip dari laporan 2026-12-15 (sumber sekunder yang disebut laporan itu: Cube Asia, Market Research Indonesia, Statista, dll.). Saya tidak memverifikasi ulang.

---

## 1. Inti strategi dalam 8 baris

1. **Masalah:** pembeli skincare Indonesia takut salah beli (boncos, breakout, produk tanpa BPOM) dan bingung menggabung bahan aktif.
2. **Produk:** satu asisten chat (**Skinsistant AI**) yang juga bisa memindai wajah dan kemasan produk. Hasil berupa kartu visual.
3. **Pembeda dari ChatGPT/Gemini gratis:** memori kulit 28 hari, aturan bentrok bahan dari database terverifikasi, kartu visual, katalog produk BPOM dengan tautan beli.
4. **Uang masuk (rencana):** komisi affiliate → paket eceran AI Credits (QRIS) → paket 30 hari Pro → sponsor brand.
5. **Uang masuk (yang sudah jalan di kode):** paket prabayar 30 hari **Glow Rp 25.000** dan **Pro Rp 49.000** lewat Tripay.
6. **Biaya utama:** panggilan AI Google Gemini (±Rp 55–97 per permintaan di model hemat). Server awal Rp 0.
7. **Pagar hukum:** produk kosmetik edukatif, bukan alat medis. Dilarang klaim diagnosis/terapi. Foto wajah = data biometrik (UU PDP).
8. **Kelemahan terbesar:** belum ada bukti pasar. Semua angka konversi dan komisi masih asumsi, dan ekonomi kredit gratis di database masih bocor.

---

## 2. Pasar dan pelanggan

### 2.1 Pasar (dikutip dari laporan 2026-12-15) 🟡 belum diverifikasi ulang
- Industri kecantikan Indonesia ±US$ 9,7–10,5 miliar. Skincare segmen terbesar ±US$ 3,1 miliar (pertumbuhan ±4–7% per tahun, lebih cepat di online).
- Transaksi kecantikan online di Shopee, TikTok Shop, Lazada > Rp 137 triliun. >90% pendapatan dari segmen terjangkau (mass/masstige). 1.300–1.500 industri kosmetik terdaftar di BPOM.

### 2.2 Siapa pelanggannya
Tidak ada dokumen persona atau riset pengguna formal di repo ❓. Yang tersirat dari dokumen:
- **Pembeli skincare mass/masstige di Indonesia**, banyak yang membeli karena tren TikTok/Shopee.
- **Pengguna mayoritas mobile** (ADR 003: "Pengguna Skincluv mayoritas memakai perangkat mobile"). Didesain sebagai PWA, dengan APK dibekukan.
- Bahasa produk santai ala Gen Z ("narasi Gen Z Pro" di keluaran scan), nada "Teman Meja Rias", "bukan dashboard SaaS yang kaku".
- Rasa takut yang dijawab: boncos, breakout karena produk viral, merkuri/hidrokuinon tanpa izin BPOM, bentrok bahan.

### 2.3 Pesaing
**Tidak ada analisis pesaing bernama** (aplikasi skincare lain) di dokumen mana pun ❓. Satu-satunya pembanding yang dibahas adalah **ChatGPT/Gemini gratis**. Ini celah riset yang layak Anda isi.

---

## 3. Proposisi nilai dan pembeda (apa yang dijual)

| Keunggulan | Bukti di produk | Seberapa sulit ditiru |
|---|---|---|
| **Memori kulit 28 hari** (tipe kulit, alergi, produk yang dipakai, progres scan) dengan consent | Tabel memori + ringkasan sesi, perbandingan scan ambang 5 poin | Sedang. Nilainya naik seiring data per pengguna |
| **Bentrok bahan dari database terverifikasi** | Tabel `ingredient_interactions`, `clinical_condition_rules` (dasar: RFC 004, daftar kontraindikasi) | Sedang. Kuncinya kurasi data dan reputasi |
| **Kartu visual di chat** (jadwal pagi/malam, matriks bentrok, perbandingan produk) | 3 jenis kartu sudah jalan | Mudah ditiru fiturnya |
| **Katalog produk lokal BPOM + tautan beli** | Kolom `listing_type` (`affiliate`, `endorse`) ada. Katalog baru ±seed awal | Bergantung kurasi 30–50+ produk, belum dikerjakan 🟡 |
| **Privasi** (data biometrik, hapus akun, tidak dijual) | Privacy Center, hapus total foto; usulan foto auto-hapus 24 jam 🟡 | Mudah diklaim, sulit dibuktikan |
| **Data flywheel**: scan pengguna memperkaya kamus bahan dan cache formula (hemat token) | Migrasi 032, RPC ingest. Korelasi masalah-kulit × produk **anonim tanpa `user_id`** | Potensial aset jangka panjang (lihat 7.5) |

**Risiko yang diakui laporan sendiri:** *Novelty Trap* (orang cek wajah sekali lalu pergi, siklus kulit 28–40 hari) dan *Subscription Remorse*. Karena itu langganan bulanan sengaja ditunda.

**Positioning/copy resmi (landing 2026-12-15):** "Pahami kebutuhan kulitmu sebelum salah pilih skincare." Badge "Teman Rapat Meja Riasmu". Kata resmi: *AI Skin Assessment, Analisis Komposisi, Skinsistant AI, AI Credits, Glow Missions*. Dilarang: diagnosis, terapi, resep, klinis, medis, dermatologis, "100% aman", "formula aman".

---

## 4. Alur nilai dan uang

```mermaid
flowchart LR
  A["Akuisisi organik<br/>TikTok / Reels"] --> B["Daftar akun<br/>(Turnstile anti-bot)"]
  B --> C["Skinsistant AI:<br/>chat + cek kemasan + cek wajah"]
  C --> D{"Credits habis?"}
  D -- "Ya" --> E["Beli paket<br/>(QRIS via Tripay)"]
  C --> F["Kartu perbandingan produk<br/>+ tautan affiliate"]
  F --> G["Komisi Shopee / TikTok Shop"]
  E --> H["Pendapatan paket"]
  C --> I["Biaya AI Gemini<br/>per permintaan"]
```

Akuisisi organik adalah satu-satunya mesin pertumbuhan yang disebut. Laporan menulis: "tidak ada yang tahu aplikasinya ada" adalah risiko utama, tetapi **belum ada penanggung jawab atau rencana konten tertulis** ❓.

---

## 5. Model pendapatan (rinci)

### 5.1 Yang SUDAH ada di kode/database ✅

| Paket | Harga tagih | Harga coret (tampilan) | Kuota | Catatan |
|---|---|---|---|---|
| **Free** | Rp 0 | — | 0 kuota paket. Pakai **Credits** dari Misi Glow | Saldo awal akun = 0 (tidak ada bonus daftar) |
| **Glow** | **Rp 25.000** / 30 hari | Rp 50.000 ("Hemat 50%", badge "Ramah Kantong") | 100 *Universal AI Uses* | Migrasi 051, 077, 083 |
| **Pro** | **Rp 49.000** / 30 hari | Rp 99.000 ("Hemat 51%", badge "Rekomendasi Utama") | 500 *Universal AI Uses* | Daftar fitur di DB: analisis layering, Deep Memory, badge PRO, prioritas. Pencarian web sudah **terbuka untuk semua pengguna** menurut FAQ, jadi daftar fitur di DB (migrasi 051/077) sebagian usang |

- **Bukan langganan.** Ini **prabayar 30 hari sekali bayar**, tanpa auto-debit (RFC 010, Syarat & Ketentuan, FAQ). Masa habis → otomatis turun ke Free. Sisa kuota hangus, tidak bisa diuangkan.
- Perpanjangan: membeli lagi memperpanjang dari tanggal kedaluwarsa dan **mereset kuota** (RFC 010).
- Pembayaran: QRIS, Virtual Account (BCA, Mandiri, BRI, BNI, Permata), Alfamart/Indomaret, e-wallet, via **Tripay**. Tidak menyimpan kartu.
- **Harga coret** disimpan terpisah (`original_price_idr`). Yang ditagihkan selalu `price_idr` (Invarian 18). Persentase diskon hanya tampilan.
- **Kuota universal:** satu kuota dipotong 1 per permintaan fitur (chat, scan wajah, scan komposisi), tidak peduli fitur apa. Ini penting untuk margin (lihat 6.3).
- **Credits** (mata uang terpisah dari kuota) dipakai pengguna Free. Biaya: chat 1, scan komposisi 3, scan wajah 5, rutinitas 2, validasi wajah 0.
- **Kebijakan refund** (Pusat Bantuan): penuh dalam 3×24 jam kerja hanya untuk pemotongan ganda, pass gagal terbit >24 jam, gangguan sistem >24 jam di hari pertama, atau transaksi tidak diotorisasi. **Tidak refund** untuk berubah pikiran atau kuota hangus. Klaim maksimal 7 hari kalender.
- **Admin** bisa mengubah harga, kuota, diskon, dan melihat margin lewat `/admin` (Transaksi & Paket). Jadi angka di DB bisa sudah berubah dari migrasi. **Cek harga live sebelum menganalisis.**

### 5.2 Yang DIRENCANAKAN tetapi belum jalan 🟡

| # | Sumber | Rencana | Asumsi kunci |
|---|---|---|---|
| 1 | **Affiliate** Shopee + TikTok Shop | Utama sejak hari-1. Pilih produk **Komisi XTRA** (Shopee reguler dibatasi Rp 10.000/pesanan). Pakai Sub ID untuk melacak klik | Komisi Rp 9.000–15.000 per serum Rp 100 rb (12–18% di TikTok Beauty). **Komisi dan konversi nyata belum diketahui** |
| 2 | **Paket eceran AI Credits** (sekali bayar, QRIS) | Paket Coba Rp 15.000 = 40 Credits; Paket Rutin Rp 29.000 = 90 Credits; berlaku 90 hari | Margin kotor >80% (🧮 lihat 6.2) |
| 3 | **Pro Pass berbobot** | Rp 49.000 = **200 Credits** (bukan 500 panggilan datar), tahap 2 | Dibuka setelah retensi mingguan terbukti |
| 4 | **Sponsor / endorsement brand BPOM** | Flat fee Rp 2–5 juta/bulan, label jujur "Disponsori / Pilihan Partner". Kolom `endorse` sudah ada | Tahap 3, saat pengguna aktif >5.000. Wajib tetap lolos filter kontraindikasi |
| — | **Iklan video di misi** | **Ditinggalkan.** ≈ Rp 30 per tontonan vs biaya AI Rp 55–312 | Final |

### 5.3 Perbedaan rencana vs kenyataan (penting untuk riset)

| Hal | Kenyataan di DB | Rencana |
|---|---|---|
| Bentuk jualan | Pass 30 hari (Glow 25k/100, Pro 49k/500) | Paket eceran 15k/29k (90 hari) + Pro 49k/200 Credits |
| Jatah gratis | Misi harian/mingguan/streak, saldo awal 0 | Maksimal **15 Credits seumur hidup**, misi harian dimatikan |
| Hapus foto | Disimpan sampai pengguna hapus | Auto-hapus ≤24 jam (default) |
| Kuota Pro | 500 pemakaian datar | 200 Credits berbobot |

Status: **semua perubahan rencana masih "Hold Fase P2"** (`docs/decisions.md`, ADR 003 butir 5). Keputusan Anda dan co-founder yang menentukan.

---

## 6. Ekonomi unit

### 6.1 Biaya AI per permintaan (tarif resmi Google 2026-12-15, kurs Rp 16.000/USD, dari laporan riset) 🟡 perlu dicek ulang

| Fitur | Model (sekarang) | Biaya per permintaan | Credits yang dipotong |
|---|---|---|---|
| Validasi wajah | `gemini-3.1-flash-lite` | ±Rp 11–20 | 0 |
| Scan komposisi | `gemini-3.5-flash-lite` | ±Rp 55 | 3 |
| Chat Skinsistant | `gemini-3.5-flash-lite` + Search Grounding | ±Rp 55–70 | 1 |
| Scan wajah | `gemini-3.5-flash-lite` | ±Rp 97 | 5 |
| Scan wajah (upgrade) | `gemini-4-hydrogen` | ±Rp 312 | 5 |

- Pencarian web: 5.000 request gratis per bulan, lalu ±US$ 14 per 1.000 (laporan menyebut "3 × $14" untuk overage).
- **Asumsi dasar laporan: rata-rata Rp 55 per Credit.** Catatan 🧮: scan komposisi Rp 55 untuk 3 Credits, scan wajah Rp 97 untuk 5 Credits, chat Rp 55–70 untuk 1 Credit. Jadi biaya sebenarnya per Credit sangat berbeda: **chat paling mahal per Credit (Rp 55–70), scan komposisi dan scan wajah paling murah (±Rp 18–19)**. Asumsi "Rp 55 per Credit" cocok untuk chat saja, dan terlalu pesimis untuk scan.
- Hati-hati dengan **RFC 003 (2026-09-23)** yang menyebut margin 99,1% dengan biaya Rp 4,28 per permintaan. Itu memakai tarif model lama ($0,10/$0,40 per juta token). **Sudah usang**, biaya sekarang ±13–23 kali lebih besar.
- Model yang sempat dipakai (`gemini-2.5-flash`, `gemini-3.5-flash`) **sudah deprecated** (Google mengalihkan otomatis ke model yang ±5× lebih mahal per 1 Jan 2027). Ini bukti risiko harga dari vendor tunggal.

### 6.2 Harga jual vs biaya 🧮

| Produk | Harga | Bersih setelah biaya QRIS (Rp 750 + 0,7%) | Biaya AI jika dipakai penuh | Margin kotor |
|---|---|---|---|---|
| Paket Coba 40 Credits | Rp 15.000 | Rp 14.145 | 40 × Rp 55 = Rp 2.200 | ±84% |
| Paket Rutin 90 Credits | Rp 29.000 | Rp 28.047 | 90 × Rp 55 = Rp 4.950 | ±82% |
| Pro 200 Credits (rencana) | Rp 49.000 | Rp 47.907 | 200 × Rp 55 = Rp 11.000 | ±77% |
| **Glow DB** (100 uses) | Rp 25.000 | Rp 24.075 | 100 × Rp 55–97 = Rp 5.500–9.700 | ±60–77% |
| **Pro DB** (500 uses) | Rp 49.000 | Rp 47.907 | 500 × Rp 55–97 = Rp 27.500–48.500 | **±0–43%**. Dengan scan wajah Hydrogen (Rp 312) bisa **rugi** |

Harga per Credit di paket eceran: Rp 322–375 (vs biaya Rp 55) → markup ±6–7×.
Biaya VA bank (Rp 4.250–5.500) memakan **17–22%** dari paket Rp 25–29 rb. Karena itu QRIS dijadikan utama dan biaya VA dibebankan ke pembeli (atau VA hanya ≥ Rp 50.000). Aturan ini **belum diterapkan** 🟡.

### 6.3 Titik rawan margin
1. **Pro DB (500 pemakaian datar)** adalah celah: laporan menghitung rugi hingga **−Rp 112.500 per power user**. Penyebabnya: 1 pemakaian dipotong sama untuk chat murah dan scan mahal. Solusi di rencana: kuota **berbobot** (Credits).
2. **Misi gratis** bocor (lihat 6.4).
3. **Model upgrade** (Hydrogen) hanya layak untuk pengguna berbayar dan dibatasi 5–10 kali per bulan.

### 6.4 Kebocoran kredit gratis (masih terbuka di DB) ✅🧮
Audit laporan: pengguna gratis bisa memanen **300–400 Credits/bulan** dari login harian, chat harian (+2 Credits untuk biaya 1), scan wajah harian (+3 Credits per scan berbiaya 5; mingguan +10), streak (+25, +100). Biaya AI nyata ±**Rp 15.000–35.000 per pengguna per bulan** (hampir setara pendapatan 1 paket Glow). 100 pengguna "pemanen" menghabiskan anggaran Rp 100.000 dalam beberapa hari.

Aturan pengganti (🟡): 15 Credits seumur hidup (5+5+5), referral +10 (maks 3/bulan, hanya cair setelah teman verifikasi + isi profil), streak → lencana dan laporan 28 hari, 7 misi dimatikan permanen.

### 6.5 Biaya akuisisi dan titik impas 🧮
- Biaya jatah gratis terburuk per pengguna baru: **15 × Rp 55 = Rp 825**. Rp 100.000 menampung ±120 pengguna baru.
- Satu pembeli Paket Coba menghasilkan margin ±Rp 11.945 → **menutup biaya ±14 pengguna gratis**. Jadi konversi gratis→bayar yang dibutuhkan untuk impas jatah gratis ≈ **7%**.
- Atau satu transaksi affiliate (Rp 9.000) menutup ±11 pengguna gratis → ≈ **9%** pengguna harus membeli lewat tautan.
- Simulasi laporan mengasumsikan 4% pembeli paket + 6% transaksi affiliate per 100 pengguna aktif (angka ini **tidak dibuktikan**).

### 6.6 Simulasi laporan (asumsi konservatif, belum terbukti)

| Skenario | Masuk bersih/bulan | Biaya/bulan | Hasil |
|---|---|---|---|
| A. 100 pengguna aktif, infra Rp 0 | Rp 110.580 | Rp 91.300 | **+Rp 19.280**. Rugi maksimal bila 0 penjualan: −Rp 82.500 |
| B. 500 pengguna, bayar Supabase Pro Rp 400 rb | Rp 709.116 | Rp 878.500 | **−Rp 169.384**. Jangan upgrade server sebelum 700–1.000 pengguna aktif |
| C. 2.000 pengguna | Rp 5.600.040 (Rp 7,6 jt dgn 1 sponsor) | Rp 2.992.000 | **+Rp 2.608.040** (+Rp 4,6 jt dgn sponsor) |

Catatan 🧮: skenario C mengasumsikan 1.880 pengguna gratis memakai rata-rata 10 Credits/bulan, sementara aturan baru membatasi jatah gratis **15 Credits seumur hidup**. Asumsi dan aturan tidak sepenuhnya sejalan. Biaya Search overage Rp 672.000 juga ikut. Revisi dulu sebelum dipakai untuk keputusan.

### 6.7 Struktur biaya tetap
- **Awal: Rp 0/bulan** dengan Supabase Free (500 MB DB, 1 GB storage, 500 rb invokasi Edge/bulan), Cloudflare Pages Free, Tripay tanpa biaya bulanan, Google AI Studio Tier 1 dengan **spend cap Rp 85.000–100.000**.
- Risiko Free Tier: database *auto-pause* (perlu workflow keepalive), **tidak ada backup otomatis**, storage 1 GB cepat penuh oleh selfie (alasan usulan hapus foto 24 jam, hemat >95%).
- Supabase Pro US$ 25/bulan (±Rp 400.000) hanya setelah kas masuk > Rp 1 juta/bulan.

---

## 7. Risiko strategi dan pertanyaan terbuka

### 7.1 Janji publik yang bertabrakan dengan rencana ✅ (temuan saya, dari kode)
- **FAQ publik** (`publicFaqData.tsx`) menjawab "cara pakai gratis" dengan "kumpulkan Credits lewat Misi Glow, seperti **check-in harian**". Landing menjanjikan "**Gratis AI Credits Awal**". Padahal akun baru bersaldo 0, dan rencana bisnis **mematikan check-in harian**. Kalau rencana diterapkan, copy publik harus diubah dulu, atau pengguna merasa dibohongi.
- **Syarat & Ketentuan dan Kebijakan Refund** hanya mengatur *Prepaid 30-Day Access Pass* (Glow/Pro). **Paket eceran Credits (masa 90 hari) belum diatur** → perlu klausul baru (masa berlaku, hangus, refund) sebelum dijual.

### 7.2 Harga coret
Glow dan Pro tampil dengan harga coret Rp 50.000 dan Rp 99.000 yang tidak pernah dijual pada harga itu (diset permanen lewat migrasi 083). Itu cara tampil yang umum, tetapi **berisiko dianggap diskon palsu** di bawah UU Perlindungan Konsumen. Tidak ada dokumen yang membahas ini ❓ (pendapat saya, perlu kajian hukum).

### 7.3 Ketergantungan vendor
- AI dan Search bertumpu pada **satu penyedia (Google)**. Harga naik ±5× karena model lama deprecated. Insiden produksi: Gemini 503 saat lonjakan (RFC 021). Ada fallback antar-model Gemini, bukan antar vendor.
- Penyedia lain (Groq/Qwen, OpenRouter, Tavily, Claude) disebut di dokumen lama dan **sudah tidak dipakai** di runtime.

### 7.4 Regulasi yang membatasi cara menjual
- **Non-terapeutik** (UU Kesehatan 17/2023, Permenkes 62/2017 alat kesehatan/SaMD): copy pemasaran tidak boleh menjanjikan diagnosis atau penyembuhan. Frasa BPOM: boleh "merawat kulit berjerawat", dilarang "menghilangkan jerawat", "100% ampuh", status "Aman/Terverifikasi BPOM" palsu.
- **Data biometrik** (UU PDP 27/2022): wajib consent, hak hapus total. Faktur Tripay tetap disimpan untuk pajak.
- **Rekomendasi produk berbayar/berafiliasi**: perlu label jelas ("Disponsori") dan filter kontraindikasi agar kepercayaan tidak runtuh.
- **Badan hukum:** belum ada PT/CV. Tripay perorangan (KTP + rekening nama sama). Akun, domain, billing atas nama satu pribadi. Laporan menyarankan **perjanjian tertulis 1 halaman** berdua sebelum uang pertama masuk ❓ (belum ada bukti sudah dibuat).

### 7.5 Aset data dan janji privasi
Sistem menyimpan korelasi **anonim** (masalah kulit × tipe kulit × produk × bahan × jumlah) tanpa `user_id`, dipakai di halaman "Tren & Riset Pasar" admin (founder sengaja memisahkannya dari data pribadi). **Tidak ada rencana menjual insight ke brand/B2B** di dokumen ❓. Perhatian: FAQ publik berjanji "data pengguna tidak pernah diperjualbelikan". Menjual insight agregat anonim berpotensi tetap sesuai hukum, tetapi harus dicek terhadap janji itu. Ini opsi strategis yang belum dibahas siapa pun (pendapat saya).

### 7.6 Hal yang belum terbukti
- Pengguna mau membayar? Berapa persen? ❓
- Pengguna kembali tiap minggu (retensi)? Siklus kulit 28 hari melawan kebiasaan "cek sekali lalu pergi". Streak diganti lencana dan laporan 28 hari (belum teruji).
- Konversi klik→beli affiliate, atribusi di HP (cookie Shopee 7 hari, in-app browser Instagram/TikTok bisa memutus atribusi), pajak PPh atas komisi ❓.
- Sponsor akan bayar Rp 2–5 juta setelah >5.000 pengguna aktif ❓ (angka itu belum diuji ke calon brand).
- Apakah Tripay sudah aktif? Dokumen September (RFC 010/017) menyebut "akun Tripay sudah terverifikasi" dan "Tripay KYC" sedang diajukan, sedangkan laporan Desember menyebut perlu cek ketersediaan pendaftaran. **Kontradiksi.** ❓
- Apakah sudah ada pengguna nyata? Dokumen Desember memperlakukan rilis sebagai "beta awal ke 50–100 pengguna pertama". Tidak ada angka pengguna di repo ❓.

### 7.7 Tim
Dua founder dengan peran di RBAC: **tech lead (Person A)** dan **business lead (Person B)**. Rencana kerja 2 minggu awal: jalur produk/teknis dan jalur bisnis (kurasi 30–50 produk BPOM + link Shopee Affiliate, 5 konten organik TikTok/Reels, pendaftaran Tripay, perjanjian tertulis). **Pembagian siapa mengerjakan apa belum tercatat** ❓.

---

## 8. 7 keputusan co-founder yang menunggu (dari dokumen) ❓

1. Skinsistant AI jadi pintu utama → ✅ disetujui (handoff 2026-12-20).
2. Jatah gratis 15 Credits seumur hidup + referral terverifikasi (matikan klaim harian).
3. Mulai dengan Affiliate (Komisi XTRA) + paket eceran QRIS dulu, Pro dan sponsor menyusul.
4. QRIS utama, biaya VA/Minimarket ke pembeli (atau minimum Rp 50 rb).
5. Hapus foto wajah otomatis ≤24 jam sebagai default.
6. Pisah `admin.skincluv.com` + Cloudflare Access dan kurasi 15–50 produk BPOM Affiliate (laporan 12-15 menyebut 15–30 di satu bagian dan 30–50 di bagian lain).
7. Siapa pegang konten akuisisi, atas nama siapa Tripay, dan kapan menandatangani kesepakatan tertulis.

---

## 9. Daftar pertanyaan untuk riset strategi Anda

**Pasar & pelanggan**
- Siapa segmen pertama yang paling sakit? (remaja/mahasiswi, ibu muda, pekerja kantoran, pria?)
- Siapa pesaing langsung di Indonesia (aplikasi scan skincare, chatbot beauty, fitur di e-commerce)? Belum ada petanya.

**Penawaran & harga**
- Prabayar 30 hari, paket eceran, atau campuran? Apa yang membuat orang membeli kedua kalinya?
- Apakah "Free" harus punya jatah awal nyata (15 Credits) agar janji landing jujur?
- Harga Rp 15k/29k/49k vs Rp 25k/49k: mana yang diuji ke 50–100 pengguna pertama?

**Pendapatan**
- Affiliate sebagai tulang punggung: apakah komisi cukup, dan apakah rekomendasi tetap netral jika komisi berbeda per produk?
- Kapan sponsor layak dibuka dan bagaimana menjaga kepercayaan?
- Apakah insight pasar anonim bisa jadi lini bisnis, dan bagaimana dengan janji privasi?

**Biaya & risiko**
- Berapa kuota gratis maksimal yang tidak membuat anggaran Rp 100 rb habis?
- Apa rencana jika Google menaikkan harga lagi atau mencabut model?
- Siapa yang menanggung risiko hukum bila rekomendasi menimbulkan iritasi? (Syarat sudah membatasi tanggung jawab dan mewajibkan patch test.)

**Organisasi**
- Pembagian peran dan bagi hasil berdua, kepemilikan akun/domain/kode, dan kapan badan usaha dibuat.

---

## 10. Sumber utama (baca ini untuk detail)

| Topik | File |
|---|---|
| Riset bisnis + teknis lengkap, simulasi, blind spot | `docs/reports/2026-12-15-research-business-technical-pivot-analysis.md` |
| Ringkasan bahasa awam untuk rapat co-founder | `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md` |
| Keputusan arsitektur dan Hold Fase P2 | `docs/decisions.md` (ADR 003, 004) |
| Model akses prabayar 30 hari | `docs/ai_sync/RFC_010_*` + catatan konsensus |
| Akuntansi biaya AI, deposit, runway | `docs/ai_sync/RFC_014_*`, `RFC_015_*` |
| Kontraindikasi bahan dan BPOM | `docs/ai_sync/RFC_004_skincare_clinical_kimi.md` |
| Batas klaim dan istilah | `AGENTS.md` Invarian 17–23, `docs/glossary.md` |
| Misi dan ekonomi kredit lama | `docs/ai_sync/RFC_005_*`, migrasi 024, 053, 102 |
| Harga paket di DB | migrasi 051, 077, 083 |
| Syarat, refund, FAQ publik | `src/components/legal/*`, `src/components/faq/publicFaqData.tsx` |
| Naskah landing resmi | `docs/reports/2026-12-15-copywriter-landing-page-official-copy.md` |
| Asal-usul fitur admin finansial (dialog founder) | `docs/archive/legacy-notes/laporan-lengkap-admin-dan-privacy.md` |
