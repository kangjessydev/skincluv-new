# Tentang Proyek Skincluv

> **Satu pintu untuk memahami proyek ini.** Disusun 2026-12-22 dari pembacaan `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/project-brief.md`, `docs/decisions.md` (ADR 001–004), `docs/glossary.md`, `docs/reports/` (laporan bisnis & pivot 2026-12-15, blueprint UI/UX, audit), `docs/handoff/`, `docs/ai_sync/` (RFC), `docs/archive/legacy-notes/`, serta pengecekan langsung ke `package.json`, rute `src/routes/`, dan migrasi `supabase/migrations/`.
>
> **Untuk riset strategi bisnis, baca juga [BUSINESS_BRIEF.md](BUSINESS_BRIEF.md)** (pasar, harga, ekonomi unit, risiko, pertanyaan terbuka).
>
> **Cara membaca label status:**
> - ✅ **BERLAKU** — terbukti di kode/DB/ADR terbaru.
> - 🟡 **DISEPAKATI TAPI DI-HOLD / BELUM DIIMPLEMENTASI** — ada di dokumen bisnis, belum jadi kenyataan di produk.
> - ⚠️ **USANG** — dokumen lama yang bertentangan dengan keadaan sekarang. **Jangan dipakai.**
> - ❓ **BELUM ADA BUKTI KEPUTUSAN** — perlu konfirmasi Anda.

---

## 1. Satu paragraf

**Skincluv** adalah asisten perawatan kulit berbasis AI untuk pasar Indonesia. Pengguna membuka aplikasi dan langsung masuk ke ruang chat dengan **Skinsistant AI**. Di situ mereka bisa bertanya soal kulit, memotret kemasan produk untuk dicek bahannya, atau memindai wajah untuk *AI Skin Assessment*. Hasilnya tampil sebagai kartu visual di dalam chat, bukan paragraf panjang. Bedanya dengan ChatGPT atau Gemini gratis: Skincluv mengingat kondisi kulit pengguna dari waktu ke waktu, dan peringatan bentrok bahan serta kontraindikasi diambil dari database terverifikasi, bukan dari karangan AI.

**Tujuan bisnis:** membantu orang Indonesia tidak salah beli skincare (takut boncos, takut breakout karena produk viral, takut produk tanpa BPOM, bingung menggabung retinol, AHA/BHA, vitamin C, niacinamide). Uang masuk dari komisi affiliate dan penjualan AI Credits. Detail di bagian 5.

---

## 2. Perubahan ide terbesar: "Skinsistant-First" ✅

Ini yang Anda setujui. **Bagian ini menggantikan ide awal.**

| | Ide awal (usang ⚠️) | Ide sekarang (berlaku ✅) |
|---|---|---|
| Pintu masuk | 3 menu terpisah: Scan Wajah, Scan Komposisi, Chatbot | **Satu ruang chat Skinsistant AI** sebagai beranda setelah login (`/chatbot`) |
| Scan wajah/kemasan | Halaman sendiri | Dipicu dari chat (foto kemasan langsung di kotak chat, tombol cek wajah). Halaman `/face-scan` dan `/ingredient-scan` tetap ada sebagai alat |
| Hasil | Halaman hasil panjang | **Kartu visual di dalam chat** (Skincare Artifacts) |
| `/dashboard` | Beranda penuh banner, grid 8 ikon, cuaca palsu | **"Ringkasan Kulit"**: pendamping chat berisi skor, tren 28 hari, ringkasan keamanan produk. Banner APK, grid ikon dan cuaca palsu **dihapus** |
| Fokus bisnis | "Aplikasi scan + gamifikasi koin" | **Konsultasi + affiliate + AI Credits** |
| Admin | 18 halaman | **5 menu** |

**Kronologi keputusan (dengan sumber):**
1. **2026-12-15** — Riset pivot dan ringkasan co-founder mengusulkan "Skinsistant-First" (`docs/reports/2026-12-15-research-business-technical-pivot-analysis.md`, `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md`).
2. **2026-12-20** — Pivot diterapkan. Handoff bertanda *"Disetujui user: ya"* (`docs/handoff/2026-12-20-asisten-to-frontend-skinsistant-first-pivot.md`): default login ke `/chatbot`, Skinsistant menu #1, welcome hero, composer terpadu.
3. **2026-12-20** — Chat-First Shell ala Claude/ChatGPT: sidebar riwayat percakapan, `+ Chat Baru`.
4. **2026-12-20 (ADR 003)** — Satu shell konsumen untuk 17 rute. **Koreksi dari Anda:** pengguna mayoritas mobile, jadi navigasi bawah jempol **dipertahankan**. Nav bawah hanya disembunyikan saat chat aktif, streaming, atau composer difokus. Admin dipangkas 18 → 5 menu.
5. **2026-12-21 (ADR 004)** — Pola 1 "Skinsistant-First Hub" dengan DNA visual mobile commit `37de76d` (avatar ring, kapsul AI Credits `+`, Mini Skin Card). UI dimigrasi total dari Vanilla CSS `cluv-*` ke **Tailwind CSS v4 + shadcn/ui**. Desktop: sidebar kiri 264px ala Claude/ChatGPT.

