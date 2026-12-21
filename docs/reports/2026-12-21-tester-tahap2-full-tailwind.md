# Laporan Verifikasi Batch 2E — Tahap 2 Full Tailwind CSS v4 & Single UI Registry

- **Peran:** `role-tester` (Clean-Room Independent Verification)
- **Branch:** `feat/tailwind-shadcn-rebuild`
- **Tanggal:** 2026-12-21
- **Batas Wewenang:** Hanya mengubah/menambah berkas di `tests/` dan menulis laporan ini. Nol perubahan pada `src/`, `supabase/`, `vite.config.ts`, `package.json`, `docs/decisions.md`, atau `CHANGELOG.md`. Tidak menjalankan `git commit` maupun `git push`.

---

## 1. Ringkasan Hasil (`npm test` — Vitest v5.1.2)

| Tahap | Test Files | Tests | Failed Suites / Tests | Durasi | Exit Code |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Baseline (sebelum Batch 2E)** | 7 failed \| 13 passed (20) | 23 failed \| 149 passed (172) | 1 failed suite (`tahap1TailwindPreview.test.ts` import error) + 23 failed tests | 16.94s | 1 |
| **Run Antara (setelah edit awal)** | 1 failed \| 20 passed (21) | 1 failed \| 197 passed (198) | 1 failed test (`skinsistantFirstAndCleanRoom.test.ts:337` `<Lock size={15} />`) | 15.18s | 1 |
| **Final (setelah seluruh penyesuaian)** | **21 passed (21)** | **198 passed (198)** | **0** | **13.58s** | **0** |

> Seluruh 7 kegagalan suite / 23 kegagalan tes pada baseline murni berasal dari artefak Tahap 2 Batch 2A–2D (penghapusan `src/styles/` & file CSS legacy, penyatuan `src/components/ui/shadcn/` ke `src/components/ui/`, rename `id="cluv-consumer-sidebar"` → `id="consumer-sidebar"`, pemangkasan halaman duplikat/dev, dan konversi class ikon/spacing Tailwind). Tidak ada kegagalan keamanan, RLS, Edge `oxlint no-undef`, RBAC, Invarian 1–23, MCID, non-therapeutic copy, Handoff 013/064, batas `<= 300L`, maupun `0 any`.

---

## 2. Guard Permanen Baru: `tests/tahap2ZeroVanillaCssAndSingleUi.test.ts` (10 tes)

Menambahkan 10 invariant statis permanen:
1. Tepat satu berkas CSS di `src/`: `['src/index.css']`, dan direktori `src/styles/` tidak ada.
2. `src/index.css` `< 150` baris (aktual: **126 baris**), memuat `@import "tailwindcss"` dan `@import "tw-animate-css"`, `0` `@layer legacy`, `0` `./styles/`, `0` `--cluv-`, memiliki `prefers-reduced-motion: reduce`, dan `0` `transition: all`.
3. `0` referensi `\bcluv-` di seluruh `src/**/*.{ts,tsx}` (string brand `skincluv-` tetap diizinkan).
4. Impor `.css` di `src/` **hanya** muncul di `src/main.tsx` (`import './index.css'`).
5. `src/components/ui/shadcn/` tidak ada, `0` impor `@/components/ui/shadcn` di `src/`, dan `components.json` mengeset `"ui": "@/components/ui"`.
6. Seluruh halaman yang dipangkas (`DesignSystemPage.tsx`, `DownloadPage.tsx`, `AboutPage.tsx`, `NotificationsPage.tsx`, `AppPricingPage.tsx`, `AppFaqPage.tsx`, `TransactionHistoryPage.tsx`, `CoinHistoryPage.tsx`) dan `src/styles/` tidak lagi ada secara fisik.
7. `ConsumerSubRouter.tsx` me-redirect `/about`, `/download`, `/unduh` → `/`, `/notifications` → `/profile`, `/transactions` → `/profile/billing?tab=tagihan`, `/coin-history` → `/profile/billing?tab=credits` via `<Navigate ... replace />`, serta merender `PricingPage` & `FaqPage` terpadu untuk rute publik maupun terautentikasi.
8. `src/pages/profile/ProfileBillingPage.tsx` merender `<Tabs>` terpadu untuk tab `paket`, `tagihan`, dan `credits` dengan `<BillingPlanCard>`, `<TransactionHistoryTab>`, dan `<CoinHistoryTab>`.
9. Seluruh `src/**/*.{ts,tsx}` (pengecualian baris: `database.types.ts` & `database.ts`; pengecualian `any`: `database.types.ts`) mematuhi `<= 300` baris, `0` `any`, `0` `transition-all` / `transition: all`, serta `0` raw `import { motion }` / `domMax` / `layoutId` di luar komentar.
10. `0` literal warna `#hex` / `rgb()` / `rgba()` di `src/components/ui/` **dan** di seluruh `src/**/*.{ts,tsx}`.

