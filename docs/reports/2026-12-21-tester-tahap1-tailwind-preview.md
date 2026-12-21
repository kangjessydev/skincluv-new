# Laporan `role-tester` — Verifikasi Independen Tahap 1 Tailwind CSS v4 + `shadcn/ui`

- **Tanggal:** 2026-12-21
- **Acuan:** ADR 004 (`docs/decisions.md`), laporan pembangun [`2026-12-21-frontend-tahap1-tailwind-preview.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-tahap1-tailwind-preview.md)
- **Batas Wewenang (*Clean-Room Trust Boundary*):** Hanya menyunting 3 berkas tes lama yang terdampak ADR 004, menambah 1 berkas tes baru (`tests/tahap1TailwindPreview.test.ts`), dan menulis laporan ini. **0 file produksi (`src/`, `supabase/`, `vite.config.ts`, `package.json`, `docs/decisions.md`) disentuh.**

## 1. Hasil Eksekusi `npm test` (Sebelum vs Sesudah)

| Tahap | Perintah | Test Files | Tests | Durasi | Exit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Baseline (sebelum penyelarasan tes ADR 004)** | `npm test` | `16 passed \| 3 failed (19)` | `161 passed \| 11 failed (172)` | `20.30s` | `1` |
| **Sesudah penyelarasan + suite baru Tahap 1** | `npm test` | **`20 passed (20)`** | **`185 passed (185)`** | `10.18s` | **`0`** |

Seluruh 11 kegagalan baseline berasal dari 3 berkas tes pra-ADR 004 yang masih meng-assert selector CSS `.cluv-*` atau aturan navigasi lama ADR 003:
- `tests/phaseBUnifiedShellAndDashboard.test.ts`: 6 gagal → **19/19 lulus**
- `tests/skinsistantFirstAndCleanRoom.test.ts`: 3 gagal → **14/14 lulus**
- `tests/phaseCAdminRebuild.test.ts`: 2 gagal → **11/11 lulus**
- `tests/tahap1TailwindPreview.test.ts` (baru): **13/13 lulus**

## 2. Alasan Pembaruan Assertion (Tanpa Melemahkan Keamanan/Invarian)

### A. [`tests/phaseBUnifiedShellAndDashboard.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseBUnifiedShellAndDashboard.test.ts)
1. **`shouldShowMobileBottomNav` truth table (`/chatbot` & prefix boundary):** ADR 004 Pola 1 menampilkan bottom nav pada `/chatbot` dan `/chatbot/:sessionId` saat idle (`isImmersive = false, hideFromSlot = false`), lalu menyembunyikannya saat `hideFromSlot = true` atau `isImmersive = true`. Seluruh 10 subpage (`/profile/skin`, `/checkout`, dll.) tetap wajib `false` pada semua kombinasi.
2. **Wiring `ConsumerBottomNav`, `ConsumerShell`, `ChatbotPage`:** Diperbarui ke kontrak 3 argumen `shouldShowMobileBottomNav(pathname, isImmersive, hideFromSlot)` dan `shouldHideBottomNav = chat.messages.length > 0 || isSending || isComposerFocused`. Guard `isImmersive` pada `FaceScanPage` dan `IngredientScanPage` dipertahankan utuh.
3. **Topbar `<h1>` & split context:** Mengganti selector `.cluv-consumer-topbar-title` dengan assertion Tailwind/struktural (`<h1>` khusus rute chat dengan `hidden lg:block`, `<span>` pada rute non-chat), serta menambahkan cek `prev.hideMobileBottomNav === next.hideMobileBottomNav`.
4. **`DashboardAnalyticsCard` Tabs:** Mengganti `<Tabs variant="segmented" fullWidth>` dengan `@radix-ui/react-tabs` (`TabsPrimitive.Root`, `TabsPrimitive.List`, `grid w-full grid-cols-2`). Seluruh assertion Invarian 9 (`uniquePointCount >= 3`, `non-duplikat`), Invarian 14 (`evaluateComparisonSummary`, `faceTrend.length >= 2`, `bukan pengganti konsultasi dokter`), `Formula Sesuai`, dan `missions.slice(0, 3)` tetap utuh.
5. **Allowlist inline style dinamis `DashboardAnalyticsCard`:** Menambahkan `style={{ height: \`${h}%\` }}` (skeleton loading bar dinamis) di samping `style={{ height: \`${scoreVal}%\` }}`. Nol inline style statis, nol `#hex`/`rgba()`, nol `any`, `<= 300L`, dan Invarian 19 tetap dikunci penuh.