**Navigasi mobile sekarang:** `Chat · Beranda · [Scan]` (tombol tengah) `· Riwayat · Profil`.

---

## 3. Fitur & status

| Fitur | Cara kerja sekarang | Status |
|---|---|---|
| **Skinsistant AI** | Chat dengan progres nyata (SSE): konteks → bahan → riwayat scan → pencarian web → jawaban. Google Search Grounding dengan sumber yang bisa diklik. Memori kulit dengan consent. Feedback jempol atas/bawah. | ✅ |
| **Kartu visual di chat** | `conflict_matrix` (bentrok bahan, 100% dari tabel `ingredient_interactions`), `routine_plan` (jadwal pagi/malam), `product_comparison` (produk BPOM + tautan affiliate), kartu ringkasan scan wajah/komposisi | ✅ |
| **Skin Assessment (scan wajah)** | Validasi wajah di perangkat (MediaPipe) → gerbang `face_validation` 0 kredit → `face_analysis` (3 zona wajah, skor, bahan rekomendasi). Foto sama persis tidak dipotong kredit dua kali (hash SHA-256, 48 jam) | ✅ |
| **Analisis Komposisi (scan kemasan)** | OCR bahan → skor keamanan formula, rating komedogenik, panduan layering | ✅ |
| **Ringkasan Kulit** (`/dashboard`) | Skor, tren 28 hari, komparasi dua scan dengan ambang 5 poin | ✅ |
| **Riwayat Scan** | Timeline. Scan duplikat (`is_repeat`) disaring dari tren | ✅ |
| **Glow Missions** (`/missions`) | Masih aktif dengan aturan lama (lihat bagian 5, ini sumber risiko biaya) | ✅ aktif · ⚠️ aturan ekonominya akan diubah |
| **Paket & Pembayaran** | Tripay (QRIS, VA, minimarket) | ✅ |
| **Privacy Center** | Hapus data, cabut consent (UU PDP) | ✅ |
| **Anti-bot** | Cloudflare Turnstile di daftar, login, lupa password, kontak | ✅ |
| **Admin 5 menu** | `Ringkasan`, `Pengguna`, `Transaksi & Paket`, `Katalog Produk`, `Pengaturan AI & Pesan CS`. Akses per peran (RBAC) | ✅ |
| **APK Android (Capacitor)** | Folder `android/` dan konfigurasi masih ada. Banner dan halaman unduh **dihapus**, `/download` dialihkan ke `/` | 🟡 dibekukan |
| **Auto-hapus foto wajah 24 jam** | Diusulkan sebagai setelan bawaan | 🟡 belum aktif |
| **Kartu sponsor brand** | Rencana tahap 3 | 🟡 belum ada |

---

## 4. Teknologi yang berlaku sekarang

| Lapisan | Sekarang ✅ | Dokumen usang yang masih menyebut hal lain ⚠️ |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Zustand | — |
| Styling | **Tailwind CSS v4 + shadcn/ui** (`@/components/ui`). CSS `cluv-*` sudah dihapus total, bundle CSS 333 kB → 104 kB | `README.md` ("Vanilla CSS"), `AGENTS.md` §5.5–5.15 (aturan `cluv-*`, sudah *superseded by ADR 004*), `docs/frontend/CLUV_*` |
| Data fetching | TanStack Query **sudah dihapus** dari dependensi | `README.md` dan `docs/project-brief.md` masih menyebutnya |
| Backend/DB | Supabase (Postgres + RLS, Auth, Storage, Edge Functions Deno), ±103 migrasi | — |
| Model AI | **Seluruhnya Google Gemini** (migrasi 088, 100): `face_validation` → `gemini-3.1-flash-lite`; `ingredient_scan`, `chatbot`, `face_analysis` → `gemini-3.5-flash-lite`. Bisa diganti ke `gemini-4-hydrogen` lewat admin | `docs/glossary.md` dan `docs/project-brief.md` ("Qwen 2.5 72B / OpenRouter", "Tavily"), `README.md` ("Claude"), `AGENTS.md` Invarian 2 ("gemini-3.5-flash"), `docs/ai_sync/RFC_021` (membahas model lama) |
| Pencarian web | Google Search Grounding bawaan Gemini + sanitasi privasi | Tavily disebut di dokumen lama |
| Pembayaran | Tripay | — |
| Hosting | **Belum konsisten di dokumen** ❓ (lihat bagian 8) | `README.md` (Vercel), `PRODUCTION_DEPLOYMENT_AND_APK_GUIDE.md` (Netlify), laporan bisnis (Cloudflare Pages) |
| Pemisahan build | `build:app` dan `build:admin` terpisah (0 chunk admin di bundle publik) | — |

