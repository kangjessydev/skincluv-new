# Laporan Audit Independen `role-inspektur` — Tahap 1 Tailwind CSS v4 + `shadcn/ui` (Clean-Room & Live Browser)

- **Tanggal:** 2026-12-21
- **Peran:** `role-inspektur` (Mode *Audit-Only*, *Clean-Room Trust Boundary*)
- **Branch:** `feat/tailwind-shadcn-rebuild` (HEAD `bc9fdc4` + working tree Tahap 1)
- **Acuan:** ADR 004 (`docs/decisions.md`), [`2026-12-21-frontend-tahap1-tailwind-preview.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-tahap1-tailwind-preview.md), [`2026-12-21-tester-tahap1-tailwind-preview.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-tester-tahap1-tailwind-preview.md)
- **Batas Wewenang:** **0** file produksi, tes, konfigurasi, atau `docs/decisions.md` diubah; **0** `git commit` / `git push`; **0** panggilan Gemini AI berbayar; seluruh tab browser headless ditutup (`tabs: []`).

---

## 1. Putusan Akhir (*Verdict*)

**`CHANGES REQUIRED`**

Ketiga permukaan hasil perombakan Tahap 1 (**Consumer Shell + `/chatbot`**, **`/dashboard`**, dan **Admin Shell + `/admin`**) tampil sangat bersih, kohesif, dan lolos seluruh *static gate* (`lint`, `test`, `build:app`, `build:admin`, isolasi chunk, `0` console error, `0` network `>= 400`).