---

## 3. Daftar Assertion yang Diperbarui (7 Berkas Tes)

Tidak ada satu pun assertion keamanan, RLS, Edge `oxlint no-undef`, RBAC, Invarian 1–23, MCID, non-therapeutic copy, Handoff 013/064, `<= 300L`, atau `0 any` yang dilemahkan.

| Berkas Tes | Assertion Diperbarui | Alasan & Padanan Baru |
| :--- | :--- | :--- |
| `tests/repoInvariants.test.ts` | Hapus `'src/pages/DesignSystemPage.tsx'` dari `excludedSrc` (`<= 300L`) | File sudah dihapus fisik; pengecualian tidak lagi relevan. |
| `tests/repoInvariants.test.ts` | Cek `import.meta.env.DEV && DesignSystemPage` → `existsSync(...) === false` & tidak ada di `ConsumerSubRouter.tsx` | Isolasi dev digantikan penghapusan fisik penuh. |
| `tests/repoInvariants.test.ts` | Cek `dashboard.css` → `walkFiles('src', ['.css']) === ['src/index.css']`, `src/styles` tidak ada, `index.css < 150L`, `0 @layer legacy` | Seluruh legacy CSS sudah dihapus pada Tahap 2. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `transition: all` di `src/styles/cluv/` → `src/index.css` + scan `transition-all` di seluruh `src/**/*.{ts,tsx}` | Legacy CSS dihapus; guard diperluas ke kelas Tailwind di TSX/TS. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `animations.css` → `src/index.css` | Guard global `prefers-reduced-motion: reduce` berpindah ke `src/index.css`. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `modals.css` → `Modal.tsx` (`overscroll-contain`, tanpa `transition-[max-height/height]`) & `BottomSheet.tsx` (`overscroll-contain`) + assert `modals.css` terhapus | `modals.css` dihapus; catatan `BottomSheet.tsx:116` `transition-[max-height]` dilaporkan di §5. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Hapus `PrimitivesShowcaseSection.tsx` & `primitives.css`; tambah `Badge.tsx`, `Separator.tsx`, `Sheet.tsx`, `SkeletonLoader.tsx`, `Alert.tsx` ke audit `<= 300L`, `0 any`, `0 #hex/rgba()` | Cakupan audit primitif diperluas ke seluruh primitif UI terpadu. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `buttons.css` (`:where`, `scale(0.97)`) → `Button.tsx` (CVA `size.md`, `active:scale-[0.97]`) | Specificity hack CSS digantikan varian CVA Tailwind. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `.cluv-sheet-overlay` / `.cluv-sheet-panel` → wrapper Radix `Sheet` (`side="bottom"`, `overscroll-contain`, `useOverlayBackClose`) | `BottomSheet.tsx` kini membungkus primitif Radix `Sheet`. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek isolasi dev `DesignSystemPage` / `PrimitivesShowcaseSection` → assert penghapusan fisik + `0` referensi di `src/` & `dist/assets/` | Halaman showcase dihapus permanen. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `docs.css` / `.cluv-showcase-*` → assert `docs.css` & `primitives.css` terhapus + `0` `cluv-showcase-` di `src/index.css` & `dist/assets/index-*.css` | Artefak showcase legacy dihapus. |
| `tests/phaseAPrimitivesAndMotion.test.ts` | Cek `.cluv-modal-header` `align-items: flex-start` → `Modal.tsx` `items-start` (bukan `items-center`) | Dipindahkan ke utilitas Tailwind. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | Hapus `/notifications`, `/transactions`, `/coin-history` dari `SUBPAGE_HIDDEN_PATHS`; tambah `/profile/billing?tab=tagihan` & `?tab=credits` | Ketiga rute lama kini murni `<Navigate replace />` di `ConsumerSubRouter.tsx`; `appLayoutNav.ts` merampingkan `SUBPAGE_PREFIXES`. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | `shell.css` `existsSync === true` → `false` | Seluruh legacy CSS termasuk `shell.css` dihapus di Tahap 2. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | Cek `consumer-shell.css` → `ConsumerSidebar.tsx` tanpa `visibility` transition/`transition-all` & `src/index.css` memuat `prefers-reduced-motion: reduce` | Padanan Tailwind untuk guard aksesibilitas & motion. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | `NotificationsPage.tsx` → assert terhapus + redirect `/notifications` → `/profile`; pertahankan audit ketat `CoinConfirmModal.tsx` | Halaman dihapus; audit native `<button type="button">` tetap utuh. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | Cek `consumer-shell.css` & `dashboard.css` → assert terhapus, TSX `0 #hex/rgba()`, `prefers-reduced-motion` di `src/index.css` | Token warna & reduced-motion berpindah ke Tailwind + `src/index.css`. |
| `tests/phaseBUnifiedShellAndDashboard.test.ts` | Cek `src/styles/cluv/` & `scan-modals.css` → assert terhapus + `0 transition: all` di `src/index.css` + `0 transition-all` di `src/**/*.{ts,tsx}` | Guard diperluas ke seluruh `src/`. |
| `tests/phaseCAdminRebuild.test.ts` | Cek file `src/styles/admin-*.css` & `admin-responsive.css` → assert terhapus + verifikasi padanan Tailwind: `--font-admin: 'Inter'` di `src/index.css`, `tabular-nums` di `AdminKpiGrid.tsx`, toolbar responsif di `AdminProductsPanel.tsx`, grid 1/2/4 kolom & `flex-wrap` di `FinancialKpiGrid.tsx`, `focus-visible:ring-2` di `FinancialPeriodBar.tsx` | Seluruh CSS admin dipindahkan ke kelas utilitas Tailwind. |
| `tests/phaseCAdminRebuild.test.ts` | `src/components/ui/shadcn/sheet.tsx` → `src/components/ui/Sheet.tsx` | Penyatuan path UI registry (ADR 004). |
| `tests/phaseCAdminRebuild.test.ts` | `'KUNCI API'` → `header: 'Kunci API'` + assert `DataTable.tsx` memakai `uppercase` di `<th>`; cek `.cluv-tabs-trigger` → `Tabs.tsx` (`min-w-0`, `px-2.5 py-2`, `sm:px-3.5`) | Secara visual tetap `KUNCI API` via `DataTable.tsx:163`; responsif tab kini di `Tabs.tsx`. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | Escape guard `.cluv-sheet-overlay`/`.cluv-modal-overlay`/`.cluv-menu-content` → `[data-slot="modal-content"]` + 6 selector Radix (`[role="menu"]`, `[data-slot="dropdown-menu-content"]`, `[data-radix-popper-content-wrapper]`, `[role="alertdialog"]`, `[data-slot="sheet-content"][data-side="bottom"]`, `[data-slot="sheet-content"][data-side="right"]`) | Seluruh overlay kini berbasis Radix/Dialog terpadu. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | `id="cluv-consumer-sidebar"` / `aria-controls="cluv-consumer-sidebar"` → `consumer-sidebar` | Rename ID elemen sidebar tanpa prefix legacy. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | `<Lock size={15} />`, `<ThumbsUp size={13} />`, `<ThumbsDown size={13} />` → `className="h-4 w-4"` / `className="h-3.5 w-3.5"` | Standarisasi ukuran ikon ke utilitas Tailwind. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | `reachableRoutes`: `/transactions` → `/profile/billing?tab=tagihan`, hapus `/notifications` | Menyelaraskan dengan navigasi terpadu setelah pemangkasan halaman. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | Cek `consumer-shell.css` & `chat.css` → padanan Tailwind: delete hitbox `h-9 w-9` (36px), `ChatFeedbackBar` `gap-2` (8px) & `min-h-9 min-w-9` (36px), consent banner `flex-col ... sm:flex-row`, disclaimer `env(safe-area-inset-bottom` & tidak `hidden` | Seluruh jaminan aksesibilitas mobile tetap diverifikasi pada komponen TSX. |
| `tests/skinsistantFirstAndCleanRoom.test.ts` | `src/components/ui/shadcn/button.tsx` → `src/components/ui/Button.tsx` | Penyatuan path UI registry. |
| `tests/batchD2AnalyticsAndFeedback.test.ts` | Cek `chat.css` feedbackBlock → assert `chat.css` terhapus + `ChatFeedbackBar.tsx` `0 #hex/rgb()/rgba()` & memakai token semantik (`border-brand-line`, `bg-brand-soft`, `border-destructive/35`, `bg-danger-soft`) | Styling feedback bar kini 100% Tailwind semantik. |
| `tests/tahap1TailwindPreview.test.ts` | Impor `@/components/ui/shadcn` → `@/components/ui`; `SHADCN_FILES` → path terpadu; cek `src/index.css` pure Tailwind v4 (`< 150L`, `0 @layer legacy`, `0 ./styles/`, `0 --cluv-`); assert `admin-legacy-bridge.css` & `admin-responsive.css` terhapus; hapus `/transactions` dari list subpage & tambah `/privacy-center`, `/payment-success`; Escape guard ke `[data-slot="modal-content"]` | Memperbarui tes fondasi Tahap 1 agar selaras dengan kondisi akhir Tahap 2. |