### B. [`tests/skinsistantFirstAndCleanRoom.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts)
1. **`mobileBottomNavItems` Center FAB:** Diperbarui sesuai ADR 004 ke 5 tab `Chat`, `Beranda`, `Scan` (`/face-scan`, `isCenterFab: true`), `Riwayat`, `Profil`.
2. **`ConsumerTopbar`:** Mengganti cek selector lama `cluv-consumer-bell-btn` / `is-desktop-only` dengan cek link kapsul AI Credits (`to="/paket"` + `aria-label`). Catatan penghapusan lonceng notifikasi dicatat pada §4.
3. **`ConsumerSidebar` mobile drawer & dropdown:** Mengganti assertion manual drawer/backdrop/focus-trap lama (`cluv-consumer-sidebar-backdrop`, `closeDrawerBtnRef`, `FOCUSABLE_SELECTOR`) dengan kontrak Radix `<Sheet side="left">` + `<SheetTitle className="sr-only">` dan `<DropdownMenu>` + `accountItems.map`. Label kanonikal `Paket Akses`, ikon `Crown`/`Lock`, dan daftar lengkap 11 rute terjangkau (memasukkan pola `{ to: '/paket', ... }`) tetap dikunci.
4. **`ChatComposer` ikon `ShieldAlert`:** Dilonggarkan hanya dari `size={12}` literal ke pencocokan atribut `aria-hidden="true"` (Tailwind `className="h-3 w-3 shrink-0"`).
5. **`ChatWelcomeHero`:** Mengganti `onNavigate('/dashboard')` dengan `onNavigate('/ingredient-scan')` (sesuai Mini Skin Card DNA `37de76d`), dan menghitung `<button>` native (dengan cek wajib `type="button"`) + `<Button>` shadcn (dengan cek default `type = 'button'` di `src/components/ui/shadcn/button.tsx`).

### C. [`tests/phaseCAdminRebuild.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseCAdminRebuild.test.ts)
1. **`AdminLayout.tsx` mobile drawer:** Mengganti cek handler manual (`e.key === 'Escape'`, `admin-sidebar-backdrop open`, `role`/`aria-modal` manual) dengan kontrak Radix `<Sheet>` (`isOpen={isMobileOpen}`, `onBackClose={closeDrawer}`, `<SheetTitle className="sr-only">`) dan memastikan `src/components/ui/shadcn/sheet.tsx` memanggil `useOverlayBackClose`. Nol `<div onClick>`, `<= 300L`, `0 any`, `0 unconfigured`, `0 jargon`, `0 Koin` tetap utuh.
2. **Batch C.1 P2-04 (`AdminKpiGrid`):** Mengganti regex `'is-alert'` dengan verifikasi `healthSummary.downCount > 0 ? 'alert'` **dan** pemetaan `card.metaTone === 'alert' ? 'font-medium text-destructive'`.

