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

