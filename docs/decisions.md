# Catatan Keputusan Arsitektur (ADR)

Dokumen ini mencatat keputusan arsitektur, pilihan stack, dan trade-off yang disepakati bersama User.

---

## ADR 001: Strategi Single-Codebase Hybrid Mobile (Capacitor) & Unifikasi Backend
- **Tanggal**: 2026-10-27
- **Status**: Diterima (Accepted)
- **Pengusul**: `/role-asisten`
- **Pihak Terkait**: Pengguna, `/role-mobile`, `/role-frontend`, `/role-backend`

### Konteks
Setelah build APK Android mandiri berhasil dijalankan di GitHub Actions Runner, muncul pertimbangan arsitektural: apakah pengembangan mobile perlu dipecah menjadi dua divisi terpisah: Frontend Mobile dan Backend Mobile?

### Keputusan
1. **Backend Tetap Tunggal (Unified Headless BaaS)**:
   - Tidak ada pembuatan "Backend Mobile" terpisah.
   - Seluruh logika bisnis, database PostgreSQL, RLS, Edge Functions, kalkulasi kredit/koin, dan integrasi AI (Gemini/Qwen) tetap terpusat di Supabase. Web SPA dan Mobile APK mengonsumsi 100% API/RPC yang sama.
2. **Pemisahan Peran `/role-mobile`**:
   - Dibuat peran khusus `/role-mobile` (`.agents/skills/role-mobile/SKILL.md`) yang bertanggung jawab eksklusif atas:
     - Konfigurasi Capacitor (`capacitor.config.ts`), native permissions (kamera/storage di `AndroidManifest.xml`), dan sinkronisasi (`npx cap sync android`).
     - Alur Cloud CI/CD GitHub Actions (`.github/workflows/build-apk.yml`) agar laptop developer tetap ringan (zero local Gradle/Android Studio).
3. **Frontend Bertanggung Jawab Penuh atas UI Hybrid**:
   - Karena Capacitor menjalankan React SPA di dalam WebView Chromium modern, perbaikan tampilan mobile diserahkan ke `/role-frontend` dengan prinsip *Responsive Mobile-First*.

---

## ADR 002: Konsensus Tripartit Paritas Data (BE × Inspektur × FE) & Standar Bento Grid
- **Tanggal**: 2026-10-28
- **Status**: Diterima (Accepted)
- **Pengusul**: Pengguna & `/role-asisten`
- **Pihak Terkait**: `/role-backend`, `/role-inspektur`, `/role-frontend`

### Konteks
Pengguna mengevaluasi bahwa aplikasi hanya nyaman dilihat di Beranda (Dashboard), sedangkan halaman fungsional seperti Scan Wajah (`/face-scan`) dan Scan Komposisi (`/ingredient-scan`) terasa tidak enak dilihat di ponsel dan hambar di desktop. Pengguna memberikan instruksi kritis: *"Diskusikan dulu antara frontend, backend, dan inspektur supaya tidak ada data yang sudah backend tampilkan, tapi malah disembunyikan atau menghilang karena frontend."*

### Keputusan
1. **Invarian Paritas Data (Data Parity Invariant)**:
   - Dilarang keras memangkas atau menyembunyikan titik data yang telah disediakan oleh backend (`invoke-ai` / `sync_face_analysis_prompt.sql`).
   - Seluruh 14 data points klinis (skor keseluruhan, diagnosis kualitatif, tipe kulit, concerns, narasi Gen Z Pro, evaluasi 3 zona wajah lengkap [skor, status, temuan, analogi, action plan], hero active ingredients [nama, tujuan, prioritas], serta panduan do, reduce, avoid) **WAJIB 100% tetap dapat diakses oleh pengguna**.
2. **Adopsi Arsitektur Bento Grid Human Scale**:
   - Menggantikan tampilan vertikal panjang satu kolom dengan susunan Bento Modular:
     - **Card 1 (Hero Metric)**: Visual ringkas skor, tipe kulit, dan pesan naratif.
     - **Card 2 (Interactive 3-Zone)**: Pemilih zona (Dahi, Pipi/Hidung, Dagu) berbasis chips segmented control sehingga tidak menumpuk teks secara vertikal.
     - **Card 3 (Hero Actives & Formulasi)**: Grid kartu bahan aktif dengan badge prioritas kosmetik.
     - **Card 4 (Daily Habit Guide)**: Tab navigasi untuk Do, Reduce, dan Avoid.