## 3. Cakupan Suite Baru [`tests/tahap1TailwindPreview.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/tahap1TailwindPreview.test.ts) (13 Tes)
- **Fondasi Tailwind v4 + shadcn/ui (5 tes):**
  - `vite.config.ts` mendaftarkan `tailwindcss()` dari `@tailwindcss/vite`.
  - `src/index.css` `< 200L` (`184L`), urutan `@layer legacy, theme, base, components, utilities;` sebelum `@import "tailwindcss";`, `./styles/cluv/index.css` terbungkus `layer(legacy)`, dan `0` unlayered `*, *::before, *::after { margin: 0; padding: 0; }`.
  - `src/lib/utils.ts` mengekspor `cn()` (`clsx` + `tailwind-merge`) dengan pengujian konflik fungsional (`cn('px-2', 'px-4') === 'px-4'`, `p-4`+`px-2`, `text-sm font-bold`+`text-lg`, kondisional/null/undefined/array/object/kosong).
  - `src/components/ui/shadcn/` mengekspor `Button`, `Card`, `Badge`, `Separator`, `Sheet`, `DropdownMenu`, `Skeleton` dengan `0` `#hex`/`rgba()`, `0` `any`, dan `<= 300L`.
  - `src/styles/admin-legacy-bridge.css` membungkus `admin-responsive.css` dalam `layer(legacy)` dan diimpor oleh `src/routes/AdminSubRouter.tsx`.
- **Pola 1 Skinsistant-First Hub (5 tes):**
  - Truth table langsung `shouldShowMobileBottomNav` (`/chatbot` idle `true`, active/immersive `false`, subpages selalu `false`, `/dashboard`/`/scan-history`/`/profile` `true` saat idle).
  - `mobileBottomNavItems` tepat 5 item (`Chat`, `Beranda`, `Scan` Center FAB, `Riwayat`, `Profil`).
  - `ConsumerBottomNav` → `ScanQuickPickerSheet` dengan opsi `/face-scan` dan `/ingredient-scan`.
  - `ChatWelcomeHero` Mini Skin Card DNA `37de76d` (`ScoreRing` saat sudah scan, empty state saat belum) + `SUGGESTION_CHIPS` bebas istilah terlarang Invarian 19.
  - `ChatbotPage` mengoper `hideMobileBottomNav` dinamis, consent UU PDP (`ChatConsentBanner`), dan disclaimer Invarian 19 (`ChatComposer`).
- **Admin shadcn Rebuild (2 tes):**
  - `AdminLayout.tsx`, `AdminDashboardPage.tsx`, `AdminKpiGrid.tsx` bebas `#hex`/`rgba()` dan `unconfigured`, tanpa duplikasi badge peran di `<header>` `AdminDashboardPage`, dan memakai Radix `Sheet` (nol `<div onClick>` backdrop).
  - Matriks RBAC fungsional `getAdminPermissions` untuk 5 kombinasi peran (`super_admin`, `support_agent` + `isAdmin: true`, `business_lead`, `tech_lead`, `clinical_reviewer`).
- **Motion, Type, Size & Token Hygiene (1 tes):**
  - Audit seluruh **31** berkas `.ts`/`.tsx` Tahap 1: `<= 300L` (terbesar: `ChatbotPage.tsx` `296L`), `0 any`, `0 #hex/rgba()`, `0 raw import { motion }`, `0 domMax`, `0 layoutId`.

## 4. Temuan Bug & Catatan Polish untuk `role-frontend` (Tidak Diubah oleh `role-tester`)