**Kondisi terakhir (commit `268f07b`, branch `feat/tailwind-shadcn-rebuild`, 2026-12-21):** build hijau, 21 file tes / 199 tes Vitest lulus, lint 0 error (24 warning). Ada perubahan yang belum di-commit di working tree saat dokumen ini ditulis.

---

## 5. Model bisnis

### 5.1 Sumber pendapatan (rencana bertahap) — `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md`

| # | Sumber | Keputusan | Status |
|---|---|---|---|
| 1 | **Iklan video di misi** | **Ditinggalkan.** Sekitar Rp 30 per tayangan, sedangkan 1 layanan AI jauh di atasnya | ⚠️ jangan dihidupkan lagi |
| 2 | **Affiliate Skincare** (Shopee dan TikTok Shop) | Utama sejak hari ke-1. Pilih produk berlabel **Komisi XTRA** (Shopee reguler dibatasi Rp 10.000 per pesanan). Perkiraan komisi Rp 9.000–15.000 per serum Rp 100 rb | 🟡 katalog 30–50 produk belum dikurasi |
| 3 | **Paket eceran AI Credits (QRIS)**, sekali bayar tanpa ikatan | Utama tahap awal. Contoh: Rp 15.000 untuk 40 Credits, Rp 29.000 untuk 90 Credits, berlaku 90 hari | 🟡 **belum ada di DB** |
| 4 | **Pro** Rp 49.000, kuota terukur (rencana: 200 Credits berbobot) | Tahap 2, setelah pengguna terbukti kembali tiap minggu | ✅ sudah ada sebagai **pass prabayar 30 hari** (500 pemakaian datar), bukan langganan auto-debit. Versi berbobot 🟡 |
| 5 | **Sponsor brand lokal BPOM** (Rp 2–5 juta per bulan), berlabel "Disponsori" | Tahap 3, saat pengguna aktif > 5.000. Hanya muncul jika produk aman dan cocok untuk kulit pengguna | 🟡 |

**Aturan biaya pembayaran:** QRIS jadi metode utama (±Rp 850–950 per transaksi). Biaya Virtual Account/Minimarket (Rp 4.250–5.500) dibebankan ke pembeli atau hanya dibuka untuk transaksi ≥ Rp 50.000. Kalau tidak, paket kecil habis dipotong biaya bank (17–22%).

### 5.2 Aturan layanan gratis (usulan baru, anti-boncos)

Audit menemukan **"Infinite Credit Glitch"** di Misi Glow lama: pengguna gratis bisa memanen **300–400 Credits per bulan** (login harian, chat harian, scan harian). Beberapa misi malah memberi hadiah lebih besar dari biaya fiturnya. 100 pengguna gratis bisa menghabiskan anggaran AI Rp 100.000 dalam beberapa hari tanpa satu pun pembelian.

**Usulan aturan baru:**
- Jatah gratis **maksimal 15 Credits seumur hidup** per akun: +5 setelah isi profil kulit, +5 setelah cek kemasan pertama, +5 setelah scan wajah pertama. Biaya terburuk sekitar Rp 825 per pengguna baru, jadi Rp 100 rb cukup untuk >120 pengguna baru.
- Ajak teman: +10 Credits, hanya cair jika teman sudah verifikasi email dan isi profil kulit, maksimal 3 kali per bulan.
- Streak 7/14/28 hari: hadiah **lencana dan laporan progres 28 hari**, bukan kredit gratis.
- **Dimatikan permanen:** `daily_login`, `daily_chatbot`, `weekly_chatbot`, `daily_face_scan`, `weekly_3_scans`, `weekly_ingredient`, `streak_30_days`.