---

## 4. Bukti Audit Statis & Bundle `src/` / `dist/`

- **`find src -name '*.css'`**: `['src/index.css']` (126 baris).
- **Impor `.css` di `src/`**: hanya `src/main.tsx: import './index.css'`.
- **Referensi `cluv-` (raw text scan, mengecualikan `skincluv-`)**: **0**.
- **Literal warna `#hex` / `rgb()` / `rgba()` di `src/components/ui/`**: **0**.
- **Literal warna `#hex` / `rgb()` / `rgba()` di seluruh `src/**/*.{ts,tsx}` (raw text scan)**: **0**.
- **File `src/**/*.{ts,tsx}` `> 300` baris (di luar `database.types.ts` & `database.ts`)**: **0**.
- **Anotasi `any` eksplisit di `src/` (di luar `database.types.ts`)**: **0**.
- **Raw `import { motion }`, `domMax`, `layoutId` (di luar komentar)**: **0**.
- **`transition-all` / `transition: all` di `src/`**: **0**.
- **`dist/assets/index-BQbK766n.css`**: 104.050 bytes, `hasCluvShowcase: false`, `hasCluvClass: false`, `hasCluvVar: false`, `0` chunk halaman terhapus.
- **Edge Functions `oxlint -D no-undef`**: **PASS** (di dalam `tests/repoInvariants.test.ts`, 0 undefined identifier).