3. **Standar Ergonomi Mobile-First**:
   - Area aksi pemindaian wajib menyediakan tombol rana kamera primer ramah jempol (touch target >= 44×44px), bukan hanya dropzone drag-and-drop desktop.

---

## ADR 003: Fondasi Motion Hybrid, Primitif Reusable `@/components/ui`, Strategi Mobile-First Shell & Pemangkasan Admin 18 → 5
- **Tanggal**: 2026-12-20
- **Status**: Diterima (Accepted)
- **Pengusul**: `/role-asisten`, `/role-research`, `/role-uiux`, `/role-inspektur`
- **Pihak Terkait**: Pengguna, `/role-frontend`, `/role-tester`, `/role-inspektur`

### Konteks
Pasca pivot Skinsistant-First (`/chatbot`), audit visual live browser (46 layar Desktop & Mobile), riset teknis (`2026-12-20-research-uiux-motion-admin-benchmark.md`), dan blueprint arsitektur (`2026-12-20-uiux-unified-architecture-blueprint.md`) menemukan 4 akar masalah struktural:
1. Aplikasi konsumen terbelah menjadi 2 shell berbeda (`/chatbot` vs `AppLayout`).
2. Elemen UI terfragmentasi (`394` `<button>` mentah, `212` potongan markup modal/backdrop duplikat, Admin memakai `204` raw button & `0` `<Button />`).
3. Belum ada sistem transisi/exit animation (`53+` `transition: all` di `src/styles/cluv/`, total `82` di repo; `.cluv-animate-fade` `650ms`; konflik 3 font antara `index.html`, `src/index.css`, dan `tokens.css`).
4. Konsol Admin membengkak hingga 18 halaman dengan istilah enterprise yang membingungkan tim kecil 2 founder.

### Keputusan
1. **Strategi Navigasi Mobile-First (Koreksi Eksplisit Pengguna):**
   - Pengguna Skincluv mayoritas memakai perangkat mobile — mobile **tidak** mengikuti desktop dengan menghapus navigasi bawah.
   - Pada **Fase B**, desain dimulai dari Mobile-First: **navigasi bawah jempol (*1-tap thumb-zone*) yang bersih dipertahankan** pada layar jelajah/alat utama, dan **disembunyikan otomatis hanya pada mode layar penuh imersif** (`/chatbot` aktif agar keyboard & composer lega, serta live camera HUD), dipadukan dengan topbar tunggal `56px`, off-canvas drawer riwayat + escape hatch, BottomSheet 3-zona, dan dukungan tombol Back HP (`popstate`).
   - Desktop memakai **1 rail kiri persisten collapsible (`264–272px`) + topbar tunggal `56px`** di seluruh rute konsumen.
2. **Sistem Motion & Transisi Hybrid (GPU-Only):**
   - **Native CSS Tokens** (`100ms–260ms`, hanya `transform`/`opacity`, tekan `scale(0.97)`, sliding tab indicator via CSS `transform: translateX/scaleX`) untuk 85% mikro-interaksi.
   - **`motion` `15.0.3`** via `<MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>` + `import * as m from 'motion/react-m'` + `<AnimatePresence>` untuk animasi masuk/keluar modal, `BottomSheet`, drawer, dropdown, dan toast.
   - *Alternatif ditolak:* `domMax` di initial bundle & `layoutId` (beban bundle terlalu besar untuk 4G), `@formkit/auto-animate` (buruk untuk koreografi modal/backdrop & arah tab), serta React `<ViewTransition>` (baru stabil di React 19.3; repo memakai `^19.2.8`).
