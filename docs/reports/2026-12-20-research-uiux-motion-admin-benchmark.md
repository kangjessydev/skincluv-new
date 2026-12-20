# Laporan Riset: Benchmark UI/UX, Motion, Chat-First Shell, Admin Minimalis & Primitif UI (`@/components/ui`)

- **Peran:** `role-research` (Read-Only)
- **Tanggal Verifikasi:** `2026-12-20`
- **Handoff:** [`docs/handoff/2026-12-20-asisten-to-research-uiux-motion-admin-benchmark.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-research-uiux-motion-admin-benchmark.md)
- **Profil Risiko Proyek:** Ketat (*Strict*) — lihat [`docs/project-brief.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-brief.md)
- **Baseline Stack Aktual Repo:** React `^19.2.8`, Vite `^8.2.0`, React Router `^7.18.2`, Zustand `^5.0.15`, `lucide-react` `^1.31.0`, `vite-plugin-pwa` `^1.3.0`, Capacitor Android `^8.5.3` (`minSdkVersion = 24`, `targetSdkVersion = 36`, `androidxWebkitVersion = '1.14.0'`), Cluv Micro-Framework (Pure Vanilla CSS) — [`package.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json), [`android/variables.gradle`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/android/variables.gradle).

---

## Ringkasan Eksekutif & 4 Rekomendasi Tegas Tunggal

| Topik | Rekomendasi Tegas Tunggal | Alasan Inti untuk Skincluv |
| :--- | :--- | :--- |
| **1. Sistem Motion & Transisi** | **Hybrid: Native CSS Tokens (85% mikro-interaksi) + `motion` `15.0.3` via `<LazyMotion features={domAnimation} strict>` + `m.*` + `<AnimatePresence>` + `<MotionConfig reducedMotion="user">`** *(tanpa `domMax` di initial bundle, tanpa `@formkit/auto-animate`, tanpa React `<ViewTransition>`)* | Menutup kebutuhan nyata *exit animation* modal/sheet/drawer & stagger halus (~5 KB inti + `domAnimation` ~14–18 KB gzip), aman di Android WebView `minSdkVersion 24`, patuh `prefers-reduced-motion`. |
| **2. Unified Chat-First Consumer Shell** | **Satu `ConsumerWorkspaceShell` Persisten (Desktop sidebar kiri `272px` collapsible + Mobile topbar ramping `56px` & slide-over drawer + opsional Right Artifact Drawer di desktop / `BottomSheet` 3-zona di mobile)** | Menghapus *split-brain* antara `ChatWorkspaceLayout` (`/chatbot`) dan `AppLayout` (`/dashboard`, `/face-scan`, dll.) mengikuti pola Claude / ChatGPT / Gemini web. |
| **3. Minimalist 2-Founder Admin Panel** | **5 Halaman Berbahasa Manusia Biasa + Tab Ringan & Slide-Over Drawer** (`Ringkasan`, `Pengguna`, `Transaksi & Harga`, `Produk & Konten`, `Pengaturan AI`) dengan alias redirect `<Navigate replace>` dari 18 rute lama & preservasi penuh RBAC/Invarian | Memangkas navigasi dari 17–18 halaman menjadi 5 titik masuk intuitif tanpa kehilangan satu pun fungsi backend, isolasi `support_agent` (Invarian 16), atau akuntansi WAC (Invarian 17). |
| **4. Arsitektur Primitif UI (`@/components/ui`)** | **4 Paket Modular `@radix-ui/react-{dialog,alert-dialog,tabs,dropdown-menu}` (peer React 19, ~14–16 KB gzip estimasi gabungan) untuk primitif interaktif berisiko tinggi + Native React 19 & Cluv CSS untuk `PageHeader`, `Field/Input/Select`, `DataTable`, dan `Button`** | Menghindari pembuatan ulang focus trap, nested modal stacking, roving tabindex, dan scroll lock yang terbukti berulang memicu bug a11y (31 `role="dialog"`, 394 `<button>`), dengan footprint jauh lebih ramping daripada `@base-ui/react` atau `react-aria-components`. |

---

## Audit Singkat Baseline Repo (Bukti Langsung)

Hasil pemeriksaan read-only pada `2026-12-20`:
- [`src/styles/cluv/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/) memiliki **53 kemunculan `transition: all`** (contoh: [`modals.css:69`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L69), [`modals.css:243`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L243), [`tabs.css:84`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/tabs.css#L84), [`buttons.css:20`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/buttons.css#L20), [`buttons.css:383`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/buttons.css#L383)) — melanggar [`.agents/references/anti-ai-slop-ui.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/references/anti-ai-slop-ui.md) §5.
- [`src/styles/cluv/components/modals.css:135`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L135) menganimasikan `height` dan `max-height` pada `.cluv-sheet-panel` (memicu reflow/CLS, melanggar [`.agents/references/motion-guidelines.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/references/motion-guidelines.md) §1), serta backdrop memakai `backdrop-filter: blur(8px)` dengan warna `rgba(...)` hardcoded ([`modals.css:10`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L10), [`modals.css:105`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L105)).
- [`src/styles/cluv/animations.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/animations.css): `.cluv-animate-fade` berdurasi `0.65s` dan `.cluv-reveal` `1.05s` — terlalu lambat untuk UI aplikasi harian (standar proyek: `120ms–250ms` fungsional, maks `400ms` transisi layar penuh).
- [`src/components/ui/BottomSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/BottomSheet.tsx): langsung mengembalikan `null` saat `!isOpen` (nol *exit animation*), tanpa *focus trap*, dan belum terintegrasi tombol Back Android (`popstate`).
- Kuantitas markup duplikat: **394** tag `<button`, **31** `role="dialog"`, dan **71** referensi `cluv-modal-overlay` / `cluv-sheet-overlay` / `backdrop-filter` di `src/`.
- *Split-brain* shell konsumen: [`src/routes/ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx) merender `/chatbot` di `ChatWorkspaceLayout` (`272px` sidebar, `56px` topbar, tanpa bottom nav), sedangkan `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, dan `/profile/*` masih merender di `<AppLayout />` (`250px` sidebar, `68px` topbar, dengan bottom nav mobile).
- Konsol Admin: [`src/pages/admin/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/) memuat **18 file halaman** (**3.245 baris total**) dengan konfigurasi navigasi di [`src/components/admin/adminNavConfig.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/adminNavConfig.ts) dan router di [`src/routes/AdminSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/AdminSubRouter.tsx).
- *Catatan sinkronisasi dokumen:* [`docs/conventions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/conventions.md) masih menyebut TanStack Query `v5.101.4`, namun paket tersebut tidak ada di [`package.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json) aktual (`2026-12-20`).

---

## 1. Sistem Motion & Transisi Ringan (React `19.2.8` + Vite `8.2.0` + 4G / Capacitor Android)

### Hasil Live Registry Ping (`npm view`, `2026-12-20`)

| Paket | Versi Terbaru | `time.modified` | Lisensi | `peerDependencies` (React) | Dependensi Langsung | `dist.unpackedSize` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `motion` | **`15.0.3`** | `2026-12-15` | MIT | `react: ^18.0.0 \|\| ^19.0.0`, `react-dom: ^18.0.0 \|\| ^19.0.0`, `remix: ^3.1.0` *(semua `optional: true`)* | `framer-motion: 15.0.3` | `1,129,127` B |
| `framer-motion` | **`15.0.3`** | `2026-12-15` | MIT | `react: ^18.0.0 \|\| ^19.0.0`, `react-dom: ^18.0.0 \|\| ^19.0.0`, `remix: ^3.1.0` *(semua `optional: true`)* | `motion-dom: 15.0.3`, `motion-utils: 15.0.0` | `10,997,217` B |
| `@formkit/auto-animate` | **`0.11.0`** | `2026-11-23` | MIT | *(tidak mendeklarasikan `peerDependencies`)* | *(0 dependensi)* | `74,365` B |

> **Catatan `motion` vs `framer-motion`:** Per `2026-12-20`, `motion@15.0.3` secara resmi mengemas `framer-motion@15.0.3` sebagai dependensi tunggal dengan namespace modern `motion/react` dan `motion/react-m`.

### Tabel Perbandingan 4 Opsi Motion

| Kriteria | Opsi A: `motion` (`15.0.3`) `<LazyMotion>` + `m.*` | Opsi B: Native CSS (`@starting-style` + `transition-behavior` + View Transitions API + `usePresence`) | Opsi C: `@formkit/auto-animate` (`0.11.0`) | Opsi D: **Hybrid (Native CSS Tokens + `motion` `domAnimation`)** *(Direkomendasikan)* |
| :--- | :--- | :--- | :--- | :--- |
| **Ukuran Bundle (JS)** | Komponen penuh `motion`: **~43 KB** (doc `motion.dev`, ~33–34 KB gzip Rollup). Dengan `<LazyMotion>` + `m`: inti **~5 KB** + **`domAnimation` ~14–18 KB gzip** (doc React `motion.dev`: `+24 KB` non-gzip/terkompresi berbeda antar doc Vue `+18 KB` vs React `+24 KB`). **`domMax` +25–28 KB gzip** (doc React: `+38 KB`). | **0 KB** dependensi eksternal (+~30–50 LOC custom hook `usePresence` untuk unmount delay). | **~3.5–4.5 KB gzip** (~12–15 KB min, 0 deps, via WAAPI). | **Inti ~5 KB + `domAnimation` ~14–18 KB gzip** (bisa di-*code-split* async via `import()` di luar *critical landing*). `domMax` **tidak** dimuat di awal. |
| **Exit Animation (Modal/Sheet/Drawer)** | **Sangat Baik** via `<AnimatePresence>` (otomatis menunda unmount & mendukung interruptible animation). | **Cukup/Terbatas**: `@starting-style` hanya menangani *enter*. Untuk *exit* di React wajib custom `usePresence` + `setTimeout` (rawan race condition saat toggle cepat) atau elemen selalu ter-mount (`display: none` + `allow-discrete`). | **Buruk** untuk modal ber-backdrop (hanya memantau anak langsung satu parent; backdrop & panel terpisah tidak tersinkronisasi). | **Sangat Baik** — modal, `BottomSheet`, drawer, & toast pakai `<AnimatePresence>`; hover/active/focus pakai CSS murni. |
| **Tab Aktif Meluncur (`layoutId` vs CSS)** | **Gotcha Kritis:** `layout` / `layoutId` / `drag` **wajib `domMax`**, *tidak jalan* di `domAnimation` (dan melempar warning/error jika `strict`). | Bisa murni dengan CSS `transform: translateX(var(--tab-x))` + `width` (atau ukur `offsetLeft`/`offsetWidth` sekali saat tab berubah, lalu animasi `transform` GPU). | **Tidak Mendukung** transisi arah tab (Tab A keluar kiri / Tab B masuk kanan) maupun *shared pill indicator*. | **Optimal:** Indikator tab aktif meluncur pakai **CSS `transform: translateX` / `scaleX`** (0 KB `domMax`), sehingga bundle tetap kecil di `domAnimation`. |
| **Kompatibilitas iOS Safari & Android WebView (`minSdk 24`)** | Tinggi (berbasis WAAPI + CSS transform/opacity di atas WebView modern maupun lama). | **`@starting-style` & `transition-behavior: allow-discrete`:** Baseline 2024 — iOS Safari **17.5+**, Android WebView **117+**, Firefox **129+** (>90% global). **View Transitions API (SPA):** iOS Safari **18+**, Android WebView **111+**, Firefox **144+** (>93% global). **Gotcha `minSdkVersion 24`:** HP Android 7–9 dengan WebView usang `< 111/117` mengabaikan aturan CSS ini atau error bila `document.startViewTransition()` dipanggil tanpa feature-detection. | Membutuhkan `ResizeObserver` & Web Animations API (aman di WebView modern; jika tidak tersedia, *graceful no-op*). | **Tinggi & Aman:** Animasi CSS dasar + `motion` `domAnimation` bekerja mulus lintas WebView tanpa bergantung pada `@starting-style` / `startViewTransition` untuk visibilitas konten. |
| **Status React 19 (`^19.2.8`) & Router (`^7.18.2`)** | Kompatibel (`peerDependencies` mencakup `^19.0.0`). | **Gotcha Kritis:** Komponen bawaan React `<ViewTransition>` baru lulus **stable di React 19.3 (9 Sep 2026)**, sedangkan Skincluv memakai **`^19.2.8`**. Selain itu, React Router v7 telah **mendeprekasi** prop `viewTransition` pada `<Link>`/`useNavigate()` demi `<ViewTransition>` React. | Kompatibel (hook ref murni). *Gotcha:* `useAutoAnimate(options)` mengunci opsi sekali lewat `useMemo(..., [])` (perubahan opsi selanjutnya diabaikan). | **Kompatibel Penuh hari ini** pada React `19.2.8` tanpa menunggu upgrade ke `19.3`. |
| **`prefers-reduced-motion`** | `<MotionConfig reducedMotion="user">` otomatis mematikan animasi `transform`/`layout` & mempertahankan `opacity`/`backgroundColor`. *(Default-nya `"never"`, wajib diset eksplisit!)* | Manual via `@media (prefers-reduced-motion: reduce)` di CSS & `matchMedia` di custom hook. | Otomatis aktif di core `autoAnimate()` via `window.matchMedia("(prefers-reduced-motion: reduce)")` (kecuali `disrespectUserMotionPreference: true`). | **Ganda (Defense in Depth):** `<MotionConfig reducedMotion="user">` + `@media (prefers-reduced-motion: reduce)` di `animations.css`. |
| **Biaya Maintenance & Risiko 4G/GPU** | Rendah–sedang jika ketat memakai `m.*` + `strict`. | Tinggi bila custom hook unmount + fallback WebView lama menumpuk. | Rendah untuk list sederhana, tetapi terbatas (tidak bisa koreografi UI lengkap; ada cold-polling internal). | **Rendah & Terukur:** Pisah jelas tanggung jawab — CSS untuk mikro, `motion` untuk lifecycle unmount & stagger maks 5–7 item. |

### Gotchas Kritis yang Wajib Ditindaklanjuti di Fase A
1. **Jangan impor `motion` langsung di dalam `<LazyMotion strict>`:** gunakan `import * as m from "motion/react-m"` dan `<LazyMotion features={domAnimation} strict>`. Jika ada satu komponen mengimpor `motion.div`, seluruh manfaat tree-shaking hilang (~43 KB masuk kembali).
2. **Jangan set `domAnimation` lalu memakai `layoutId`:** resmi di `motion.dev`, `layoutId` membutuhkan `domMax`. Untuk indikator tab aktif meluncur tanpa `domMax`, gunakan CSS `transform: translateX` dari posisi `getBoundingClientRect()` / `offsetLeft`.
3. **Pangkas `backdrop-filter: blur(8px)` & `transition: all`:** di Android WebView kelas menengah-bawah pada jaringan 4G, mengganti `53×` `transition: all` ke properti kompositor eksplisit (`transform`, `opacity`, `background-color`, `border-color`) dan menghapus animasi `height`/`max-height` di [`modals.css:135`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css#L135) memberi peningkatan FPS lebih besar daripada sekadar menambah library animasi. Untuk backdrop modal di mobile low-end, pertimbangkan scrim solid semi-transparan (`color-mix(in srgb, var(--cluv-neutral-900) 48%, transparent)`) atau batasi blur hanya `@media (min-width: 769px)`.
4. **Standarisasi token durasi:** turunkan `.cluv-animate-fade` dari `0.65s` ke `0.2s–0.25s` di permukaan App/Admin (sisakan `0.4s–0.65s` hanya untuk marketing/landing publik jika diperlukan).
5. **Fallback wajib `minSdkVersion 24`:** jika kelak ingin mengadopsi `document.startViewTransition()` atau React `<ViewTransition>` (setelah upgrade ke React `>= 19.3`), wajib feature-detect dan tidak pernah menjadikan `@starting-style` sebagai satu-satunya pemicu `opacity: 1`.

### Rekomendasi Tegas (Topik 1)
**Pilih Opsi D: Hybrid Native CSS Tokens + `motion` `15.0.3` (`<LazyMotion features={domAnimation} strict>` + `m.*` + `<AnimatePresence>` + `<MotionConfig reducedMotion="user">`).**  
Simpan fitur `domAnimation` dalam modul terpisah (`import('./motionFeatures').then(r => r.default)`) bila ingin *first paint* `/login` & landing bebas beban JS tambahan, dan tetap terapkan CSS token `120–250ms` (`cubic-bezier(0.16, 1, 0.3, 1)`) untuk hover, tap (`scale(0.97)`), focus ring, serta *sliding active tab indicator*.

---

## 2. Pola Unified Chat-First Consumer Shell (Claude / ChatGPT / Gemini / Perplexity)

### Perbandingan Pola 4 Platform Acuan

| Platform | Navigasi & Sidebar Kiri | Penanganan Output/Tool Kompleks (Desktop) | Adaptasi Mobile Web | Keunggulan Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Claude** | Sidebar kiri collapsible: `+ New chat`, navigasi pendek (Projects/Artifacts), riwayat thread | **Split-Pane Artifacts Drawer** di kanan (`~45–50%` lebar) — chat tetap terbuka di kiri saat preview/edit artefak | Topbar tipis + slide-over drawer kiri; artefak menjadi layar/tab penuh yang bisa di-toggle kembali ke chat | Tidak pernah meninggalkan konteks percakapan saat melihat laporan/artefak terstruktur |
| **ChatGPT** | Sidebar kiri collapsible: `+ New chat`, daftar GPT/Tools ringkas, folder/riwayat, akun di pojok kiri bawah | **Canvas Split-Pane** + omnibox composer terpusat di bawah | Header 1 baris + off-canvas drawer kiri; composer menempel di bawah tanpa bottom tab bar saingan | Familiaritas tertinggi ("nol kurva belajar") dan perpindahan mulus antara chat & alat |
| **Gemini** | Rail ramping collapsible + `+ New chat` + riwayat + menu Settings/Akun di bawah | Fokus tindakan langsung & ekspor keluar / inline card yang ringan | Topbar tunggal ramping + drawer; ruang vertikal maksimal untuk input multimodal (kamera/foto) | Paling tenang secara visual & sangat ramah unggah kamera/gambar di ponsel |
| **Perplexity** | Sidebar minimal (`Home`, `Discover`, `Spaces`/Library) + riwayat | Kartu jawaban terstruktur modular + panel **Sources / Media** di kanan + inline citation chips | Topbar minimalis + tab switch (`Answer` / `Sources` / `Steps`) + input bawah | Memadukan rasa "mesin pencari/analisis" dengan percakapan yang mudah dipindai |

### Diagnosis Split-Brain Skincluv Saat Ini
Saat ini Skincluv memiliki **2 shell terpisah** di [`ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx):
1. `/chatbot` → `ChatWorkspaceLayout` (sidebar `272px` berisi riwayat + 5 link alat, topbar `56px`, tanpa bottom nav).
2. `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile/*` → `AppLayout` (sidebar `250px` *tanpa* riwayat chat, topbar `68px`, + bottom nav mobile 5 tab).

Akibatnya, saat user mengeklik *Ringkasan Kulit* atau *Skin Assessment* dari dalam chat, lebar sidebar berubah `272px → 250px`, tinggi header melompat `56px → 68px`, riwayat percakapan hilang, dan di mobile tiba-tiba muncul bottom navigation bar.

### Rekomendasi Tegas (Topik 2): Satu `ConsumerWorkspaceShell` Persisten
Satukan seluruh rute konsumen terproteksi (`/chatbot`, `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile/*`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, `/checkout`, `/faq`) di bawah **satu shell tunggal** (`ConsumerWorkspaceShell`) ala **Claude / ChatGPT Web**:

- **Desktop (`> 1024px`) — 2 Kolom Tetap + 1 Drawer Kontekstual Opsional:**
  1. **Left Rail Persisten (`272px`, collapsible, tidak pernah unmount saat pindah rute):**
     - Atas: Logo `skincluv.` + tombol collapse rail (`⌘/Ctrl+B` opsional).
     - **1 Primary CTA (One Primary Rule):** tombol `+ Chat Baru` → `/chatbot`.
     - Seksi **"Alat Kulit"** (5 link kompak: `Ringkasan`, `Skin Assessment`, `Analisis Komposisi`, `Riwayat Scan`, `Misi Glow`).
     - Seksi **"Riwayat Chat"** (*scrollable* independen, tetap terlihat dari halaman mana pun — **tidak ada sidebar ganda**).
     - Footer bawah: tombol **Akun** (popover naik ke atas berisi `Profil Saya`, `Profil Kulit`, `Paket Akses`, `Riwayat Tagihan`, `Pusat Privasi`, `Bantuan & FAQ`, `<AdminPortalLink>` bila staf, `Keluar`).
  2. **Center Canvas:** merender `<Outlet />`. Pada `/chatbot`, kolom baca + floating composer terpusat `max-width: 820px`. Pada halaman alat (`/dashboard`, `/face-scan`, dst.), menggunakan kanvas kanonikal `.cluv-canvas-grid` / `.cluv-canvas-focused` di dalam shell yang **sama persis** (header tetap `56px`, tidak melompat ke `68px`!).
  3. **Right Artifact / Context Drawer Opsional (`420px–480px`, `40–45%` split pane di desktop `>= 1200px`):** dipakai saat user membuka ringkasan hasil `Skin Assessment`, `Analisis Komposisi`, atau `Rutinitas` langsung dari kartu chat (*reference-only*, sesuai Invarian 10–12) tanpa memutus thread percakapan.
- **Mobile (`<= 1024px`) — 1 Topbar `56px` + Slide-Over Drawer (Tanpa Bottom Nav Konflik):**
  - **Satu Topbar `56px` konsisten di semua rute:** kiri = tombol Drawer (`Menu`), tengah = judul sesi/halaman (`tabular-nums` untuk skor/kredit), kanan = pill `Credits` atau tombol kontekstual `+ Chat Baru` / kembali ke `Chat`.
  - **Hilangkan Bottom Nav duplikat** pada shell terpadu agar (a) tidak ada *split-brain* saat pindah `/chatbot` ↔ `/face-scan`, dan (b) floating composer & tombol rana kamera HP mendapat ruang penuh (aman dari tabrakan virtual keyboard & `env(safe-area-inset-bottom)`).
  - **Off-Canvas Drawer** (dengan `inert`, focus trap, dan integrasi tombol Back HP `popstate`) menampilkan `+ Chat Baru`, 5 alat kulit, riwayat chat, dan akun.
  - **Artifact di mobile** dibuka melalui `<BottomSheet>` 3-zona (header tetap + body `overscroll-behavior: contain` + sticky CTA dengan safe-area inset).
- **Penjaga Invarian Skincluv:** Memory Consent Banner (Invarian 4), Reference-Only metadata (Invarian 11), invalidasi bersih 404/unavailable saat scan dihapus (Invarian 12), tanpa foto wajah mentah di chat & micro-disclaimer non-terapeutik tetap tampil di mobile (Invarian 13 & 19), serta kosakata kanonikal (`Credits`, `Skinsistant AI`, `Skin Assessment`, `Analisis Komposisi`, `Paket Akses`, `Riwayat Tagihan` — Invarian 23).

---

## 3. Pola Minimalist 2-Founder Admin Panel (Linear / Stripe-lite / Vercel-lite)

### Sintesis Pola Industri untuk Tim Kecil (2 Founder)
Berdasarkan acuan arsitektur admin tim kecil bergaya **Linear / Stripe-lite / Vercel-lite**:
- **Flat Navigation (≤5 item utama):** hindari menu bercabang 15–20 halaman untuk tim 2 orang. Kelompokkan berdasarkan *objek bisnis nyata* (orang, uang, konten, pengaturan sistem), bukan berdasarkan nama tabel database.
- **Monokrom Bersih + 1 Aksen + `tabular-nums`:** pakai permukaan putih/abu netral (`--cluv-neutral-50..900`), 1 aksen brand (`--cluv-teal`), angka KPI besar rata kiri dengan `font-variant-numeric: tabular-nums`, tanpa *chart junk*.
- **Tabs & Slide-Over Drawer (Progressive Disclosure):** halaman konfigurasi jarang dipakai (prompt AI, kamus bahan, audit log) diletakkan sebagai **tab horizontal** atau **drawer detail** di dalam 5 halaman induk — bukan halaman top-level yang membanjiri sidebar.
- **URL-Synced Filters & Tabs (`?tab=...`):** state tab & filter disimpan di query string agar founder bisa saling kirim tautan langsung ke tampilan spesifik.
- **Opsional Lanjutan (`Cmd/Ctrl+K`):** command palette ringan ala Linear (bukan wajib di Fase awal) bila kelak jumlah record membesar.

### Pemetaan Penuh 18 Halaman Eksisting Skincluv → 5 Halaman Founder (0 Fitur Hilang)

> Semua 18 file di [`src/pages/admin/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/) tetap dipakai komponennya / dikonsolidasikan tanpa membuang RPC backend maupun melonggarkan guard RBAC. Rute lama dipertahankan sementara sebagai `<Navigate replace>` ke tab tujuan.

| # | Halaman Baru (Bahasa Biasa) | Rute Kanonikal | Tab Ringan di Dalamnya (Menampung 18 File Lama) | Guard RBAC & Invarian Terjaga |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Ringkasan** | `/admin` | `Hari Ini` (`AdminDashboardPage`: 4 KPI inti — Pengguna Aktif, Uang Masuk, Biaya AI Aktual `cost_usd` vs Saldo Deposit, Error 24j + Feed Aktivitas) · `Keuangan AI` (`AdminFinancialsPage`) · `Tren Pasar` (`AdminMarketIntelligencePage`) · `Kesehatan Sistem` (`AdminSystemHealthPage`) | Invarian 17 (*Dual-Track Cash Treasury vs Accrual `cost_usd` WAC*); tab keuangan khusus `canSeeBusiness`, tab kesehatan khusus `isSuper`. |
| **2** | **Pengguna** | `/admin/users` | `Daftar Pengguna` (`AdminUsersPage` + Slide-Over Detail) · `Pesan Masuk` (`AdminContactInboxPage`) | Invarian 16: `support_agent` **tetap** hanya menerima DTO/RPC sempit status pembayaran/langganan/saldo — **dilarang** menampilkan foto wajah, signed URL, atau data klinis! |
| **3** | **Transaksi & Harga** | `/admin/orders` *(alias `/admin/transactions`)* | `Riwayat Tagihan` (`AdminTransactionsPage`) · `Harga & Paket` (`AdminPricingPage`) | Invarian 18 (`price_idr` aktual non-derived), Invarian 1 (`universal_ai` aktif), Invarian 2 (`face_validation` = `0` kredit). |
| **4** | **Produk & Konten** | `/admin/content` | `Katalog Produk` (`AdminProductsPage`) · `Misi Glow` (`AdminMissionsPage`) · `Kamus Bahan` (`AdminKnowledgeBasePage`) · `Formula & Cache` (`AdminProductFormulasPage`) · `Panduan AI` (`AdminHandbookPage`) | Invarian 6 (Ground Truth deterministik dari DB) & Invarian 15 (Hierarki DB > Handbook > LLM; tanpa harga statis di handbook). |
| **5** | **Pengaturan AI** | `/admin/ai` | `Model & API Key` (`AdminModelsPage`) · `Prompt AI` (`AdminPromptsPage`) · `Log AI` (`AdminLogsPage`) · `Catatan Perubahan` (`AdminAuditLogsPage`) · `Dataset` (`AdminTrainingDatasetsPage`) | Invarian 3 (`thinking_budget: 0` untuk `ingredient_scan` & `face_validation`), tab `Catatan Perubahan` & `Dataset` khusus `isSuper`. |

### Kamus Penyederhanaan Jargon (Enterprise → Founder Biasa)
- `Unit Economics AI` → **`Keuangan AI`**
- `Tren & Riset Pasar` → **`Tren Pasar`**
- `Kotak Masuk CS` → **`Pesan Masuk`**
- `Audit Log Tata Kelola` → **`Catatan Perubahan`**
- `Status & Kesehatan Sistem` → **`Kesehatan Sistem`** (plus badge indikator hijau/merah kecil di pojok atas topbar).
- `Paket Akses & AI Credits` (di admin) → tab **`Harga & Paket`** di dalam `Transaksi & Harga`.

### Rekomendasi Tegas (Topik 3)
**Adopsi 5-Page Minimalist Founder Admin (`Ringkasan`, `Pengguna`, `Transaksi & Harga`, `Produk & Konten`, `Pengaturan AI`) dengan query-synced tabs (`?tab=`), slide-over detail drawer, dan preservasi RBAC per tab.**  
Hindari menghapus route guard di `AdminSubRouter.tsx`; pastikan setiap tab sensitif (`Keuangan AI`, `Harga & Paket`, `Catatan Perubahan`, `Dataset`, `Kesehatan Sistem`) tetap memeriksa `AdminPermissions` baik di UI maupun RPC server (zero-trust).

---

## 4. Arsitektur Primitif UI Reusable (`@/components/ui`)

### Hasil Live Registry Ping (`npm view`, `2026-12-20`)

| Paket | Versi | `time.modified` | Lisensi | `peerDependencies` (React) | `dist.unpackedSize` | Estimasi Gzip (Sumber Publik) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `radix-ui` *(monopackage)* | **`1.9.1`** | `2026-12-17` | MIT | `react: ^16.8..^19.0` | `117,986` B *(re-export)* | Tree-shake per import; lihat sub-paket di bawah |
| `@radix-ui/react-dialog` | **`1.3.6`** | `2026-12-17` | MIT | `react: ^16.8..^19.0` | `157,320` B | **~4.2 KB gzip** *(min ~12.8 KB, `radix-ui.com`)* |
| `@radix-ui/react-alert-dialog` | **`1.2.6`** | `2026-12-17` | MIT | `react: ^16.8..^19.0` | `67,556` B | Ringan (menumpang `@radix-ui/react-dialog`) |
| `@radix-ui/react-tabs` | **`1.2.6`** | `2026-12-17` | MIT | `react: ^16.8..^19.0` | `71,705` B | **~2.8 KB gzip** *(estimasi web)* |
| `@radix-ui/react-dropdown-menu` | **`2.3.1`** | `2026-12-17` | MIT | `react: ^16.8..^19.0` | `138,220` B | **~7.5 KB gzip** *(estimasi web)* |
| `@base-ui/react` *(resmi baru)* | **`1.10.0`** | `2026-12-18` | MIT | `react: ^17 \|\| ^18 \|\| ^19` | `11,113,036` B | Benchmark 10 komponen: **~96 KB gzip** vs Radix **~52 KB gzip** (`uibrik.com`) |
| `@base-ui-components/react` *(lama)* | `1.0.0-rc.0` | `2026-07-15` | MIT | `react: ^17 \|\| ^18 \|\| ^19` | `4,332,950` B | *Stale/jangan dipakai — pindah ke `@base-ui/react`* |
| `react-aria-components` | **`1.23.0`** | `2026-12-02` | Apache-2.0 | `react: ^16.8..^19.0` | `7,415,629` B | Sub-path: Dialog ~9 KB, Tabs ~7 KB, Menu ~14 KB gzip *(estimasi web)* |
| `@headlessui/react` | **`2.2.10`** | `2026-04-13` | MIT | `react: ^18 \|\| ^19` | `1,017,854` B | Menarik dependensi `@react-aria/*` + `@floating-ui/react` + `@tanstack/react-virtual` |
| `@floating-ui/react` | **`0.27.20`** | — | MIT | `react: >=17.0.0` | — | Engine positioning (sudah jadi transitive di Radix/Base UI) |
| `@tanstack/react-table` | **`9.3.1`** | `2026-10-12` | MIT | *(tidak dicek peer terpisah)* | `122,555` B | Headless tabel; **belum perlu** untuk 5 halaman admin 2-founder |

### Perbandingan 4 Strategi Primitif `@/components/ui`

| Kriteria | Opsi A: 100% Native React 19 + HTML `<dialog>` | Opsi B: **4 Paket Modular `@radix-ui/react-*` + Native Cluv** *(Direkomendasikan)* | Opsi C: `@base-ui/react` (`1.10.0`) | Opsi D: `react-aria-components` (`1.23.0`) |
| :--- | :--- | :--- | :--- | :--- |
| **Bundle & Kinerja 4G** | **0 KB** eksternal | **~14–16 KB gzip** estimasi (4 primitif saja) | Lebih berat (benchmark 10 komponen ~96 KB vs ~52 KB Radix; perlu cek tree-shake Vite 8 lokal) | Lebih berat (~30 KB+ gzip untuk Dialog+Tabs+Menu) |
| **Aksesibilitas & Focus Trap** | Rawan regresi buatan tangan (focus trap, nested dialog, restore fokus, roving tabindex `Tabs`/`DropdownMenu`). **Gotcha:** `<dialog closedby>` *belum Baseline* (WebView/Chrome **134+**, iOS Safari **27.3+**, touch bug `< 154`). | **Teruji produksi:** `FocusScope`, `DismissableLayer`, `aria-modal`, roving tabindex, Escape berlapis, `react-remove-scroll`. | **Sangat Baik** (generasi baru dari tim Radix/MUI/Floating UI, `modal="trap-focus"`, native RTL). | **Terbaik** untuk i18n/BiDi/screen-reader kompleks — *overkill* untuk Skincluv berbahasa Indonesia tunggal. |
| **Integrasi Animasi Exit** | Butuh custom `usePresence` / `allow-discrete`. | **Mulus** dengan `data-state="open"\|"closed"` (Radix menunda unmount hingga CSS animation selesai) maupun `forceMount` + `motion` `<AnimatePresence>`. | **Mulus** dengan `data-starting-style` / `data-ending-style` & `<Tabs.Indicator>` bawaan (`--active-tab-left`). | Mulus dengan `data-entering` / `data-exiting`. |
| **Kesesuaian Cluv Vanilla CSS** | Alami (nol dependensi), tapi 31 dialog buatan sendiri sebelumnya terbukti memicu bug (`P1-02`). | **Sangat cocok** (unstyled murni, pakai class `.cluv-*` langsung tanpa Tailwind/`shadcn`). | Cocok (unstyled, tetapi ekosistem contoh mayoritas Tailwind/`shadcn/ui` default baru 2026). | Cocok, tetapi API verbose & kurva belajar lebih tinggi. |
| **Maintenance 2026** | Tinggi (harus merawat semua edge case mobile/a11y sendiri). | **Aktif** (rilis terbaru `2026-12-17`, meski laju fitur baru lebih konservatif dibanding Base UI). | **Sangat Aktif** (rilis `2026-12-18`, default baru `shadcn/ui`). | **Aktif** (rilis `2026-12-02`, Apache-2.0, Adobe). |

### Catatan Khusus Android Back & Scroll Lock
- Baik Radix maupun Base UI **tidak** otomatis menghubungkan tombol Back hardware/gesture Android (`popstate`) ke penutupan modal/sheet — tetap buat 1 hook bersama kecil (`useModalBackDismiss(open, onClose)`) sesuai [`.agents/references/anti-ai-slop-ui.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/references/anti-ai-slop-ui.md) §8.
- Untuk **`BottomSheet`** mobile, pertahankan drag handle milik Skincluv di atas foundation `<Modal>`/`@radix-ui/react-dialog` + `motion` `<AnimatePresence>` (khusus `transform: translateY` GPU, **bukan** animasi `height`/`max-height`).

### Spesifikasi Kontrak 7 Primitif Baru di `@/components/ui`
1. **`Modal`** *(basis `@radix-ui/react-dialog` + `motion`)*: 1 tombol tutup `×` (`>= 44×44px`), backdrop blur opsional desktop-only, sizes `sm | md | lg | wide`, mobile otomatis bisa pakai varian sheet.
2. **`ConfirmDialog`** *(basis `@radix-ui/react-alert-dialog`)*: menggantikan pola konfirmasi manual (`ChatConfirmSheet`, hapus akun, ubah harga, hapus data). Wajib membedakan varian `default | danger` dan disable tombol saat `isLoading`.
3. **`Tabs`** *(basis `@radix-ui/react-tabs` + CSS sliding indicator)*: mendukung `variant="segmented | underline"`, sync opsional ke `?tab=`, serta *active pill* meluncur dengan CSS `transform: translateX` (nol `domMax`).
4. **`DropdownMenu`** *(basis `@radix-ui/react-dropdown-menu`)*: portal collision-aware, keyboard arrow/Escape otomatis, untuk menu akun sidebar dan aksi baris tabel admin.
5. **`PageHeader`** *(native React 19 + Cluv CSS)*: judul `text-wrap: balance`, subtitle ringkas, breadcrumbs/back link kiri (left-anchor sejajar `40px` desktop), slot aksi kanan (1 CTA primary max).
6. **`Field` / `Input` / `Select` / `Textarea`** *(native React 19 + Cluv CSS)*: otomatis menyambungkan `htmlFor`/`useId()`, `aria-invalid`, `aria-describedby` ke pesan error inline, plus fokus ke error pertama.
7. **`DataTable<T>`** *(native React 19 + Cluv CSS, tanpa `@tanstack/react-table` di fase awal)*: kolom deklaratif, `tabular-nums`, sticky header, sort opsional sederhana, loading skeleton, empty state, dan mode kartu/scroll horizontal aman di mobile.

### Rekomendasi Tegas (Topik 4)
**Gunakan 4 paket modular `@radix-ui/react-dialog` (`1.3.6`), `@radix-ui/react-alert-dialog` (`1.2.6`), `@radix-ui/react-tabs` (`1.2.6`), dan `@radix-ui/react-dropdown-menu` (`2.3.1`) — dibungkus ketat ke API Cluv Framework di `@/components/ui` — dipadukan dengan primitif native React 19 (`PageHeader`, `Field/Input/Select`, `DataTable`, plus `Button`/`Card`/`Badge`/`Alert`/`Toast` yang sudah ada).**  
*(Catatan opsional: impor monopackage `radix-ui@1.9.1` secara fungsional setara jika tim memilih satu entri di `package.json` dan mengandalkan tree-shaking Vite 8; jangan pernah memasang `@base-ui-components/react` yang sudah stale. Runner-up bila kelak butuh Combobox/NumberField/Toast headless lengkap adalah `@base-ui/react@1.10.0`.)*

---

## Fakta Terverifikasi vs Belum Terverifikasi

### A. Fakta Terverifikasi (`2026-12-20`)
- Versi, lisensi, tanggal rilis (`time.modified`), `peerDependencies`, `dependencies`, dan `dist.unpackedSize` seluruh paket npm (`motion`, `framer-motion`, `@formkit/auto-animate`, `radix-ui`, `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-alert-dialog`, `@base-ui/react`, `@base-ui-components/react`, `react-aria-components`, `@headlessui/react`, `@floating-ui/react`, `@tanstack/react-table`) — **Sumber:** CLI `npm view <pkg> ... --json` langsung pada `2026-12-20`.
- Perilaku `<LazyMotion>`, `m`, `domAnimation` vs `domMax`, `strict`, `MotionConfig reducedMotion="user"` (default `"never"`), serta dokumentasi ukuran `motion` (~43 KB) / `m` (~5 KB) — **Sumber:** Context7 `/websites/motion_dev` (`https://motion.dev/docs/react-lazy-motion`, `react-reduce-bundle-size`, `react-motion-config`, `react-accessibility`) & `search_web` `motion.dev` (`2026-12-20`).
- Perilaku `useAutoAnimate` (options di-memoize `[]`, `prefers-reduced-motion` otomatis aktif di core `src/index.ts`, cleanup observer/controller) — **Sumber:** Context7 `/formkit/auto-animate` (`2026-12-20`).
- Arsitektur `radix-ui` (`data-state`, penundaan unmount animasi CSS, `transform-origin` CSS var) dan `@base-ui/react` (`data-starting-style`, `data-ending-style`, `Tabs.Indicator`) — **Sumber:** Context7 `/websites/radix-ui_primitives` & `/websites/base-ui_react` (`2026-12-20`).
- `<ViewTransition>` React baru lulus **stable di React 19.3 (9 Sep 2026)**, dan React Router v7 mendeprekasi prop `viewTransition` pada `<Link>`/`useNavigate()` — **Sumber:** Context7 `/websites/react_dev_reference` & `search_web` (`react.dev`, `reactrouter.com`, `2026-12-20`).
- Status kompatibilitas browser: `@starting-style` & `transition-behavior: allow-discrete` Baseline 2024 (iOS Safari `17.5+`, Android WebView `117+`, Firefox `129+`); View Transitions API single-document (iOS Safari `18+`, Android WebView `111+`, Firefox `144+`); `<dialog closedby>` terbatas (Chrome/WebView `134+` dengan bug touch backdrop `< 154`, iOS Safari `27.3+`, Firefox `141+`) — **Sumber:** `search_web` (`caniuse.com`, `developer.mozilla.org`, `web.dev`, `2026-12-20`).
- Perubahan default `shadcn/ui` ke `@base-ui/react` (dengan Radix tetap didukung via `-b radix`) — **Sumber:** `search_web` (`shadcn.com`, `supernova.io`, `uibrik.com`, `2026-12-20`).
- Kondisi aktual kode Skincluv (`package.json`, `android/variables.gradle`, `src/styles/cluv/*`, `src/components/ui/BottomSheet.tsx`, `src/routes/ConsumerSubRouter.tsx`, `src/routes/AdminSubRouter.tsx`, `src/components/admin/adminNavConfig.ts`, hitungan `394` `<button>`, `31` `role="dialog"`, `53` `transition: all`, `18` halaman admin `3.245` baris) — **Sumber:** inspeksi lokal read-only (`2026-12-20`).

### B. Belum Terverifikasi (Perlu Cek Aktual saat Implementasi / Dashboard)
1. **Ukuran exact bundle gzip/brotli di Vite 8 (`8.2.0` + Rolldown):** seluruh angka gzip (`motion` `domAnimation`/`domMax`, `@radix-ui/react-*`, `@base-ui/react`, `@formkit/auto-animate`) berasal dari dokumentasi vendor dan benchmark pihak ketiga (`bundlephobia.com`, `uibrik.com`, `dev.to`), **belum** diukur dari output `npm run build` aktual di repo ini.
2. **Angka gzip per sub-path `@base-ui/react@1.10.0`:** sumber publik yang terambil hanya melaporkan benchmark gabungan 10 komponen (~96 KB vs ~52 KB Radix di `uibrik.com`), belum angka terisolasi v1.10.0 untuk Dialog/Tabs/Menu saja.
3. **Distribusi aktual versi Android System WebView & iOS pengguna Skincluv:** perlu dicek langsung di Google Play Console / telemetry perangkat nyata karena `minSdkVersion = 24` secara teoritis mengizinkan perangkat Android 7–9 dengan WebView usang.
4. **Performa GPU & VRAM aktual** di perangkat Android kelas menengah-bawah pada jaringan 4G (efek `backdrop-filter: blur(8px)`, `motion` `domAnimation`, drag `BottomSheet`, dan delta precache `vite-plugin-pwa`) — perlu uji *real device* dan Chrome DevTools CPU throttling 4×–6×.
5. **Kompatibilitas `npm install` `motion@15.0.3` dengan `remix: ^3.1.0` optional peerDep** di Node `>=22` & npm lokal — belum diuji karena peran riset dilarang menjalankan `npm install`.

---

## Usulan Langkah Lanjutan (Handoff Terpisah)
Jika user menyetujui 4 rekomendasi tunggal di atas:
1. Catat keputusan arsitektur sebagai **ADR 003** di `docs/decisions.md` (termasuk opsi yang ditolak: `domMax` di initial bundle, `@formkit/auto-animate`, `@base-ui/react` & `react-aria-components` sebagai default saat ini, serta pure-native dialog).
2. Eksekusi bertahap (*Phase-Gating* sesuai `team-protocol.md`):
   - **Fase A (Fondasi Motion & Primitif `@/components/ui`):** pasang `motion@15.0.3` + 4 paket `@radix-ui/react-*`, pasang `<LazyMotion features={domAnimation} strict>` + `<MotionConfig reducedMotion="user">`, bangun 7 primitif (`Modal`, `ConfirmDialog`, `Tabs`, `DropdownMenu`, `PageHeader`, `Field/Input/Select`, `DataTable`), bersihkan `53×` `transition: all` & animasi `height`/`max-height` di `modals.css`, lalu ukur exact gzip delta via `npm run build`.
   - **Fase B (Unified `ConsumerWorkspaceShell`):** satukan `/chatbot` dan seluruh rute aplikasi ke 1 shell persisten desktop/mobile + integrasikan artifact right drawer / `BottomSheet` 3-zona + tombol Back HP.
   - **Fase C (5-Page Minimalist Founder Admin):** konsolidasikan 18 halaman admin ke 5 halaman berbahasa manusia biasa dengan tab `?tab=`, slide-over detail drawer, dan alias redirect tanpa menyentuh/melonggarkan guard RBAC maupun Invarian 1, 2, 16, 17, 18.
