# Laporan Fase B — Unified Mobile-First Consumer Shell, Clean Dashboard & Primitive Migrations

- **Peran:** `role-frontend`
- **Tanggal:** 2026-12-20
- **Handoff:** [`2026-12-20-asisten-to-frontend-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-frontend-phase-b-unified-shell-dashboard.md)
- **Acuan Arsitektur:** ADR 003 ([`docs/decisions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md)), Invarian 1–23 ([`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md))
- **Status Build & Lint:** `oxlint` `0` warning/`0` error · `npm run build` exit `0` · `npm run build:app` exit `0` · `npm run build:admin` exit `0`

---

## 1. Ringkasan Eksekusi 4 Batch

### Batch B1 — 1 Unified Mobile-First Consumer Shell (`ConsumerShell`)
- Menyatukan seluruh 17 rute konsumen terautentikasi (plus alias param `:sessionId` & `:reference`) di [`src/routes/ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx) ke dalam satu `<ConsumerShell />`.
- Komponen baru (semua `<= 300L`, `0` `any`, `0` `#hex`/`rgba()`):
  - [`consumerShellContext.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/consumerShellContext.tsx) (`77L`): split context `ConsumerShellContext` + `ConsumerTopbarSlotContext` dengan perbandingan properti individual di `useConsumerShellSlot` agar tidak memicu infinite re-render loop.
  - [`useConsumerShellState.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/useConsumerShellState.ts) (`198L`): single-source `sessions` (fetch 1× per `userId`), `useOverlayBackClose` LIFO untuk mobile drawer, guard Escape (`.cluv-sheet-overlay`, `.cluv-modal-overlay`, `.cluv-menu-content`), focus handoff expand/collapse desktop (`rAF` + fallback `setTimeout(220)`), dan delete session cascade terpusat.
  - [`consumerSidebarItems.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/consumerSidebarItems.tsx) (`97L`): builder item `<DropdownMenu side="top" />` (`Profil Saya`, `Notifikasi` + unread badge, `Riwayat Tagihan`, `Pusat Privasi UU PDP`, `Bantuan & FAQ`, `Admin Control Center` bila staf via `getAdminPortalHref()`, separator, `Keluar Akun`).
  - [`ConsumerSidebar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerSidebar.tsx) (`271L`): desktop rail kiri persisten collapsible **`264px`** & mobile off-canvas drawer (`role="dialog"`, `aria-modal="true"`, `inert`, Tab focus trap).
  - [`ConsumerTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerTopbar.tsx) (`146L`): topbar tunggal **`56px`** (single `<h1>` di `/chatbot`, `<span>` pada rute ber-`<PageHeader />`, tombol back subpage mobile, trigger drawer pada layar utama, bell notifikasi, kapsul Credits).
  - [`ConsumerBottomNav.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerBottomNav.tsx) (`63L`): navigasi bawah 5-tab ramah jempol (ADR 003) memakai pure helper `shouldShowMobileBottomNav(pathname, isImmersive)` yang diekspor dari [`appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts) (`114L`).
  - [`OfflineStatusBanner.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/OfflineStatusBanner.tsx) (`32L`): banner offline non-destruktif (`role="status"`, `aria-live="polite"`).
  - [`ConsumerShell.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ConsumerShell.tsx) (`177L`): merakit shell tunggal + `<ChatConfirmSheet />` untuk hapus sesi dari sidebar di semua rute konsumen.
  - [`src/styles/cluv/app/consumer-shell.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/consumer-shell.css): pure `var(--cluv-*)` tokens, tanpa `visibility` transition saat open agar focus handoff selalu berhasil.
- [`useChatbotSession.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotSession.ts) (`197L`) kini memakai `useConsumerShell()` (single-source session list, tanpa double-fetch & tanpa listener Escape manual `ChatMemoryModal`), dan [`ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx) (`297L`) menyuntikkan slot via [`ChatShellSlotElements.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatShellSlotElements.tsx) (`84L`) dengan `isImmersive: true`.

### Batch B2 — Rombakan `/dashboard` (*Ringkasan Kulit*)
- Kontrak RPC [`src/hooks/useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts) **tidak diubah** (`AGENTS.md §5.2`).
- Export `getEnvironmentalWeather` di [`src/utils/dashboardHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/dashboardHelpers.ts) dipertahankan dengan anotasi `@deprecated` (tidak dipanggil di UI).
- Menghilangkan banner APK beku, bubble cuaca palsu, & grid 8-ikon super-app; mengganti dengan:
  - [`DashboardSkinHero.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/dashboard/DashboardSkinHero.tsx) (`140L`)
  - [`DashboardAnalyticsCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/dashboard/DashboardAnalyticsCard.tsx) (`205L`): `<Tabs variant="segmented" fullWidth />` — `Grafik Tren` (Invarian 9 `>= 3` non-repeat) & `Komparasi MCID` (Invarian 14 `< 5 pt` / `< 7 hari` + disclaimer non-diagnostik).
  - [`DashboardProductCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/dashboard/DashboardProductCard.tsx) (`99L`): label defensible *"Formula Sesuai"* (Invarian 13).
  - [`DashboardRoutineStrip.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/dashboard/DashboardRoutineStrip.tsx) (`105L`): fokus sirkadian WIB + maks 3 baris misi nyata dari DB.
  - [`DashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx) (`133L`) + [`src/styles/cluv/app/dashboard.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/dashboard.css) (pure `var(--cluv-*)`).

### Batch B3 — Fix Bug P1/P2 & Adopsi Primitif Fase A
- [`ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx) & [`src/styles/cluv/components/chat.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat.css): guard `scrollIntoView` hanya saat pesan/streaming aktif + pemadatan padding `.cluv-chat-welcome`/`.cluv-chat-quick-grid` pada `<= 640px`.
- [`FaceUploadStage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceUploadStage.tsx): koreksi klaim UU PDP (*"disimpan terenkripsi dan dapat dihapus kapan saja di Pusat Privasi"*) + ejaan *"Analisis Sekarang"*.
- [`IngredientUploadStage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientUploadStage.tsx): ejaan *"Analisis Sekarang"*.
- [`CoinConfirmModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/CoinConfirmModal.tsx) (`148L`): `<Modal size="sm" />` + native `<button type="button">`, merapikan `transition: all` di [`scan-modals.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/scan-modals.css).
- [`ChatMemoryModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatMemoryModal.tsx) (`192L`): `<Modal size="lg" />`.
- [`ChatConfirmSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatConfirmSheet.tsx) (`58L`): `<BottomSheet expandable={false} footer={...} />`.
- [`PrivacyConfirmSheets.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacyConfirmSheets.tsx) (`121L`): `<ConfirmDialog variant="danger" | "warning" />` dengan controlled `confirmationInput`, validasi email case-insensitive, dan anti-bypass string kosong.
- [`NotificationsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx) (`141L`): `<button type="button">` (bukan `<div role="button">`) + `<PageHeader hideTitleOnMobile />`.
- [`ScanHistoryFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/ScanHistoryFilterBar.tsx) (`280L`): `<Tabs variant="segmented" fullWidth />`.
- [`PageHeader.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/PageHeader.tsx) (`69L`): tambah `hideTitleOnMobile` + `.is-title-only` agar tidak meninggalkan margin kosong di mobile.
- Pasang `<PageHeader hideTitleOnMobile />` pada: `DashboardPage`, `FaceScanPage` (+ `isImmersive: flow.stage === 'scanning'`), `IngredientScanPage` (+ `isImmersive: flow.stage === 'scanning'`), `ScanHistoryPage`, `MissionsPage`, `AppPricingPage`, `ProfilePage`, `ProfileSkinPage`, `ProfileBillingPage`, `PrivacyCenterPage`, `NotificationsPage`, `TransactionHistoryPage`, `CoinHistoryPage`, `CheckoutOrderReview`, `CheckoutInvoiceDetail`, `AppFaqPage`.

### Batch B4 — Cleanup Legacy & Sinkronisasi Docs
- Dihapus `14` berkas legacy (`0` impor aktif terverifikasi grep): `AppLayout.tsx`, `AppTopbar.tsx`, `ChatWorkspaceLayout.tsx`, `ChatWorkspaceSidebar.tsx`, `ChatWorkspaceTopbar.tsx`, `DashboardDesktopHero.tsx`, `DashboardMobileHero.tsx`, `DailyMissionsCard.tsx`, `CircadianCoachCard.tsx`, `ServiceMenuSheet.tsx`, `SkinTrendCard.tsx`, `SkinComparisonCard.tsx`, `DashboardBanners.tsx`, dan `src/styles/cluv/app/chat-shell.css`.
- `src/styles/cluv/app/shell.css` **dipertahankan** untuk `.cluv-credit-capsule`, `.cluv-notif-*`, dan `.cluv-mobile-bottom-bar*`.
- [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md) & [`docs/project-map.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-map.md) diperbarui.

---

## 2. Ukuran Bundle Exact Gzip & Delta vs Fase A (`e7986d0`)

### `build:app` (Consumer Build)
| Chunk / Metrik | Baseline Fase A (`e7986d0`) | Setelah Fase B | Delta |
|---|---:|---:|---:|
| `index-*.js` | `115.50 kB` (gzip: `42.08 kB`) | `115.50 kB` (gzip: `42.07 kB`) | `-0.01 kB gz` |
| `vendor-*.js` | `231.40 kB` (gzip: `74.61 kB`) | `231.40 kB` (gzip: `74.61 kB`) | `0.00 kB gz` |
| `ui-*.js` | `67.29 kB` (gzip: `22.20 kB`) | `130.00 kB` (gzip: `42.54 kB`) | `+20.34 kB gz` *(primitif Radix + Motion aktif dipakai shell & halaman utama)* |
| `ConsumerSubRouter-*.js` | `115.55 kB` (gzip: `29.80 kB`) | `103.61 kB` (gzip: `28.74 kB`) | **`-1.06 kB gz`** *(-11.94 kB raw)* |
| `index-*.css` | `246.12 kB` (gzip: `36.30 kB`) | `249.39 kB` (gzip: `36.49 kB`) | `+0.19 kB gz` |
| PWA precache | `66 entries (1703.37 KiB)` | `65 entries (1723.58 KiB)` | `-1 entry / +20.21 KiB` |

*(Chunk rute lazy lain: `ChatbotPage` `54.63 kB / gzip: 15.94 kB`, `IngredientScanPage` `38.49 kB / gzip: 9.91 kB`, `FaceScanPage` `29.67 kB / gzip: 8.19 kB`, `ConsumerSubRouter.css` `32.27 kB / gzip: 6.43 kB`, `ChatbotPage.css` `10.13 kB / gzip: 2.15 kB`.)*

### `build:admin` (Isolated Admin Build)
| Chunk / Metrik | Baseline Fase A (`e7986d0`) | Setelah Fase B | Delta |
|---|---:|---:|---:|
| `index-*.js` | `113.50 kB` (gzip: `41.34 kB`) | `113.50 kB` (gzip: `41.34 kB`) | `0.00 kB gz` |
| `vendor-*.js` | `220.98 kB` (gzip: `70.92 kB`) | `220.98 kB` (gzip: `70.92 kB`) | `0.00 kB gz` |
| `ui-*.js` | `3.63 kB` (gzip: `1.31 kB`) | `3.63 kB` (gzip: `1.31 kB`) | `0.00 kB gz` |
| `AdminSubRouter-*.js` | `8.26 kB` (gzip: `2.41 kB`) | `8.26 kB` (gzip: `2.41 kB`) | `0.00 kB gz` |

---

## 3. Verifikasi & Bukti Audit Statis
- `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors. Finished in 91ms on 415 files with 104 rules`.
- `npm run build` (`tsc -b && vite build`): exit `0` (`2749 modules transformed`).
- `npm run build:app`: exit `0` (`precache 65 entries (1723.58 KiB)`).
- `npm run build:admin`: exit `0` (`2595 modules transformed`, `0` chunk konsumen bocor).
- Audit grep statis:
  - `0` literal `#hex` / `rgba()` di kode rule `consumer-shell.css` & `dashboard.css` (hanya teks komentar header).
  - `0` `transition: all` di kode rule `src/styles/cluv/` & `src/styles/scan-modals.css`.
  - `0` raw `import { motion }` atau `layoutId=` di `src/`.
  - `0` `any` di seluruh berkas baru/edit `.ts`/`.tsx`.
  - `0` `"Analisa Sekarang"` di `src/`.
  - `0` `<div role="button">` di `NotificationsPage.tsx` & `CoinConfirmModal.tsx`.
  - `0` istilah medis tereservasi (Invarian 19) di `src/components/dashboard/`, `src/components/layout/Consumer*`, `DashboardPage.tsx`, `FaceUploadStage.tsx`.
  - Seluruh 43 berkas `.ts`/`.tsx` baru/edit `<= 300L` (maksimum `297L` pada `ChatbotPage.tsx`, `271L` pada `ConsumerSidebar.tsx`, `177L` pada `ConsumerShell.tsx`, `133L` pada `DashboardPage.tsx`).

---

## 4. Batas Verifikasi & Catatan untuk Tahap Berikutnya
- **Belum dijalankan di sesi ini:** `vitest` (menunggu `role-tester` memperbarui `tests/skinsistantFirstAndCleanRoom.test.ts` & menambah uji unit `shouldShowMobileBottomNav` pada tiket handoff `2026-12-20-asisten-to-tester-phase-b-unified-shell-dashboard.md`) dan audit visual browser / end-to-end oleh `role-inspektur` (`2026-12-20-asisten-to-inspektur-phase-b-unified-shell-dashboard.md`).
- **Tidak disentuh:** `src/pages/admin/`, `AdminSubRouter.tsx`, `adminNavConfig.ts` (Fase C), `supabase/`, `tests/`, `package.json`, kontrak RPC `useDashboardData.ts`, dan item komersial Hold Fase P2.
- **Tidak dijalankan:** `git commit`, `git push`, `npm install`.

---

## 5. Log Penyimpangan
- Tidak ada penyimpangan. Penambahan helper modular (`consumerSidebarItems.tsx`, `useConsumerShellState.ts`, `ChatShellSlotElements.tsx`) dilakukan agar `ConsumerSidebar.tsx`, `ConsumerShell.tsx`, dan `ChatbotPage.tsx` tetap disiplin di bawah batas `<= 275L` / `<= 210L` / `<= 300L`. Penghapusan tambahan `DashboardBanners.tsx` dilakukan setelah 0 impor terverifikasi karena banner APK beku dihapus di Batch B2.