| Severity | Lokasi | Temuan Konkret |
| :--- | :--- | :--- |
| **P1 (Bug Fungsional)** | [`useConsumerShellState.ts:80-83`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/useConsumerShellState.ts#L80-L83) | Listener global `Escape` masih memeriksa selector lama `.cluv-sheet-overlay`, `.cluv-modal-overlay`, `.cluv-menu-content`. Karena `ConsumerSidebar` dan `ScanQuickPickerSheet` sekarang memakai **Radix `Sheet` / `DropdownMenu`** (tanpa class `.cluv-*` tersebut), menekan `Escape` saat menu akun `DropdownMenu` terbuka di dalam drawer mobile berisiko ikut menutup seluruh drawer mobile sekaligus (bukan hanya menu teratas). Disarankan mengecek selector Radix (`[role="menu"]`, `[data-radix-popper-content-wrapper]`, atau menyerahkan `Escape` sepenuhnya ke Radix `Sheet`). |
| **P2 (CSS Cascade — sudah tercatat pembangun)** | [`ui-components.css:342-345`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/ui-components.css#L342-L345) | Rule unlayered `.inline { display: inline-block; vertical-align: middle; }` menimpa utilitas Tailwind `.inline` (`display: inline`) pada breakpoint responsif seperti `sm:inline` di `ChatTopbarActions`. Direkomendasikan dibungkus `layer(legacy)` atau dihapus di Tahap 2. |
| **P2 (UX / Duplikasi Mobile)** | [`ConsumerTopbar.tsx:100-125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerTopbar.tsx#L100-L125) & [`ChatWelcomeHero.tsx:48-50`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWelcomeHero.tsx#L48-L50) | (1) Saat `/chatbot` idle, DOM merender **2 elemen `<h1>`** (`lg:hidden` `"Halo, {firstName}"` dan `hidden lg:block` `{titleText}`), meski hanya 1 yang tampil per breakpoint. (2) Di layar mobile `/chatbot` idle, sapaan `"Halo, [FirstName]"` tampil ganda (di topbar **dan** di `ChatWelcomeHero`). |
| **P2 (UX Padding Ganda)** | [`ConsumerShell.tsx:183`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerShell.tsx#L183) & [`DashboardPage.tsx:63`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L63) | Saat bottom nav tampil di mobile `/dashboard`, `<main>` menambahkan `pb-20` (`80px`) **dan** `DashboardPage` menambahkan `pb-24` (`96px`), menghasilkan total `176px` ruang kosong di bawah kartu terakhir. |
| **P2 (UX Tinggi Mobile Admin)** | [`AdminLayout.tsx:114-158`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx#L114-L158) | `<main className="min-h-dvh ...">` berada di bawah `<header className="... h-14 lg:hidden">` di dalam wrapper `min-h-dvh`, membuat tinggi minimum mobile `100dvh + 56px` (scroll vertikal ekstra pada halaman pendek). |
| **P3 (Aksesibilitas / Regresi Minor UX)** | [`ConsumerTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerTopbar.tsx), [`consumerSidebarItems.tsx:34-39`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/consumerSidebarItems.tsx#L34-L39), [`DashboardPage.tsx:64`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L64) | (1) Tombol lonceng notifikasi di topbar dihapus; badge `unreadCount` kini hanya terlihat bila pengguna membuka drawer mobile → dropdown menu akun. (2) `consumerSidebarItems.tsx` masih memakai kelas legacy `.cluv-consumer-menu-label-row` / `.cluv-badge.is-teal.is-sm` (masih bekerja lewat `@layer legacy`, cocok dibersihkan di Tahap 2). (3) Di mobile `/dashboard`, `<h1 className="hidden lg:block">` tersembunyi dan topbar memakai `<span>`, sehingga tidak ada `<h1>` aktif pada viewport `< lg`. |

## 5. Diff Allowlist Check (`git status --short tests/`)
- `M tests/phaseBUnifiedShellAndDashboard.test.ts` (`+47/-18`)
- `M tests/phaseCAdminRebuild.test.ts` (`+10/-8`)
- `M tests/skinsistantFirstAndCleanRoom.test.ts` (`+33/-30`)
- `?? tests/tahap1TailwindPreview.test.ts` (file tes baru)
- `?? docs/reports/2026-12-21-tester-tahap1-tailwind-preview.md` (laporan ini)
- Tidak ada berkas produksi yang dimodifikasi, tidak ada `git commit` / `git push` dijalankan.

## 6. Verifikasi Remediation Batch 1.1

### A. Hasil Eksekusi
| Perintah | Hasil | Durasi | Exit |
| :--- | :--- | :--- | :--- |
| `npx oxlint tests/tahap1TailwindPreview.test.ts` | **`0 warnings and 0 errors`** (peringatan baris `164` `no-constant-binary-expression` diperbaiki) | `17ms` | **`0`** |
| `npm test` (sebelum update line `292` `skinsistantFirstAndCleanRoom.test.ts`) | `19 passed \| 1 failed (20)` files, `187 passed \| 1 failed (188)` tests | `9.15s` | `1` |
| **`npm test` (final)** | **`20 passed (20)` files, `188 passed (188)` tests** | **`8.24s`** | **`0`** |

### B. Pembaruan Tes Batch 1.1
- [`tests/tahap1TailwindPreview.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/tahap1TailwindPreview.test.ts) (**16/16 lulus**, `+3` regression guards baru):
  - Mengubah assertion urutan layer `src/index.css` menjadi `@layer theme, base, legacy, components, utilities;` beserta komentar rasional (`legacy` di atas Tailwind Preflight `base` agar halaman belum termigrasi tetap aman, di bawah `components`/`utilities` agar Tailwind selalu menang pada permukaan hasil rebuild).
  - Memperbaiki warning `oxlint` `eslint(no-constant-binary-expression)` pada baris `164` dengan variabel `const isMuted = false`.
  - Menambah regression guard `useConsumerShellState.ts` (`event.key !== 'Escape' || event.defaultPrevented`, `[role="menu"]`, `[data-slot="dropdown-menu-content"]`, `[data-radix-popper-content-wrapper]`, `[role="alertdialog"]`, `[data-slot="sheet-content"][data-side="bottom"|"right"]`, dan 3 selector legacy `.cluv-*`), `dropdown-menu.tsx` (`data-slot="dropdown-menu-content"`), dan `sheet.tsx` (`data-slot="sheet-content"` + `data-side={side}`).
  - Menambah regression guard `DashboardPage.tsx` (tidak ada `pb-24`, memakai `pb-6` di dalam `<main>` `pb-20 lg:pb-0` `ConsumerShell`) dan `AdminLayout.tsx` (`flex min-h-dvh w-full flex-col ... lg:flex-row`, `<main>` memakai `lg:min-h-dvh` tanpa `min-h-dvh` mobile).
  - Menambah regression guard `ChatWelcomeHero.tsx` (`max-w-3xl` sejajar `ChatComposer`, `<h1>Halo, {userName}</h1>`), `ConsumerTopbar.tsx` (hanya `1` `<h1>` untuk `isChatRoute && !isChatIdle`, tidak ada `<h1>` sapaan `"Halo, ..."`, avatar ring memakai `aria-label`), dan `AdminKpiGrid.tsx` (`\u00A0ms`).
- [`tests/phaseBUnifiedShellAndDashboard.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseBUnifiedShellAndDashboard.test.ts) (**19/19 lulus**, total diff `+48/-18`): diselaraskan ke `isChatRoute && !isChatIdle` dengan assertion tepat `1` `<h1>` di `ConsumerTopbar.tsx`.
- [`tests/skinsistantFirstAndCleanRoom.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts) (**14/14 lulus**, total diff `+34/-31`): memperbarui guard `event.key === 'Escape'` ke bentuk yang lebih kuat `if (event.key !== 'Escape' || event.defaultPrevented) return`.
- [`tests/phaseCAdminRebuild.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseCAdminRebuild.test.ts) (**11/11 lulus**, total diff `+10/-8`, tidak ada edit tambahan pada Batch 1.1).

### C. Status Temuan §4 Pasca Batch 1.1
- **Ditutup & Terkunci Tes:** P1 Escape stacking (`useConsumerShellState.ts`, `dropdown-menu.tsx`, `sheet.tsx`), P2 duplicate DOM `<h1>` & mobile greeting `/chatbot` (`ConsumerTopbar.tsx`, `ChatWelcomeHero.tsx`), P2 double bottom padding `/dashboard` (`DashboardPage.tsx`), P2 extra `+56px` mobile `/admin` (`AdminLayout.tsx`), serta P3 `\u00A0ms` (`AdminKpiGrid.tsx`).
- **Tersisa untuk Tahap 2 (non-blocker preview):** unlayered `.inline` di `src/styles/ui-components.css:342-345`, lonceng notifikasi topbar & kelas legacy di `consumerSidebarItems.tsx:34-39`, serta `<h1>` mobile `/dashboard`.
- **Trust Boundary:** 0 file produksi disentuh; hanya `tests/` dan laporan ini.