> 🟡 **Status:** semua poin di atas masih **HOLD** (`docs/decisions.md` ADR 003 butir 5). Migrasi terbaru (102) masih memuat `daily_login` dan streak, dan akun baru saat ini mulai dengan saldo 0 (tidak ada bonus 15 Credits).
> Jadi **database sekarang masih memakai aturan lama**. Risiko kebocoran biaya AI masih ada sampai keputusan ini diterapkan.

### 5.3 Biaya per fitur (di database)

| Fitur | Credits |
|---|---|
| `face_validation` (gerbang) | **0** (dikunci CHECK constraint) |
| `chatbot` (Skinsistant) | 1 |
| `ingredient_scan` | 3 |
| `face_analysis` | 5 |
| `routine_planner` | 2 |

Rata-rata biaya AI nyata dalam simulasi bisnis: **±Rp 55 per Credit** (Gemini Flash-Lite).

### 5.4 Paket yang ada di database sekarang (migrasi 051, 077, 083)

| Paket | Harga tagih | Harga coret (tampilan) | Kuota per 30 hari |
|---|---|---|---|
| Free | Rp 0 | — | 0, harus pakai Credits |
| Glow | **Rp 25.000** | Rp 50.000 | 100 pemakaian |
| Pro | **Rp 49.000** | Rp 99.000 | 500 pemakaian |

Ini **pass prabayar 30 hari sekali bayar** (tanpa auto-debit). Masa habis → turun ke Free, sisa kuota hangus.

⚠️ Berbeda dari rencana bisnis (paket eceran Rp 15k/29k + Pro 49k dengan 200 Credits). Admin bisa saja sudah mengubah harga lewat `/admin`, jadi cek harga live sebelum memutuskan. Perhitungan margin lengkap ada di [BUSINESS_BRIEF.md](BUSINESS_BRIEF.md) §6.

### 5.5 Simulasi untung/rugi (konservatif, **belum terbukti di lapangan**)

| Tahap | Perkiraan masuk | Perkiraan biaya | Hasil |
|---|---|---|---|
| 100 pengguna aktif, server gratis | Rp 110.580 | Rp 91.300 | **+Rp 19.280** (rugi maksimal terkunci Rp 82.500) |
| 500 pengguna, bayar server Rp 400 rb | Rp 709.116 | Rp 878.500 | **−Rp 169.384**. Jangan bayar server sebelum 700–1.000 pengguna aktif |
| 2.000 pengguna, server berbayar | Rp 5.600.040 | Rp 2.992.000 | **+Rp 2.608.040** (+Rp 4,6 juta dengan 1 sponsor) |

Asumsi komisi affiliate (Rp 9.000 per transaksi) dan jumlah pembeli **perlu diuji pada 50–100 pengguna pertama**.

### 5.6 Modal awal
Biaya tetap Rp 0 per bulan selama beta (Supabase Free, hosting gratis). Anggaran AI dibatasi Rp 85.000–100.000 dengan rem otomatis. Tripay mendukung akun perorangan (KTP + rekening atas nama sama), tetapi ketersediaan pendaftaran perlu dicek di situs resminya.

---

## 6. Mengapa orang pakai Skincluv dan bukan ChatGPT gratis (4 keunggulan)

1. **Memori kulit 28 hari** (tipe kulit, alergi, produk yang dipakai, progres scan), dengan consent pengguna.
2. **Kontraindikasi deterministik.** Bahaya kombinasi bahan dan kondisi kulit × bahan aktif diambil dari tabel database (`ingredient_interactions`, `clinical_condition_rules`), bukan karangan AI.
3. **Kartu visual**, bukan tembok teks.
4. **Katalog produk lokal BPOM + tautan beli** (Mirror-to-Cart), jadi monetisasi jalan walau pengguna tidak membeli paket.

**Risiko yang diakui dokumen sendiri:** *Novelty Trap* (orang cek wajah sekali lalu pergi, karena kulit berganti siklus 28–40 hari) dan *Subscription Remorse* (malas bayar bulanan untuk fitur yang jarang dipakai). Karena itu paket eceran dan affiliate didahulukan daripada langganan.

---

## 7. Pagar yang tidak boleh dilanggar (ringkasan 23 Invarian di `AGENTS.md`)