3. **Arsitektur Primitif UI Reusable (`@/components/ui`):**
   - **4 paket modular Radix** (`@radix-ui/react-dialog`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-dropdown-menu`) dibungkus Cluv CSS murni (`var(--cluv-*)`) untuk `Modal`, `ConfirmDialog`, `Tabs`, `DropdownMenu`, dan upgrade `BottomSheet` 3-zona.
   - **Primitif native React 19 + Cluv CSS** untuk `PageHeader`, `Field`/`Input`/`Select`/`Textarea`, `DataTable<T>` (termasuk `mobileCardRender`), `Card`, `Button`, dan `Toast`.
   - *Alternatif ditolak:* `@base-ui/react` (bundle lebih berat di benchmark 10-komponen), `react-aria-components` (overkill i18n/BiDi), dan focus trap/dismiss buatan tangan (rawan regresi a11y).
4. **Minimalist Founder Admin 18 → 5 Menu (Fase C — Tanpa Menghapus Tabel DB):**
   - **5 menu inti berbahasa manusiawi:** `Ringkasan` (`/admin`, memuat pill status layanan), `Pengguna` (`/admin/users`), `Transaksi & Paket` (`/admin/transactions?tab=tagihan|paket|biaya-ai`), `Katalog Produk` (`/admin/products?tab=produk|bahan` agar `clinical_reviewer` tetap bekerja), dan `Pengaturan AI & Pesan CS` (`/admin/settings?tab=model|prompt|pesan-cs`).
   - **8 halaman rumit dipangkas & dihapus langsung dari UI/Router** di Fase C (dicatat di `CHANGELOG.md` sub-bagian *Dihapus & Alasan*, **0 tabel DB / trigger / Edge Function dihapus**): `missions`, `handbook`, `product-formulas`, `logs`, `market-intelligence`, `audit-logs`, `system-health`, `training/datasets`. Seluruh Invarian 1–23 tetap terlindungi.
5. **Hold Fase P2 Komersial:**
   - Cap 15 Credits Misi Glow, harga Rp 15k/29k/49k, auto-delete foto 24 jam, dan sponsor card tetap ditahan hingga keputusan Co-Founder.

### Konsekuensi
- Fase eksekusi wajib bertahap (**Fase A**: Primitif & Motion + Preview-First `/design-system` → **Fase B**: Mobile-First Unified Consumer Shell & `/dashboard` → **Fase C**: Admin 5-Menu Clean Rebuild).
- Setiap fase wajib melalui *Clean-Room Trust Boundary* (`role-frontend` → `role-tester` → `role-inspektur`).
- Aturan `<= 300L`, `0` `any`, `0` `#hex`/`rgba()` baru, dan `prefers-reduced-motion` berlaku mutlak di semua fase.

---

## ADR 004: Migrasi Full Framework Tailwind CSS v4 + `shadcn/ui`, Pola 1 Skinsistant-First Hub (DNA Mobile `37de76d`), Rombak Total Desktop & Admin, dan Strategi 2-Tahap Preview-First
- **Tanggal**: 2026-12-21
- **Status**: Diterima (Accepted)
- **Pengusul**: Pengguna & `/role-asisten`
- **Pihak Terkait**: `/role-frontend`, `/role-tester`, `/role-inspektur`

### Konteks
Pasca ADR 003 (Fase A–C), fondasi Cluv Vanilla CSS (`src/styles/cluv/` + CSS per-halaman) masih menyisakan `22.418` baris stylesheet kustom yang rentan konflik cascade, lambat diiterasi, dan menghasilkan estetika Desktop/Admin yang kurang kohesif dibandingkan referensi produk AI modern. Sementara itu, pengguna menyukai kehangatan DNA visual mobile pada commit `37de76d` (header avatar ring, kapsul AI Credits `+`, Mini Skin Card).

### Keputusan
1. **Supersede Cluv Vanilla CSS (`cluv-*`) dengan Tailwind CSS `v4.3.5` + `shadcn/ui` (`new-york`, `v4.24.1`):**
   - Seluruh UI baru/hasil perombakan dibangun murni dengan utilitas semantik Tailwind v4, token `@theme inline` + `:root` di `src/index.css` (`< 200` baris), dan primitif `shadcn/ui` di `src/components/ui/shadcn/` (Radix + CVA + `tw-animate-css` + `clsx` + `tailwind-merge`).
   - Dilarang menambah file CSS `.cluv-*` baru maupun menaruh literal `#hex`/`rgba()` di file TSX/kelas Tailwind.
2. **Pola 1 Skinsistant-First Hub dengan DNA Mobile `37de76d`:**
   - Beranda mobile tetap `/chatbot` dengan header ringkas avatar ring + `"Halo, [FirstName]"`, kapsul AI Credits (`Zap` + saldo + `|` + `+`), dan **Mini Skin Card** (`ScoreRing`, badge status/tipe kulit, aksi `Pindai Ulang` / `Cek Kemasan`).
   - Navigasi bawah mobile 5-tab (`Chat`, `Beranda`, FAB tengah `Scan` membuka `ScanQuickPickerSheet`, `Riwayat`, `Profil`) tampil pada layar idle/jelajah dan **sembunyi otomatis saat chat aktif, streaming, atau input composer fokus**.
3. **Rombak Total Desktop Consumer & Desktop-First Admin:**
   - Desktop Consumer memakai sidebar kiri persisten collapsible `264px` ala Claude/ChatGPT (brand, `+ Chat Baru`, riwayat percakapan, alat kulit, dropdown akun), area baca chat `max-w-3xl`, serta `/dashboard` 2-kolom `max-w-5xl` (`lg:col-span-8` + `lg:col-span-4`).
   - Konsol Admin memakai tata letak desktop-first `shadcn/ui` dengan 5 menu inti (`Ringkasan`, `Pengguna`, `Transaksi & Paket`, `Katalog Produk`, `Pengaturan AI & Pesan CS`) bertipografi `Inter` dan status berbahasa Indonesia (`Aktif`, `Belum Diatur`, `Terbatas`, `Gangguan`, `Mengecek`).
4. **Strategi 2-Tahap Preview-First:**
   - **Tahap 1 (Preview Foundation — saat ini):** Mengisolasi legacy CSS ke `@layer legacy` (`src/index.css` + `src/styles/admin-legacy-bridge.css`) tanpa menghapus `src/styles/cluv/` atau halaman yang belum dimigrasi, lalu membangun ulang 3 permukaan patokan: Consumer Shell + `/chatbot`, `/dashboard`, dan Admin Shell + `/admin`.
   - **Tahap 2 (Setelah persetujuan visual user atas Tahap 1):** Migrasi halaman tersisa ke Tailwind v4 + `shadcn/ui`, pemangkasan halaman (`DesignSystemPage`, `DownloadPage`, `AboutPage`, `NotificationsPage`, duplikat `AppPricingPage`/`AppFaqPage`), penggabungan Billing/Transactions/CoinHistory, serta penghapusan penuh `22.418` baris legacy vanilla CSS.
5. **Invarian yang Dipertahankan Utuh:**
   - Seluruh **Invarian 1–23** (`AGENTS.md`), Motion Hybrid (`LazyMotion features={domAnimation} strict` + `m.*` / transisi CSS `tw-animate-css`), aksesibilitas Radix (`useOverlayBackClose` LIFO, `44×44px` close button, focus trap, Escape), serta 100% kontrak backend/RPC Supabase (`src/hooks/`, `src/store/`, `src/types/`, `supabase/`) tidak diubah.

### Konsekuensi
- CSS legacy berada sementara di `@layer legacy` selama Tahap 1 agar halaman belum termigrasi tetap berjalan tanpa mengganggu utilitas Tailwind v4 (`@layer utilities`).
- Setiap berkas `.ts`/`.tsx` produksi tetap tunduk pada batas `<= 300` baris, `0` `any`, `0` `#hex`/`rgba()` baru, dan isolasi bundle `build:app` / `build:admin`.

---

&nbsp;

=====

hasil riset gemini deepsearch

\## ADR 005: Pivot ke "Skincluv Sintesis" (B2B/Prosumer Compliance + Hosted Widget + PLG Alat Gratis)

\- \*\*Tanggal:\*\* 2026-12-24

\- \*\*Status:\*\* BERLAKU (Disetujui Co-Founder — menggantikan arah produk B2C pada ADR 003/004 dan mencabut status "Hold Fase P2")

\- \*\*Menggantikan (\*Supersedes\*):\*\*

  \- Strategi beranda `/chatbot` terbuka B2C pada ADR 003 & ADR 004

  \- Paket prabayar datar 30 hari Glow Rp 25k / Pro Rp 49k (migrasi 051, 077, 083)

  \- Ekonomi Misi Glow harian/streak (migrasi 024, 053, 102)

  \- Konfigurasi hosting Vercel (`vercel.json`) dan Netlify (`netlify.toml`)

\### Konteks

Audit bisnis, ekonomi unit (kurs efektif pengadaan USD/IDR Rp 20.979 termasuk spread & PPN 11%), dan regulasi per Desember 2026 menyimpulkan bahwa model B2C murni Skincluv tidak layak secara finansial (butuh 14.400–58.500 MAU hanya untuk 2x UMK) dan berisiko tinggi secara hukum akibat pemrosesan foto biometrik (PP No. 33/2026 efektif 16 Jan 2027) serta batas alat kesehatan AI/SaMD (Kepmenkes No. HK.01.07/MENKES/951/2026). Selain itu, tiga tenggat eksternal jatuh sangat dekat: kenaikan tarif 2x `gemini-3.6/3.8-flash` (1 Jan 2027), kewajiban pelaporan pajak kreator TikTok Shop (1 Jan 2027), dan pemberlakuan PP 33/2026 (16 Jan 2027).

\### Keputusan

\#### 1. Feature Triage (Pemilahan Fitur Inti)

\- \*\*PROMOSIKAN (Core Engine):\*\*

  \- Mesin deterministik berbiaya AI Rp 0: `ingredient_interactions`, `clinical_condition_rules`, indeks BPOM/Halal, dan cache formula (migrasi 032).

  \- \*\*Fitur Baru Utama (Lapis 0):\*\* Pemeriksa Kepatuhan Naskah Live/Deskripsi Anti-AHR TikTok Shop & Overclaim Kosmetik (PerBPOM 3/2022 & 18/2024) serta Cek Batas Bahan (PerBPOM 25/2025).

  \- \*\*Scan Ingredient / OCR Kemasan:\*\* Diubah menjadi \*cache-first\* (cari nama/NIE di DB dulu, baru panggil VLM hemat jika produk belum ada) dengan wajib fallback `<input type="file">`.

\- \*\*TURUNKAN PANGKAT (Layer 1 — Peran Sempit):\*\*

  \- \*\*Skinsistant AI (`/chatbot`):\*\* Tidak lagi menjadi beranda percakapan bebas. Diturunkan perannya menjadi dua fungsi terkunci berbiaya rendah: (a) Penulis Ulang Naskah Aman (\*Safe Copy Rewriter\*) untuk kreator/seller, dan (b) Konsultan Katalog Produk di dalam Hosted Widget brand.

  \- \*\*Google Search Grounding:\*\* DIMATIKAN sebagai \*default\* (mencegah lonjakan biaya overage $14/1.000 query dan penyimpanan log wajib 30 hari Google).

\- \*\*BEKUKAN TOTAL (Fase 1 / Validasi 60 Hari):\*\*

  \- \*\*Scan Wajah (`/face-scan`, MediaPipe, `face_validation`, `face_analysis`):\*\* Disembunyikan total dari navigasi dan UI publik melalui feature flag `VITE_ENABLE_FACE_SCAN=false` (default `false`). \*\*Kode dan constraint DB (`face_validation = 0`, `universal_ai`) JANGAN dihapus\*\* agar riwayat migrasi tidak rusak, tetapi rute publik wajib mengarahkan ke `/` atau menampilkan status tidak aktif.

\#### 2. Bentuk Produk & Arsitektur Distribusi (Fokus Pasar UMKM Indonesia)

\- \*\*Prioritas #1 — Standalone Web PLG Tanpa Login Wajib:\*\* Halaman utama terbuka untuk umum (batas 3x/hari berbasis IP/fingerprint + Turnstile) dengan 2 tab tugas langsung: \*Cek Skrip Anti-AHR/BPOM\* dan \*Cek Bentrok Bahan INCI\*.

\- \*\*Prioritas #2 — Hosted Link-in-Bio Widget (`/w/[brand-slug]`):\*\* Halaman multi-tenant ringan menggunakan ulang komponen kartu visual (`conflict_matrix`, `routine_plan`, `product_comparison`) agar brand lokal bisa memasang 1 URL di Bio IG/TikTok, Lynk.id, Desty Page, auto-reply WhatsApp CS, dan QR kartu paket. Wajib menampilkan peringatan di dashboard klien agar \*\*tidak\*\* menempelkan link keluar di chat Shopee atau layar LIVE TikTok.

\- \*\*DI-HOLD (Tahap 3 — Dilarang dibangun sebelum lolos validasi):\*\* Pembungkus \*1-line `<iframe>` embed\* (Scalev CSP/OrderOnline/Berdu), plugin native Shopify/WooCommerce lokal, REST API publik, dan APK Android.

\#### 3. Model Bisnis, Paket, & Kebocoran Kredit

\- \*\*Matikan Permanen:\*\* 7 Misi Glow harian/mingguan/streak (`daily_login`, `daily_chatbot`, `weekly_chatbot`, `daily_face_scan`, `weekly_3_scans`, `weekly_ingredient`, `streak_30_days`).

\- \*\*Nonaktifkan Paket Lama & Harga Coret:\*\* Nonaktifkan paket datar Glow (Rp 25k/100 uses) dan Pro (Rp 49k/500 uses) dari etalase publik. Hapus seluruh tampilan harga coret permanen (`original_price_idr` Rp 50k/Rp 99k) demi kepatuhan UUPK No. 8/1999 Pasal 9–10.

\- \*\*Struktur Paket Baru (Self-Serve & B2B):\*\*

  \- \*\*Free Public Tool:\*\* 3x cek/hari tanpa login (Lapis 0 Rp 0). Akun terdaftar gratis mendapat kuota terbatas harian untuk cek aturan + rewrite terbatas (tanpa infinite credit glitch).

  \- \*\*Tier 1 — Skincluv Comply (Kreator/Seller Beauty):\*\* Rp 99.000/bulan (opsi \*Early Bird Beta\* jujur dengan tanggal berakhir tertulis: Rp 49.000/bulan untuk 20 pendaftar pertama).

  \- \*\*Tier 2 — Skincluv Brand Suite (Brand UMKM/Maklon):\*\* Rp 399.000/bulan (termasuk Hosted Widget `/w/[brand-slug]`, katalog SKU, & cek kepatuhan tim).

\- \*\*Payment Gateway:\*\* Verifikasi status akun TriPay; jika belum aktif/tutup, migrasikan ke \*\*Duitku atau Midtrans\*\* (akun perorangan). Fokus metode QRIS & e-wallet 1-tap; matikan Virtual Account/Minimarket untuk transaksi < Rp 50.000. Dilarang membebankan MDR QRIS ke pembeli (aturan BI).

\#### 4. AI Router & Kontrol Biaya

\- \*\*DIBLOKIR (Dilarang di kode utama maupun fallback):\*\* `gemini-3.6-flash`, `gemini-3.8-flash` (naik 2x per 1 Jan 2027), `gpt-5.4-nano` (tutup 1 Apr 2027), `gemini-3.1-flash-lite` (tutup 7 Mei 2027), dan API langsung DeepSeek untuk data pribadi/PII.

\- \*\*DISETUJUI:\*\*

  \- Lapis 0: PostgreSQL / Regex Rule Engine (Rp 0) — menangani ≥70% interaksi.

  \- Lapis 1 (Rewrite & OCR Kemasan): `gemini-2.5-flash-lite` (utama), `gpt-6-luna` (fallback multimodal), atau `qwen3.7-flash` via OpenRouter (khusus teks/OCR non-PII, \*\*wajib kunci prompt < 32K token\*\* + mekanisme retry).

  \- Opsi ZDR/Gratis Terbatas: Cloudflare Workers AI (`gemma-4-26b-a4b-it` / `gemma-sea-lion-v4-27b-it`, pantau meteran Neuron ketat).

\- \*\*Hard Spend Cap:\*\* Batas pengeluaran API manual Rp 100.000/bulan di dashboard provider + \*circuit breaker\* harian di Edge Function.

\#### 5. Hosting, Infrastruktur, & UX In-App Browser

\- \*\*Frontend:\*\* Kunci 100% di \*\*Cloudflare Pages Free\*\* + \*\*Cloudflare Access Free\*\* (`admin.skincluv.com`). Hapus `vercel.json` (melarang komersial di paket Hobby) dan `netlify.toml` (hard stop di 300 kredit/bulan).

\- \*\*Backend Tahap Validasi:\*\* Tetap di \*\*Supabase Free\*\* + GitHub Actions \*keepalive\* tiap 3 hari + cron `pg_dump` terenkripsi harian. Migrasi ke VPS Lokal Indonesia + Coolify \*\*DI-HOLD\*\* sampai minimal 2 klien berbayar.

\- \*\*Perbaikan UX WebView TikTok/IG:\*\* Tambahkan detektor \*in-app browser\* (banner "Buka di Chrome/Safari"), ganti alur login utama menjadi \*\*OTP Email 6 digit\*\* (Google OAuth diblokir WebView dengan `disallowed_useragent`; magic link terputus cookie-nya), dan wajib sediakan fallback `<input type="file" accept="image/*">` untuk unggah gambar kemasan.