---

## 5. Temuan Nyata di `src/` (Tidak Diedit oleh `role-tester`)

1. **[P2 — Performa / Motion] `src/components/ui/BottomSheet.tsx:116`**
   - Menggunakan `'mx-auto w-full max-w-2xl overflow-hidden transition-[max-height] duration-200'`.
   - Sebelumnya aturan `modals.css` melarang animasi properti layout `height`/`max-height` demi menghindari layout thrashing pada perangkat seluler kelas menengah.
   - **Rekomendasi (`role-frontend`):** Pertimbangkan mengganti transisi `max-height` saat toggle `isExpanded` dengan animasi berbasis `transform` (`translateY` / GPU-composited).
2. **[P3 — Informational / Motion] Transisi properti layout (`width` / `height`) pada bar/grafik**
   - `src/components/dashboard/DashboardAnalyticsCard.tsx:115` (`transition-[height]`)
   - `src/components/admin/financials/ProviderRunwaySection.tsx:229` (`transition-[width]`)
   - `src/components/missions/MissionTaskCard.tsx:49` (`transition-[width]`)
   - `src/components/profile/BillingPlanCard.tsx:97` (`transition-[width]`)
   - `src/components/profile/ProfileQuotaMeter.tsx:61` (`transition-[width]`)
   - Tidak memblokir rilis; dapat dipertimbangkan ke `scaleX()`/`scaleY()` jika suatu saat dibutuhkan optimasi paint.