**Hukum & klaim produk**
- **Non-terapeutik (Inv. 19):** dilarang kata *diagnosis, terapi, resep, mengobati, klinis, medis, dermatologis* di UI dan jawaban AI. Pakai *AI Skin Assessment / Pemetaan Kondisi Kulit / Observasi Visual*. Dilarang klaim "formula aman" atau status BPOM palsu. Pasalnya: UU Kesehatan 17/2023, Permenkes 62/2017 (alat kesehatan/SaMD).
- **Istilah baku (Inv. 23):** *Credits / AI Credits* (bukan Koin), *Skinsistant AI*, *Skin Assessment*, *Analisis Komposisi*, *Paket Akses*, *Riwayat Tagihan*. Nama tabel DB lama (`coin_balances`) tidak diubah.

**Privasi (UU PDP 27/2022)**
- Foto wajah tidak boleh tampil di chat (hanya skor dan grafik). Foto disimpan di bucket privat.
- Cabut consent memori → hapus `user_clinical_memories` dan `chat_session_summaries` secara atomik (Inv. 4).
- Hapus akun → foto dan data biometrik dimusnahkan. **Faktur Tripay tetap disimpan** (`ON DELETE SET NULL`) untuk pembukuan dan pajak (Inv. 20).
- Role Customer Support hanya melihat status bayar, langganan, dan saldo. **Tidak boleh** melihat foto atau data klinis (Inv. 16).
- Pencarian web: kata ganti orang pertama dibersihkan sebelum dikirim (Inv. 5).

**Integritas sistem & uang**
- `universal_ai` (jangkar kuota langganan) **dilarang dihapus**. `face_validation` **wajib 0 kredit**. Keduanya dikunci CHECK constraint di database (Inv. 1, 2, 23).
- Kredit hanya berubah lewat fungsi database atomik (`deduct_coins`, `deduct_quota`), tidak pernah dari frontend.
- Nilai tagihan Tripay = `price_idr` asli saat pesanan dibuat. Persentase diskon hanya tampilan (Inv. 18).
- Akuntansi dua jalur: setoran deposit ke provider AI = aset prabayar (bukan biaya). Grafik biaya memakai konsumsi riil (`cost_usd`) dengan valuasi WAC (Inv. 17).
- Foto identik (SHA-256) tidak memotong kredit dua kali dalam 48 jam. Foto yang cuma mirip **tidak** dianggap kembar (Inv. 7–8).
- Perbandingan scan: selisih < 5 poin = "Stabil" (noise pencahayaan). Jarak < 7 hari = terlalu dini. Scan `is_repeat` tidak boleh masuk tren (Inv. 9, 14).
- Risiko klinis wajib dari tabel DB, LLM hanya menjelaskan (Inv. 6). LLM hanya meminta intent tampilan kartu, server yang menentukan data milik siapa (Inv. 10–12).

**Aturan teknis ketat:** file `.ts/.tsx` ≤ 300 baris, 0 `any`, 0 `#hex`/`rgba()` baru, build `tsc -b && vite build` harus bersih. Nama field RPC harus identik 1:1 dengan interface TypeScript (insiden Migrasi 064).

---

## 8. Yang tidak konsisten atau belum diputuskan ❓

1. **Jawaban 7 keputusan co-founder tidak tercatat.** Checklist di `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md` §7 berisi: Skinsistant jadi pintu utama, batas gratis 15 Credits, affiliate + eceran QRIS dulu, QRIS utama + biaya VA ke pembeli, auto-hapus foto 24 jam, siapa kurasi 30–50 produk, siapa pendaftar Tripay + 5 konten organik + perjanjian tertulis. **Hanya butir 1 yang jelas disetujui.** Sisanya tertahan sebagai "Hold Fase P2". Saya tidak menemukan catatan Anda menyetujui atau menolaknya.
2. **Hosting produksi:** Vercel (`README`, `vercel.json`), Netlify (`netlify.toml`, panduan deployment), atau Cloudflare Pages dengan subdomain admin + Cloudflare Access (laporan bisnis)? Repo punya file ketiganya.
3. **Kesenjangan paket:** DB memakai pass 30 hari Free/Glow 25k/Pro 49k, rencana memakai paket eceran 15k/29k + Pro 49k dengan 200 Credits.
4. **Nasib APK Android:** UI unduh dihapus, kode native masih ada.
5. **Pembagian peran 2 founder** (kurasi katalog, konten, legalitas Tripay) disebut di dokumen bisnis tetapi belum ada nama penanggung jawab tertulis.

---

## 9. Peta dokumen: mana yang boleh dipercaya