Namun, inspeksi visual dan `getComputedStyle` langsung di browser membuktikan **1 regresi sistemik P0** yang melumpuhkan *padding*, *border*, *background tombol*, dan ukuran tipografi heading pada **seluruh halaman lama yang belum dimigrasi** (publik, konsumen, maupun admin) akibat urutan `@layer` di [`src/index.css:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L6), ditambah **1 bug fungsional P1 yang berhasil direproduksi langsung** pada tombol `Escape` di drawer mobile konsumen.

---

## 2. Verifikasi Statik & Diff Allowlist

| Pemeriksaan | Hasil | Bukti |
| :--- | :--- | :--- |
| `git diff --name-only` pada path terlarang (`supabase/`, `src/store/`, `src/types/`, `.env.local`, `supabase/.env.local`) | **LULUS (0 perubahan)** | Output kosong |
| `git diff --name-only -- src/hooks/` (kontrak RPC) | **LULUS (0 perubahan)** | Output kosong |
| `src/styles/cluv/` masih utuh | **LULUS** | Berisi `animations.css`, `app/`, `components/`, `docs.css`, `index.css`, `layout.css`, `surfaces.css`, `tokens.css`, `typography.css`, `utilities.css` |
| `supabase/.branches/` | Catatan | Untracked state Supabase lokal (tidak ada diff pada file terlacak) |
| `npm run lint` (`oxlint`) | **LULUS (`0 errors`, `3 warnings`)** | 2 warning CVA `only-export-components` (`badge.tsx:34`, `button.tsx:49`) + 1 warning tes (`tests/tahap1TailwindPreview.test.ts:164`) |
| `npm test` (`vitest run`) | **LULUS (`20/20` file, `185/185` tes)** | Termasuk `tests/repoInvariants.test.ts` (Deno `oxlint -D no-undef`) |
| `npx oxlint -D no-undef supabase/functions/` | **LULUS via allowlist tes** | Pemanggilan mentah tanpa allowlist global memunculkan `233` error global bawaan Deno/Web (`Deno`, `console`, `fetch`, `AbortSignal`, `performance`); suite `tests/repoInvariants.test.ts:239-300` mengonfirmasi **0** undefined identifier di luar allowlist |
| `npm run build:app` | **LULUS (exit `0`, 0 admin chunk)** | `ls dist/assets/ \| grep -iE "admin"` kosong; `52` chunk JS + `4` CSS (`index-BFfuTEcS.css` `309.58 kB`) |
| `npm run build:admin` | **LULUS (exit `0`, 0 consumer chunk)** | `24` chunk; satu-satunya nama ber-substring `DashboardPage` adalah `AdminDashboardPage-BoVpsfY1.js` |
| Batas baris `src/index.css` & seluruh `.ts`/`.tsx` tersentuh | **LULUS** | `src/index.css` = `184L` (`< 200L`); terbesar dari 31 file `.ts`/`.tsx`: `ChatbotPage.tsx` (`296L`), `ChatMessageList.tsx` (`287L`), `ConsumerSidebar.tsx` (`282L`) |
| Grep pola terlarang (`#hex`, `rgba()`, `: any`, `as any`, raw `import { motion }`, `domMax`, `layoutId`) | **LULUS (0 temuan)** | `CLEAN: 0 matches` |
| Grep anti-slop (`transition-all`, `<div onClick>`, `<span onClick>`) pada file Tahap 1 | **LULUS (0 temuan)** | `CLEAN` |
| Console error/warning & Network `HTTP >= 400` (seluruh rute uji) | **LULUS** | `34` entri console (`0` error/warning); `200` entri network (`0` status `>= 400`) |

---

## 3. Ringkasan Temuan Berdasarkan Prioritas (`P0`–`P3`)

### P0 — Blocker: `@layer legacy` Ditempatkan Sebelum `@layer base` (Tailwind Preflight) Merusak Seluruh Halaman Belum Termigrasi

- **Lokasi Akar Masalah:** [`src/index.css:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L6)
  ```css
  @layer legacy, theme, base, components, utilities;
  @import "tailwindcss";
  @import "tw-animate-css";
  @import "./styles/cluv/index.css" layer(legacy);
  ```
- **Bukti Bundle Produksi (`dist/assets/index-BFfuTEcS.css`):**
  - `@layer properties` → offset `6470`
  - `@layer legacy` → offset `8838`
  - `@layer theme` → offset `250704`
  - `@layer base` (**Tailwind CSS v4 Preflight**) → offset `253118`
  - `@layer components` → offset `257290`
  - `@layer utilities` → offset `257308`
- **Mekanisme Kegagalan:** Pada CSS Cascade Layers, **urutan layer selalu mengalahkan spesifisitas selector**. Karena `legacy` dideklarasikan **sebelum** `base`, reset Preflight di `node_modules/tailwindcss/preflight.css`:
  - `*, ::after, ::before { margin: 0; padding: 0; border: 0 solid; }`
  - `button, input, select, optgroup, textarea { font: inherit; color: inherit; border-radius: 0; background-color: transparent; }`
  - `h1..h6 { font-size: inherit; font-weight: inherit; }`
  **meng-override tanpa syarat** seluruh rule `.cluv-*` (di `src/styles/cluv/`) dan `.admin-*` (di [`src/styles/admin-legacy-bridge.css:1`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-legacy-bridge.css#L1)) untuk `padding`, `margin`, `border-width`, `background-color` (elemen form/tombol), dan ukuran font heading.
- **Bukti Live Browser (`getComputedStyle` + Inspeksi Visual):**

| Rute (Belum Termigrasi) | Viewport | Pengukuran Aktual | Gejala Visual Live |
| :--- | :--- | :--- | :--- |
| `/` ([`LandingHeroSection.tsx:49`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingHeroSection.tsx#L49)) | `1280×800` | `cluvBtnPadding: "0px"`, `cluvBtnBg: "rgb(31, 157, 151)"` (karena `<a>`, bukan `<button>`), `cluvBtnRadius: "9999px"` | `h1.cluv-title-hero` menyusut jadi `16px` non-bold; CTA `Buka Dashboard Saya` & `Unduh Aplikasi Android` tanpa padding; kartu contoh kehilangan padding |
| `/face-scan` | `390×844` | `cluvBtnPadding: "0px"`, `cluvBtnBg: "rgba(0, 0, 0, 0)"`, `cluvCardPadding: "0px"`, `cluvCardBorder: "0px"` | Subjudul menempel ke topbar; tombol `Analisis Sekarang` polos transparan tanpa pill teal; badge `Biaya 5 Credits AI` & kartu 3 langkah tanpa padding/border |
| `/ingredient-scan` | `390×844` | `cluvBtnPadding: "0px"`, `cluvBtnBg: "rgba(0, 0, 0, 0)"`, `cluvCardPadding: "0px"`, `cluvCardBorder: "0px"` | Kerusakan identik dengan `/face-scan` |
| `/profile` | `390×844` | `cluvBtnPadding: "0px"`, `cluvBtnBg: "rgba(0, 0, 0, 0)"`, `cluvBtnRadius: "0px"`, `cluvCardPadding: "0px"`, `cluvCardBorder: "0px"` | Seluruh kartu akun, bar kuota, dan baris menu menempel rapat tanpa padding/border/margin |
| `/admin/users` | `1280×800` | `firstBtnPadding: "0px"`, `firstBtnBg: "rgba(0, 0, 0, 0)"`, `firstBtnRadius: "0px"` | Judul `Pengguna` menempel tepi atas/kiri; header tabel `PENGGUNA`/`AKSI CS / ADMIN` terpotong; tab filter `Semua (2)` dkk. tanpa padding/pill; tombol aksi `Detail CS`/`Credits`/`Role` telanjang |
| `/admin/products` | `1280×800` | `firstBtnPadding: "0px"`, `firstBtnBg: "rgba(0, 0, 0, 0)"`, `firstBtnRadius: "0px"` | Judul menempel tepi; `+ Produk Baru` terpotong kanan; kolom `LISTINGESTIMASI HARGASTATUS` berdempetan (`0px` cell padding); tab `Produk`/`Bahan AI` polos |
| `/admin/transactions` | `1280×800` | `firstBtnPadding: "0px"`, `firstBtnBg: "rgba(0, 0, 0, 0)"`, `firstBtnRadius: "0px"` | Judul menempel tepi; tab `Tagihan`/`Paket`/`Biaya AI` & filter status polos; `+ Aktifkan Paket Manual` tanpa padding/radius; `Segarkan` terpotong |

- **Rekomendasi Perbaikan (1 baris di Tahap 1 sebelum approval preview):** Ubah [`src/index.css:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L6) menjadi:
  ```css
  @layer theme, base, legacy, components, utilities;
  ```
  Dengan urutan ini: Preflight (`@layer base`) tetap mereset default browser → CSS lama (`@layer legacy`) tetap menang atas Preflight untuk seluruh halaman belum termigrasi → utilitas Tailwind v4 (`@layer utilities`) tetap menang atas `@layer legacy` untuk seluruh komponen hasil rebuild. *(Catatan: perbarui juga assertion urutan layer di `tests/tahap1TailwindPreview.test.ts`.)*

---

### P1 — Bug Fungsional (Terreproduksi Live): Tombol `Escape` Menutup Sekaligus Dropdown Akun dan Drawer Mobile Konsumen

- **Lokasi:** [`src/components/layout/useConsumerShellState.ts:80-83`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/useConsumerShellState.ts#L80-L83) & [`src/components/layout/ConsumerSidebar.tsx:263-278`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerSidebar.tsx#L263-L278)
- **Konfirmasi Tester:** **TERKONFIRMASI LIVE (100%).**
- **Skenario & Hasil Aktual (`390×844`, `/chatbot`):**
  1. Buka drawer mobile (`PanelLeft`) → `drawerOpen: true`.
  2. Klik `Menu Akun` (`DropdownMenu` Radix) di dalam drawer → `drawerOpenBeforeEsc: true`, `menuOpenBeforeEsc: true`.
  3. Tekan `Escape` **1 kali** → **`drawerOpenAfter1Esc: false`, `menuOpenAfter1Esc: false`**.
- **Akar Masalah:** Listener global `window.addEventListener('keydown', ...)` hanya mengecualikan selector lama (`.cluv-sheet-overlay`, `.cluv-modal-overlay`, `.cluv-menu-content`), bukan selector Radix (`[role="menu"]`, `[data-radix-popper-content-wrapper]`, atau menyerahkan `Escape` sepenuhnya ke Radix `Sheet`).
- **Rekomendasi Perbaikan:** Cek `[role="menu"]` / `[data-radix-popper-content-wrapper]` / `[role="dialog"]`, atau hapus listener `window` Escape manual dan biarkan Radix `Sheet` + `DropdownMenu` mengelola LIFO Escape secara native.

---

### P2 — Temuan Cascade, Duplikasi & Tata Letak Mobile

| ID | Lokasi | Bukti Live / Code | Dampak & Rekomendasi |
| :--- | :--- | :--- | :--- |
| **P2-1** | [`src/styles/ui-components.css:342-345`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/ui-components.css#L342-L345) | Rule unlayered `.inline { display: inline-block; vertical-align: middle; }` terukur `display: "inline-block"` pada probe `<span class="inline">` di `/chatbot`, `/admin`, `/admin/users`, `/admin/products`, `/admin/transactions`. **Koreksi presisi atas catatan tester:** pada `/chatbot` `1440×900`, probe `<span class="hidden sm:inline">` tetap terukur **`"inline"`** karena selector Tailwind-nya `.sm\:inline`, bukan `.inline` — jadi hanya utility `.inline` polos yang ter-override saat ini. | Bungkus atau hapus `.inline` unlayered pada Tahap 2 (bersamaan audit file CSS unlayered lain di luar `index.css`: `chat-attachments.css`, `chat-artifacts.css`, `turnstile.css`, `public-layout.css`, `landing.css`, `scan-modals.css`, `admin-*.css`). |
| **P2-2** | [`ConsumerTopbar.tsx:100-125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerTopbar.tsx#L100-L125) & [`ChatWelcomeHero.tsx:48-50`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWelcomeHero.tsx#L48-L50) | **Konfirmasi live (`390×844` `/chatbot` idle):** DOM merender **2 `<h1>`** (`Halo, Pengguna` dan `Skinsistant AI` `display:none`); teks `"Halo, Pengguna"` muncul **2×** (`dupGreetingCount: 2`); dan header mobile **memotong** sapaan menjadi **`"Halo, Pengg..."`** karena padat dengan `[PanelLeft] [PU] [Halo, Pengg...] [Brain 0] [Zap 93 \| +] [+]`. | Jadikan hanya 1 `<h1>` kanonikal di DOM dan hilangkan duplikasi sapaan antara topbar dan hero (mis. tampilkan avatar + `"Skinsistant"` atau ringkas ikon `Memori` di mobile idle). |
| **P2-3** | [`ConsumerShell.tsx:183`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerShell.tsx#L183) & [`DashboardPage.tsx:63`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L63) | **Konfirmasi live (`390×844` `/dashboard`):** `mainPaddingBottom: "80px"` (`pb-20`) + `containerPaddingBottom: "96px"` (`pb-24`) = **`176px`** ruang kosong bawah vs `navHeight: 57px` (`~119px` berlebih, jelas terlihat di full-screenshot). | Hapus salah satu (`pb-6 lg:py-8` di `DashboardPage.tsx` karena `ConsumerShell` sudah menambahkan `pb-20 lg:pb-0`). |
| **P2-4** | [`AdminLayout.tsx:114-158`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx#L114-L158) | **Konfirmasi live (`390×844` `/admin`):** `headerH: 56px` + `mainMinH: 844px` = **`900px`** (`+56px` melebihi `vh: 844px`). | Ganti `min-h-dvh` pada `<main>` menjadi `min-h-0 flex-1` (atau `min-h-[calc(100dvh-3.5rem)] lg:min-h-dvh`). |

---

### P3 — Polish Minor, Aksesibilitas & Catatan Tahap 2

1. **Lonceng notifikasi hilang dari topbar (`ConsumerTopbar.tsx`):** `unreadCount` kini hanya terlihat lewat drawer mobile → dropdown akun (dikonfirmasi dari `consumerSidebarItems.tsx:32-41`).
2. **Kelas legacy di dropdown akun ([`consumerSidebarItems.tsx:34-39`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/consumerSidebarItems.tsx#L34-L39)):** Masih memakai `.cluv-consumer-menu-label-row` / `.cluv-badge.is-teal.is-sm` — migrasikan ke Tailwind / `Badge` di Tahap 2 (dan sementara ini ikut terdampak P0 saat ada notifikasi).
3. **Tidak ada `<h1>` terlihat di mobile `/dashboard`:** [`DashboardPage.tsx:64`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L64) menyembunyikan `<header className="hidden lg:block">` yang membungkus `<h1>`, sementara topbar memakai `<span>` ([`ConsumerTopbar.tsx:125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerTopbar.tsx#L125)).
4. **Lebar hero vs composer di desktop `/chatbot`:** [`ChatWelcomeHero.tsx:41`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWelcomeHero.tsx#L41) memakai `max-w-2xl` (`672px`), sedangkan composer memakai `max-w-3xl` (`768px`). Visual tetap seimbang, selaraskan jika ingin sejajar sempurna.
5. **Fold mobile `/chatbot` (`390×844`):** Chip prompt ke-4 terpotong sebagian di belakang composer tanpa *bottom fade cue*, dan placeholder composer membungkus jadi 2 baris (`"Tanyakan skincare atau lampirkan\nfoto kemasan..."`).
6. **Duplikasi tautan riwayat di kartu analitik:** [`DashboardAnalyticsCard.tsx:77,263`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/dashboard/DashboardAnalyticsCard.tsx#L77) menampilkan baik `Riwayat ↗` (kanan atas) maupun `Semua Riwayat >` (kanan bawah).
7. **Polish kecil `/admin` `1280×800`:** Teks `"1126\nms"` membungkus satuan `ms` ke baris baru pada kartu KPI ke-4 (pakai `toLocaleString('id-ID')` + `whitespace-nowrap`); kartu `Status Layanan` memiliki ruang kosong di bawah 5 pill karena sejajar dengan 7 baris `Akses Cepat` (opsi Tahap 2: baris vertikal 1 kolom).
8. **Warning lint tes:** [`tests/tahap1TailwindPreview.test.ts:164`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/tahap1TailwindPreview.test.ts#L164) memicu `eslint(no-constant-binary-expression)` pada ekspresi `false && 'bg-muted'`.

---

## 4. Matriks Verifikasi Live Browser (Ringkasan Metrik)

### A. Consumer (`user@skincluv.local`)

| Rute & Viewport | Status Visual / Cascade | Metrik Kunci |
| :--- | :--- | :--- |
| `/chatbot` `390×844` idle | **Lulus (dengan P2-2 & P3-5)** | `overflowX: 0`, `headerH: 56px`, `heroTop: 72px` (`clipped: false`), `navTop: 787px`, `navH: 57px`, `gapComposerToNav: 65.25px`, 5 tab (`Chat`, `Beranda`, `Scan` FAB, `Riwayat`, `Profil`), `p-5/rounded-2xl/gap-4/max-w-3xl` menang atas `@layer legacy` |
| `/chatbot` FAB → `ScanQuickPickerSheet` | **Lulus** | Terbuka dengan **Skin Assessment AI** (`/face-scan`) & **Analisis Komposisi Produk** (`/ingredient-scan`); tertutup bersih via `Escape` (`openAfterEsc: false`) |
| `/chatbot` Composer Focus/Blur | **Lulus** | `navVisibleOnFocus: false` → `navVisibleOnBlur: true` |
| `/chatbot` Mobile Drawer + Dropdown + `Escape` | **GAGAL (P1)** | `drawerOpenBeforeEsc: true, menuOpenBeforeEsc: true` → 1× `Escape` → `drawerOpenAfter1Esc: false, menuOpenAfter1Esc: false` |
| `/chatbot` `1280×800` & `1440×900` | **Lulus** | `overflowX: 0`, `asideW: 264px`, `heroMaxW: 672px`, `composerMaxW: 768px`, `bottomNavVisible: false`, collapse→focus `"Buka panel samping"`, expand→focus `"Sembunyikan panel samping"`, `smInlineProbe: "inline"` |
| `/dashboard` `390×844` | **Lulus (dengan P2-3 & P3-3)** | `overflowX: 0`, `scrollHeight: 1862px`, `mainPb: 80px` + `containerPb: 96px` = **`176px`** |
| `/dashboard` `1280×800` & `1440×900` | **Lulus** | `containerMaxW: 1024px` (`max-w-5xl`), `col8W: 616.66px` / `col4W: 296.33px` (`1280px`), `632px` / `304px` (`1440px`), `sideBySide: true`, `0` overlap, `pbMain: 0px`, `pbContainer: 32px` |
| `/face-scan`, `/profile`, `/ingredient-scan` (`390×844`) & `/` (`1280×800`) | **GAGAL (P0)** | Preflight `@layer base` menimpa `.cluv-btn`, `.cluv-card`, `.cluv-title-hero` di `@layer legacy` (`padding: 0px`, `borderWidth: 0px`, tombol `backgroundColor: transparent`) |

### B. Admin (`admin@skincluv.local`)

| Rute & Viewport | Status Visual / Cascade | Metrik Kunci |
| :--- | :--- | :--- |
| `/admin` `1024×768` | **Lulus** | `kpiCols: 336.5px 336.5px` (**2×2** `< 1280px`), `0` `"unconfigured"`, `0` `"Koin"` |
| `/admin` `1280×800` | **Lulus** | `Inter` font (`h1: 24px`), `asideW: 256px`, `kpiCols: 4 × 228px`, `secondGridCols: 2 × 468px`, `tabular-nums` aktif, `asideRoleBadge: "Super Admin"`, `headerRoleBadge: null` (`0` duplikasi), status Indonesia (`Aktif`, `Belum Diatur`), `overflowX: 0`, `scrollHeight: 800px` |
| `/admin` `1440×900` | **Lulus** | `kpiCols: 4 × 260px`, `mainMaxWidth: 1152px`, `overflowX: 0`, `scrollHeight: 900px` |
| `/admin` `390×844` + Mobile `Sheet` | **Lulus (dengan P2-4)** | `overflowX: 0`, `scrollHeight: 1662px`, `headerH: 56px`, `mainMinH: 844px` (`sum: 900px`), `asideDisplay: none`; drawer `Sheet` terbuka (`300×844`, 5 menu) & tertutup via `Escape` (`sheetOpenAfterEsc: false`) |
| `/admin/users`, `/admin/products`, `/admin/transactions` (`1280×800`) | **GAGAL (P0)** | Preflight `@layer base` menimpa `admin-responsive.css` di `@layer legacy` (`firstBtnPadding: 0px`, `firstBtnBg: transparent`, `firstBtnRadius: 0px`, header & sel tabel terpotong tanpa padding) |

*(Catatan: nilai `overflowX: -15` pada beberapa rute desktop ber-scrollbar vertikal menandakan `scrollWidth < innerWidth` — bukan horizontal overflow.)*

---

## 5. Checklist Perbaikan Wajib Sebelum Tahap 1 Disetujui (`APPROVED`)

1. **[P0]** Ubah urutan layer di [`src/index.css:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L6) menjadi `@layer theme, base, legacy, components, utilities;` dan verifikasi ulang `/` + `/face-scan` + `/ingredient-scan` + `/profile` + `/admin/users` + `/admin/products` + `/admin/transactions` **serta** ketiga halaman rebuilt (`/chatbot`, `/dashboard`, `/admin`).
2. **[P1]** Perbaiki listener `Escape` di [`useConsumerShellState.ts:80-83`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/useConsumerShellState.ts#L80-L83) agar `Escape` pada `DropdownMenu` di dalam drawer mobile hanya menutup menu teratas, bukan menutup drawer sekaligus.
3. **[P2 — Direkomendasikan sekalian di Tahap 1 sebelum approval preview]:**
   - Rapikan double bottom padding `/dashboard` mobile (`pb-20` + `pb-24` → salah satu saja).
   - Rapikan `min-h-dvh` `<main>` di `AdminLayout.tsx:158` (`min-h-0 flex-1`).
   - Rapikan duplikasi `<h1>` & sapaan terpotong `"Halo, Pengg..."` di mobile `/chatbot`.
4. **[Tahap 2]:** Bungkus/hapus rule unlayered `ui-components.css:342` (`.inline`) & seluruh CSS unlayered di luar `index.css`, plus item P3.


---

## 6. Re-Audit Batch 1.1 — Verifikasi Perbaikan P0 / P1 / P2 / P3 (2026-12-21)

- **Putusan Terbaru (*Verdict*):** **`APPROVED WITH MINOR NOTES`**
- **Batas Wewenang:** Audit-only; **0** berkas `src/`, `tests/`, atau `supabase/` diubah; **0** `git commit` / `git push`; **0** panggilan Gemini AI berbayar; seluruh tab headless browser ditutup (`tabs: []`).

### A. Static Gates, Urutan Layer & Allowlist
- `src/index.css:6`: **`@layer theme, base, legacy, components, utilities;`**
- Urutan emisi aktual pada `dist/assets/index-CmbDt9lW.css`:
  - `@layer properties` (`6470`) → `@layer theme` (`8838`) → **`@layer base` (`11252`)** → **`@layer legacy` (`15424`)** → `@layer components` (`257290`) → **`@layer utilities` (`257308`)**.
- `npm run lint`: **`0 errors`, `2 warnings`** (hanya 2 warning bawaan shadcn CVA `only-export-components` di `badge.tsx:34` dan `button.tsx:49`; warning tes `tests/tahap1TailwindPreview.test.ts:164` sudah hilang).
- `npm test`: **`20 passed (20)`, `188 passed (188)`** (`8.00s`).
- `git status --short`: allowlist bersih (penambahan modifikasi hanya `src/components/layout/useConsumerShellState.ts` beserta perbaikan P0–P3).
- Console / Network live: **`28` entri console (`0` error/warning)**, **`200` entri network (`0` HTTP `>= 400`)**, `tabs: []`.

### B. Verifikasi Empiris Live Browser (Sebelum vs Sesudah)

| Item Audit | Rute & Viewport | Pengukuran Batch 1.1 | Status |
| :--- | :--- | :--- | :--- |
| **P0 — Public `/`** | `/` (`1280×800`) | `h1.cluv-title-hero`: **`48px`, weight `800`, `Nunito`**; CTA `Buka Dashboard Saya`: `padding: "0px 28px"`, `bg: "rgb(31, 157, 151)"`, `radius: "9999px"`, `color: "rgb(255, 255, 255)"` | **LULUS** |
| **P0 — Consumer Unmigrated** | `/face-scan` (`390×844`) | `cluvBtnPadding: "0px 16px"`, `cluvCardPadding: "18px 16px"`, `cluvCardBorder: "1px"`, `overflowX: 0`; tombol teal `Analisis Sekarang` & dropzone kembali utuh | **LULUS** |
| **P0 — Consumer Unmigrated** | `/ingredient-scan` (`390×844`) | `cluvBtnPadding: "0px 16px"`, `cluvCardPadding: "18px 16px"`, `cluvCardBorder: "1px"`, `overflowX: 0` | **LULUS** |
| **P0 — Consumer Unmigrated** | `/profile` (`390×844`) | `cluvBtnPadding: "0px 16px"`, `cluvBtnRadius: "10px"`, `cluvCardPadding: "18px 16px"`, `cluvCardBorder: "1px"`, `overflowX: 0` | **LULUS** |
| **P0 — Admin Unmigrated** | `/admin/users` (`1280×800`) | `pageContainerPadding: "32px 40px 64px"`, `Segarkan` `padding: "0px 16px"`, `radius: "10px"`, `border: "1px"`, `thPadding: "12px 16px"`, `tdPadding: "14px 16px"`, `overflowX: -15` | **LULUS** |
| **P0 — Admin Unmigrated** | `/admin/products` (`1280×800`) | `pageContainerPadding: "32px 40px 64px"`, `Segarkan` `padding: "0px 16px"`, `radius: "10px"`, `border: "1px"`, `thPadding: "12px 16px"`, `tdPadding: "14px 16px"`, `+ Produk Baru` & tab `Produk`/`Bahan AI` utuh | **LULUS** |
| **P0 — Admin Unmigrated** | `/admin/transactions` (`1280×800`) | `pageContainerPadding: "32px 40px 64px"`, `Aktifkan Paket Manual` `padding: "0px 16px"`, `bg: "rgb(31, 157, 151)"`, `radius: "10px"`, `border: "1px"`, `thPadding: "12px 16px"`, `tdPadding: "14px 16px"` | **LULUS** |
| **P0 — Rebuilt Utilities Still Win** | `/chatbot` & `/admin` | Probe `p-5 rounded-2xl gap-4 max-w-3xl`: `padding: "20px"`, `borderRadius: "20px"`, `gap: "16px"`, `maxWidth: "768px"`; font `/chatbot` & `/dashboard`: `Plus Jakarta Sans`; font `/admin`: `Inter` | **LULUS** |
| **P1 — Capture-Phase Escape Guard** | `/chatbot` (`390×844`) | Sebelum: `drawerOpen: true, menuOpen: true` → **1× `Escape`**: **`menuOpenAfter1Esc: false, drawerOpenAfter1Esc: true`** → **2× `Escape`**: **`drawerOpenAfter2Esc: false`** | **LULUS** |
| **P2 — Topbar, `<h1>`, Hero Width** | `/chatbot` (`390×844`) | `h1Count: 1` (`"Halo, Pengguna"`), `haloCount: 1`, `topbarText: "PU \| Skinsistant \| 0 \| 93 \| +"` (tanpa `"Halo, Pengg..."`), `heroMaxW: "768px"` === `composerMaxW: "768px"` (`overflowX: 0`). *Minor note:* baris ke-2 chip #4 masih sedikit terintip di balik tepi atas composer (`chip4Bottom: 670.5` vs `composerTop: 652.75`, `17.75px`). | **LULUS (minor note)** |
| **P2 — Bottom Padding Mobile** | `/dashboard` (`390×844`) | `mainPaddingBottom: "80px"` (`pb-20`) + `containerPaddingBottom: "24px"` (`pb-6`) = **`104px`** (turun dari `176px`), `navHeight: 57px`, `overflowX: 0` | **LULUS** |
| **P2 — Single Riwayat Link** | `/dashboard` (`390×844`) | `riwayatLinks`: tepat **1** (`[{ text: "Semua Riwayat", href: "/scan-history" }]`) | **LULUS** |
| **P2 — Mobile Admin Height** | `/admin` (`390×844`) | `headerH: 56px`, **`mainMinHeight: "auto"`** (tidak lagi `844px` / `+56px` dead scroll), `mainH: 1606px`, `scrollHeight: 1662px`, `overflowX: 0` | **LULUS** |
| **P3 — Latency Non-Breaking Space** | `/admin` (`1280×800`) | `"Rata-rata respons 24 jam: 1.126\u00A0ms"` (`hasNbspMs: true`), tampil utuh `"1.126 ms"` dalam 1 baris tanpa pemisahan angka & satuan | **LULUS** |

### C. Catatan Minor Non-Blocker untuk Tahap 2
1. Pada mobile `390×844` `/chatbot`, chip #4 (`Cari referensi terbaru soal Niacinamide vs Azelaic Acid`) terintip `17.75px` di balik tepi atas composer (`chip4Bottom: 670.5` vs `composerTop: 652.75`) — opsional tambahkan *subtle fade* atau sedikit rapatkan margin atas hero di viewport pendek.
2. Rule unlayered [`src/styles/ui-components.css:342`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/ui-components.css#L342) (`.inline`) beserta CSS unlayered lain di luar `index.css` tetap dijadwalkan dibersihkan pada Tahap 2.
3. Item P3 sebelumnya tetap dicatat untuk Tahap 2: lonceng notifikasi di topbar mobile, kelas legacy `consumerSidebarItems.tsx:34-39`, `<h1>` terlihat di mobile `/dashboard`, dan penyeimbangan ruang kosong kartu `Status Layanan` di `/admin` `1280×800`.

Tahap 1 **siap ditampilkan untuk persetujuan visual pengguna** sebelum melanjutkan ke Tahap 2 (sesuai ADR 004).