3. **[P3 — Informational] `src/components/layout/appLayoutNav.ts:68-74`**
   - `SUBPAGE_PREFIXES` tidak lagi mencantumkan `/notifications`, `/transactions`, atau `/coin-history` karena ketiga rute tersebut kini segera di-redirect oleh `ConsumerSubRouter.tsx` ke `/profile` dan `/profile/billing?tab=...`. Aman saat runtime di router, namun perlu diketahui bila ada kode baru yang memanggil `shouldShowMobileBottomNav()` langsung dengan path redirect lama.
4. **[Info] `src/components/admin/models/ModelConfigsTable.tsx:113`**
   - String sumber kolom diubah dari `'KUNCI API'` ke `'Kunci API'`; tampilan visual tetap `KUNCI API` karena `src/components/ui/DataTable.tsx:163` menerapkan utilitas `uppercase` pada elemen `<th>`.

---

## 6. Diff Allowlist Check (`git status --short`)

Perubahan sesi ini:
- `M tests/batchD2AnalyticsAndFeedback.test.ts`
- `M tests/phaseAPrimitivesAndMotion.test.ts`
- `M tests/phaseBUnifiedShellAndDashboard.test.ts`
- `M tests/phaseCAdminRebuild.test.ts`
- `M tests/repoInvariants.test.ts`
- `M tests/skinsistantFirstAndCleanRoom.test.ts`
- `M tests/tahap1TailwindPreview.test.ts`
- `?? tests/tahap2ZeroVanillaCssAndSingleUi.test.ts`
- `?? docs/reports/2026-12-21-tester-tahap2-full-tailwind.md`

Total diff file existing: `7 files changed, 236 insertions(+), 272 deletions(-)`.
Berkas untracked yang sudah ada sebelum sesi dimulai (`docs/reports/2026-12-15-...md`, `docs/reports/2026-12-20-...md`, `supabase/.branches/`) tidak disentuh.

---

## 7. Remediation Batch 2.1 — Regression Guards & Lint Cleanliness

- **`tests/tahap2ZeroVanillaCssAndSingleUi.test.ts`** (+1 tes → **11 tes**):
  1. `src/components/ui/Button.tsx` dan `src/components/ui/Badge.tsx` tidak membungkus `{children}` di dalam `<span>{children}</span>` (mencegah regresi icon menumpuk vertikal di atas teks).
  2. `src/components/ui/BottomSheet.tsx` tidak mengandung `transition-[max-height]` dan memakai `transition-transform` (GPU-only). Temuan P2 pada §5 kini **RESOLVED**.
  3. `src/components/admin/AdminLayout.tsx` menetapkan `[--font-display:var(--font-admin)]`.
- **`tests/phaseAPrimitivesAndMotion.test.ts`**: Memperketat assertion `BottomSheet.tsx` agar juga menolak `transition-[...height]` (menghapus catatan sementara P2 yang sudah diperbaiki).
- **`tests/phaseCAdminRebuild.test.ts`**: Menyesuaikan regex header `DataTable.tsx` (`/<th[\s\S]*?font-bold uppercase tracking-wider/`) karena kepadatan header berubah dari `px-4 py-3 text-xs` menjadi `px-3 py-2.5 text-[11px]` sambil tetap menjaga kontrak visual `uppercase`.
- **`tests/skinsistantFirstAndCleanRoom.test.ts`**: Menghapus helper tak terpakai `extractCssRuleBody` (temuan `oxlint` `eslint(no-unused-vars)` baris 128) beserta `extractBraceBlock` yang hanya dipanggil olehnya.

### Hasil Verifikasi Batch 2.1
- **`npx oxlint tests/`:** `Found 0 warnings and 0 errors.` (21 files, 104 rules).
- **`npm test` (Vitest v5.1.2):** **21 passed (21 files) — 199 passed (199 tests)**, durasi 8.79s, exit code 0.
- Tidak ada perubahan di luar `tests/` dan laporan ini.
