# Laporan `role-frontend` — Tahap 1 Preview-First Tailwind CSS v4 + `shadcn/ui`

- **Tanggal:** 2026-12-21
- **Branch:** `feat/tailwind-shadcn-rebuild`
- **Acuan:** ADR 004 (`docs/decisions.md`) — *Preview-First Foundation* tanpa menghapus `src/styles/cluv/` maupun halaman belum termigrasi.
- **Status Build:** Hijau (`npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` exit `0`).

## 1. Ringkasan Perubahan
### A. Governance & Fondasi
- [`docs/decisions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md): menambah **ADR 004** (Tailwind CSS `v4.3.5` + `shadcn/ui` `new-york` `v4.24.1`, Pola 1 Skinsistant-First Hub DNA `37de76d`, Desktop Claude/ChatGPT, Admin 5-menu, rencana Tahap 2, dan perlindungan Invarian 1–23).
- [`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md): menambah catatan *superseded by ADR 004* di bagian atas §5.5.
- [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md): menambah entri Tahap 1 di `[Unreleased]`.
- Paket terpasang tanpa `--force`: `tailwindcss@^4.3.5`, `@tailwindcss/vite@^4.3.5`, `clsx@^2.1.1`, `tailwind-merge@^3.7.3`, `class-variance-authority@^0.7.1`, `tw-animate-css@^1.5.0`.
- Konfigurasi: [`vite.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts) (`tailwindcss()` pertama di `plugins`), [`components.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/components.json), [`src/lib/utils.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/utils.ts), [`index.html`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/index.html) (`Plus Jakarta Sans` + `Nunito` + `Inter`), [`src/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css) (`184` baris, `< 200`), dan [`src/styles/admin-legacy-bridge.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-legacy-bridge.css).

### B. Primitif `shadcn/ui` (`src/components/ui/shadcn/`)
- `button.tsx` (`49L`), `card.tsx` (`62L`), `badge.tsx` (`34L`), `separator.tsx` (`26L`), `sheet.tsx` (`127L`, `useOverlayBackClose` LIFO + close `44×44px`), `dropdown-menu.tsx` (`85L`), `skeleton.tsx` (`8L`), `index.ts` (`34L`).

### C. 3 Permukaan Patokan (Pure Tailwind v4 + `shadcn/ui`)
1. **Consumer Shell + Skinsistant-First Hub (`/chatbot`)**:
   - `consumerShellContext.tsx` (`hideMobileBottomNav?`), `appLayoutNav.ts` (5-tab `Chat`, `Beranda`, `Scan` FAB, `Riwayat`, `Profil`), `ScanQuickPickerSheet.tsx` (`82L`), `ConsumerBottomNav.tsx` (`73L`), `ConsumerTopbar.tsx` (`165L`, DNA `37de76d` avatar ring + `"Halo, [FirstName]"` + kapsul AI Credits `+`), `ConsumerSidebar.tsx` (`282L`, `264px` persisten desktop + Radix `Sheet` mobile + `DropdownMenu` akun, tanpa double `useOverlayBackClose`), `OfflineStatusBanner.tsx` (`33L`), `ConsumerShell.tsx` (`211L`).
   - `ChatbotPage.tsx` (`296L`, terhubung `useDashboardData` non-blocking & `hideMobileBottomNav` saat `messages > 0 || isSending || isComposerFocused`), `ChatWelcomeHero.tsx` (`161L`, Mini Skin Card DNA `37de76d`), `ChatMessageList.tsx` (`287L`, `max-w-3xl`, sumber aman `toSafeExternalHref`, feedback, attachment), `ChatComposer.tsx` (`245L`, clearance dinamis Bottom Nav + disclaimer non-terapeutik Invarian 19), `ChatShellSlotElements.tsx` (`79L`, UU PDP Invarian 4).
2. **Ringkasan Kulit (`/dashboard`)**:
   - `DashboardPage.tsx` (`157L`, `import dashboard.css` dilepas tanpa menghapus file), `DashboardSkinHero.tsx` (`147L`), `DashboardAnalyticsCard.tsx` (`269L`, Radix Tabs Tren Invarian 9 & Komparasi MCID Invarian 14, `lg:col-span-8`), `DashboardProductCard.tsx` (`114L`, Invarian 13/19, `lg:col-span-4`), `DashboardRoutineStrip.tsx` (`133L`).
3. **Admin Desktop Clean Rebuild (`/admin`)**:
   - `AdminSubRouter.tsx` (`88L`, memuat `admin-legacy-bridge.css`), `AdminLayout.tsx` (`165L`, 5 menu inti, Radix `Sheet` mobile, `import admin-responsive.css` dilepas), `AdminKpiGrid.tsx` (`208L`), `AdminDashboardPage.tsx` (`219L`, tanpa duplikasi badge peran di header, label status bahasa Indonesia).

## 2. Verifikasi Teknis & Invarian
- **Line count:** Seluruh 32 berkas yang disentuh/dibuat `<= 300` baris (`src/index.css` = `184` baris `< 200`; terbesar: `ChatbotPage.tsx` `296L`).
- **Grep kebersihan:** `0` literal `#hex`/`rgba()` dan `0` anotasi `: any`/`as any` di seluruh berkas TSX baru/hasil rebuild.
- **Lint & Build:**
  - `npm run lint`: `0 errors`, `2 warnings` bawaan pola shadcn CVA (`only-export-components` di `badge.tsx` dan `button.tsx`).
  - `npm run build` (`tsc -b && vite build`): exit `0`, `2700 modules transformed`.
  - `npm run build:app`: exit `0`, `56` assets, **0 admin chunks** (`Admin chunks: []`).
  - `npm run build:admin`: exit `0`, `31` assets, **0 consumer chunks** (hanya `AdminDashboardPage-BoVpsfY1.js` yang mengandung substring `DashboardPage`).
- **Audit Cascade CSS (`dist/assets/index-BFfuTEcS.css`, `309.588` bytes):**
  - Urutan layer aktual: `@layer properties` (`6470`) → `@layer legacy` (`8838..250704`, **seluruh 241 KB `src/styles/cluv/index.css` beserta nested `@import`-nya terbungkus utuh**) → `@layer theme` (`250704`) → `@layer base` (`253118`) → `@layer components;` (`257290`) → `@layer utilities` (`257308`).
  - Unlayered `*,*::before,*::after { margin: 0; padding: 0; }` reset: **tidak ada (`false`)**.
  - `AdminSubRouter-C0yqQb8T.css` (`15.113` bytes): **100% di dalam `@layer legacy`**.
  - **Catatan Tahap 2 (non-blocker preview):** stylesheet lama yang diimpor langsung di luar `index.css` (`src/styles/ui-components.css`, `turnstile.css`, `chat-attachments.css`, dan CSS halaman belum termigrasi) masih unlayered. Khususnya `.inline{vertical-align:middle;display:inline-block}` pada `ui-components.css` berada di luar layer sehingga meng-override utilitas Tailwind `.inline` (`display: inline`) pada breakpoint responsif (`sm:inline`) — direkomendasikan dibungkus atau dibersihkan di Tahap 2.
- **Catatan Tes Lama:** `role-frontend` tidak mengubah berkas tes. Suite lama (`phaseBUnifiedShellAndDashboard.test.ts`, `skinsistantFirstAndCleanRoom.test.ts`, `phaseCAdminRebuild.test.ts`) yang masih meng-assert selector CSS `.cluv-*` pra-ADR 004 perlu diselaraskan oleh `role-tester` setelah persetujuan visual Tahap 1.

## 3. Batasan & Hal yang Tidak Diubah
- Tidak menyentuh `supabase/`, `src/hooks/` (kontrak RPC), `src/store/`, `src/types/`, `.env.local`, `supabase/.env.local`, `supabase/.branches/`.
- Tidak menghapus `src/styles/cluv/` maupun halaman belum termigrasi.
- Tidak menjalankan `git commit` / `git push` dan tidak mengelola proses dev server background.

## 4. Checklist Produksi Singkat
- [x] `npm run lint` 0 error
- [x] `npm run build && npm run build:app && npm run build:admin` exit 0
- [x] Isolasi chunk `build:app` (0 admin) & `build:admin` (0 consumer) terverifikasi
- [x] Cascade `@layer legacy` < `@layer utilities` terverifikasi di `dist/assets/*.css`
- [x] Seluruh file `<= 300L`, `src/index.css < 200L`, `0 any`, `0 #hex/rgba()` di TSX
- [x] Invarian 1–23 terjaga (UU PDP Invarian 4, MCID/non-repeat Invarian 9/14, label defensible Invarian 13, RBAC Invarian 16, copy non-terapeutik Invarian 19, kosakata kanonikal Invarian 23)

## 5. Remediation Batch 1.1 (Menutup Temuan Audit `role-inspektur` & `role-tester`)
- **P0 — `src/index.css:6` (`184L`):** Mengubah urutan deklarasi layer menjadi `@layer theme, base, legacy, components, utilities;`. Terverifikasi di `dist/assets/index-CmbDt9lW.css` (`310.109` bytes):
  - `@layer properties` (`6470`) → `@layer theme` (`8838`) → `@layer base` Preflight (`11252`) → **`@layer legacy` (`15424`, `.cluv-surface-app` `18007`)** → `@layer components;` (`257290`) → **`@layer utilities` (`257308`, `.p-4` `275191`)**.
  - `unlayered reset?: false`, `AdminSubRouter-C0yqQb8T.css` dimulai dengan `@layer legacy{...}`.
- **P1 — Escape Stacking Drawer + Radix `DropdownMenu` (`useConsumerShellState.ts` `205L`, `dropdown-menu.tsx` `86L`, `sheet.tsx` `129L`):** Menambahkan `data-slot="dropdown-menu-content"` serta `data-slot="sheet-content"` + `data-side={side}`, lalu memperbarui listener `Escape` ke *capture phase* dengan guard `event.defaultPrevented` serta pengecekan seluruh overlay Radix (`[role="menu"]`, `[data-slot="dropdown-menu-content"]`, `[data-radix-popper-content-wrapper]`, `[role="alertdialog"]`, `[data-slot="sheet-content"][data-side="bottom"|"right"]`) dan 3 selector legacy (`.cluv-sheet-overlay`, `.cluv-modal-overlay`, `.cluv-menu-content`).
- **P2 — Single `<h1>` & Unclipped Header Mobile `/chatbot` (`ConsumerTopbar.tsx` `165L`, `ChatWelcomeHero.tsx` `161L`):** Header mobile `/chatbot` idle menampilkan avatar ring ringkas (`aria-label="Halo, [FirstName]"`) + `<span>Skinsistant</span>` tanpa memotong sapaan; `ChatWelcomeHero` merender `<h1>Halo, {userName}</h1>` dengan lebar `max-w-3xl` (sejajar `ChatComposer` & `ChatMessageList`) dan padding bawah `pb-6` (mobile) agar chip ke-4 lega. Saat chat aktif, hanya `ConsumerTopbar` yang merender `<h1>` judul sesi.
- **P2 — Double Bottom Padding Mobile `/dashboard` (`DashboardPage.tsx` `157L`):** Mengubah `pb-24` menjadi `pb-6` (desktop tetap `lg:py-8`) karena `<main>` `ConsumerShell` sudah menerapkan `pb-20 lg:pb-0`.
- **P2 — Extra `+56px` Tinggi Mobile `/admin` (`AdminLayout.tsx` `165L`):** Shell luar menjadi `flex-col lg:flex-row min-h-dvh` dan `<main>` menjadi `min-w-0 flex-1 bg-muted/40 lg:min-h-dvh`.
- **P3 — Polish (`AdminKpiGrid.tsx` `208L`, `DashboardAnalyticsCard.tsx` `261L`):** Format angka `avgLatencyMs.toLocaleString('id-ID')` + non-breaking space `\u00A0ms` agar tidak patah baris; menghapus tautan `Riwayat` duplikat di header `DashboardAnalyticsCard` (tersisa `Semua Riwayat` di footer).
- **Verifikasi Ulang Batch 1.1:**
  - `npm run lint`: exit `0` (`0 errors`, `3 warnings`: 2 CVA bawaan + 1 di `tests/tahap1TailwindPreview.test.ts:164` tidak disentuh).
  - `npm run build && npm run build:app && npm run build:admin`: semua exit `0`; `build:app` `0` admin chunk (`[]`); `build:admin` `0` consumer chunk (hanya substring `AdminDashboardPage`).
  - Audit seluruh 10 berkas tersentuh: `<= 261L` (`src/index.css` `184L`), `0` `#hex`/`rgba()`, `0` `any`.
  - Tidak mengubah `tests/`, `supabase/`, atau `src/styles/ui-components.css`; tidak melakukan `git commit`/`git push`.