| Dokumen | Kepercayaan | Catatan |
|---|---|---|
| **File ini** | Titik awal | Rujuk sumber di tiap bagian |
| `docs/decisions.md` (ADR 001–004) | ✅ Tertinggi untuk arsitektur | ADR 004 menggantikan §5.5–5.15 `AGENTS.md` |
| `AGENTS.md` §1–4 (peran AI, Invarian 1–23, checklist produksi) | ✅ | Kecuali detail model di Invarian 2 (sudah naik ke `gemini-3.1-flash-lite`) |
| `AGENTS.md` §5.5–5.15 (aturan CSS `cluv-*`) | ⚠️ Usang | Diganti Tailwind v4 + shadcn/ui |
| `docs/reports/2026-12-15-ringkasan-bisnis-cofounder.md` | ✅ Arah bisnis (versi bahasa awam) | Sebagian masih usulan (Hold) |
| `docs/reports/2026-12-15-research-business-technical-pivot-analysis.md` | ✅ Dasar riset, harga model, simulasi | Versi teknis lengkap |
| `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md` | ✅ Peta halaman/shell | Warna/CSS sudah digantikan ADR 004 |
| `CHANGELOG.md` | ✅ Riwayat. Cek bagian **"Dihapus & Alasan"** sebelum menghidupkan sesuatu | Judul bagiannya hanya "2026-12-12" padahal isinya sampai 12-21 |
| `docs/project-brief.md` | 🟡 Sebagian | Tabel stack masih menyebut Qwen/Tavily/React Query |
| `docs/glossary.md` | 🟡 Sebagian | Skinsistant = "Qwen/Tavily" salah. Glow Missions akan berubah |
| `README.md` | ⚠️ Usang | Stack, harga Premium, "3 scan/bulan", dan "Claude" sudah tidak sesuai |
| `docs/frontend/CLUV_*.md` | ⚠️ Usang | Sistem `cluv-*` dihapus |
| `docs/architecture/PRODUCTION_DEPLOYMENT_AND_APK_GUIDE.md` | ⚠️ Perlu cek | Netlify + APK, belum tentu jalur yang dipilih |
| `docs/archive/legacy-notes/*` | ⚠️ Arsip | Catatan Sep–Okt 2026 |
| `docs/ai_sync/RFC_*.md` | ✅ Konteks keputusan | Satu RFC per topik (kuota, scan, billing, admin, privasi); ada catatan konsensus tiap RFC |
| `docs/handoff/`, `docs/reports/` lainnya | Bukti | Log kerja per fase, bukan sumber arah produk |

---

## 10. Garis waktu

| Tanggal | Peristiwa |
|---|---|
| 2026-08-18 | Commit pertama |
| 2026-09 | Fondasi admin + "AI Memory Flywheel" (data scan jadi pusat pengetahuan dan cache formula) |
| 2026-10-27/28 | ADR 001 (satu backend, APK via Capacitor/GitHub Actions), ADR 002 (paritas data FE-BE, Bento Grid) |
| 2026-11 | Audit kesiapan produksi berulang |
| 2026-12-12 s.d. 12-14 | Hardening 7 fase: DB, Edge Functions, auth, chatbot SSE, halaman inti, billing/privasi, admin/publik, QA akhir |
| 2026-12-15 | Model Gemini 2026, Skinsistant 2.0 + Grounding, 3 kartu visual, Turnstile, **riset pivot dan ringkasan co-founder** |
| 2026-12-20 | Audit batch A–D, **pivot Skinsistant-First**, Chat-First Shell, ADR 003 (Fase A–B) |
| 2026-12-21 | Admin 18 → 5 menu (Fase C), **ADR 004 Tailwind v4 + shadcn/ui** (Tahap 1 dan 2) |

---

## 11. Langkah berikutnya yang tertulis

**Fase pemeliharaan** (`docs/project-brief.md`): jaga RLS dan CHECK constraint, stabilitas AI (health check model, kuota universal, webhook Tripay), poles Tailwind, audit kepatuhan UU PDP/MCID/non-terapeutik.

**Fase P2 Komersial (menunggu keputusan Anda dan co-founder):**
1. Aturan gratis 15 Credits + matikan misi harian boros
2. Paket eceran QRIS dan harga final
3. Auto-hapus foto 24 jam
4. Kurasi 30–50 produk BPOM + link affiliate
5. Anti-bot, batas harian AI global (sebagian sudah: Turnstile)
6. Kartu sponsor (nanti, setelah pengguna ramai)

> ⚠️ Poin 1 dan 2 paling mendesak. Selama belum diterapkan, database masih membuka kebocoran Credits gratis (lihat 5.2).
