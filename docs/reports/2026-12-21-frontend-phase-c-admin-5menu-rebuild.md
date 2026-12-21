# Laporan Fase C — `role-frontend`: Admin 5-Menu Rebuild (`ADR 003`)

- **Peran:** `role-frontend`
- **Tanggal:** 2026-12-21
- **Handoff:** [`2026-12-21-asisten-to-frontend-phase-c-admin-5menu-rebuild.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-frontend-phase-c-admin-5menu-rebuild.md)
- **Status:** Selesai dibangun & terverifikasi build/lint/hygiene statis *(menunggu pembaruan tes oleh `role-tester` & audit Clean-Room `role-inspektur`)*

---

## 1. Ringkasan Eksekusi (4 Batch)

1. **Batch C1 — Nav 5-Menu, `AdminLayout`, `AdminSubRouter` & Hygiene `admin-responsive.css`**
   - [`adminNavConfig.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/adminNavConfig.ts) (`83L`): tepat 5 menu inti (`CORE_ADMIN_NAV_ITEMS`: `/admin`, `/admin/users`, `/admin/transactions`, `/admin/products` `config_or_ai_hub`, `/admin/settings` `config_or_users`). Menghapus `ADVANCED_ADMIN_NAV_ITEMS`, `isAdvancedAdminRoute`, dan `LEGACY_ADVANCED_PREFIXES`; mengekspor pure helper `resolveAllowedAdminTab<T>`.
   - [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx) (`248L`): menghapus accordion `Pengaturan Lanjutan`; mobile drawer memakai `useOverlayBackClose`, `role="dialog"`, `aria-modal="true"`, `inert` hanya saat mobile tertutup, focus trap + pengembalian fokus ke trigger, handler `Escape`, dan backdrop `<button type="button" tabIndex={-1}>` (`0` `<div onClick>`).
   - [`admin-responsive.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/admin-responsive.css): `47 → 0` literal `#hex`/`rgba()`, `4 → 0` `transition: all`, menghapus `.admin-modal-overlay`/`.admin-modal-card`/`.admin-modal-body` mati, font `.admin-layout-root` ke `var(--cluv-font-admin)` (`Inter`), `font-variant-numeric: tabular-nums` pada `.cluv-stat-value` & `.cluv-stat-val`, left-anchor `.admin-page-container` (`margin-left: 0; margin-right: auto;`), dan guard `@media (prefers-reduced-motion: reduce)`.
   - [`AdminSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/AdminSubRouter.tsx) (`87L`): hanya lazy-import 5 halaman inti dengan `<AdminRoute>` ketat (`products`: `['super_admin', 'admin', 'tech_lead', 'clinical_reviewer']`; `settings`: `['super_admin', 'admin', 'tech_lead', 'business_lead', 'support_agent']`) serta `<Navigate replace />` untuk seluruh rute lama (`pricing`, `financials`, `knowledge/ingredients`, `knowledge-base`, `models`, `prompts`, `inbox`) dan 8 rute pangkas.

2. **Batch C2 — `Ringkasan` (`/admin`) & `Pengguna` (`/admin/users`)**
   - [`AdminKpiGrid.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/dashboard/AdminKpiGrid.tsx) (`169L`): seluruh tautan diarahkan ke 5 menu inti (menghapus tautan `/admin/system-health` & `/admin/knowledge/handbook`).
   - [`AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx) (`187L`): menghapus panel *"12 modul lanjutan disembunyikan"*, `showAllModules`, `buildAdminOverviewSections`, `AdminOverviewSection`; memakai `<PageHeader />`, `<Button />`, `<Badge />`; menerjemahkan status layanan ke bahasa Indonesia manusiawi (`Aktif`, `Terbatas`, `Gangguan`, `Mengecek`, `Belum Diatur` — `0` slug `"unconfigured"`).
   - [`AdminUsersPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminUsersPage.tsx) (`161L`): `<PageHeader />` & `<Button />`, tanpa jargon `"Invarian 16"`, memperbaiki placeholder pencarian terpotong di [`AdminUsersFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersFilterBar.tsx) (`104L`), memigrasikan `AdjustCreditsModal` (`167L`), `ManageRoleModal` (`120L`), dan `CsCustomerSummaryModal` (`241L`) ke `<Modal />` dengan DTO CS-safe Invarian 16 & nama file tetap utuh. Membersihkan `3 → 0` `transition: all` di `admin-users.css`.

3. **Batch C3 — `Transaksi & Paket` (`/admin/transactions`) & `Katalog Produk` (`/admin/products`)**
   - **Fix bug `calcDelta`** ([`financialCalculations.ts:9-22`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialCalculations.ts#L9-L22)): `prev === 0 && curr < 0` → `{ pct: -100, text: '-100%', direction: 'down' }`; `prev !== 0` membagi dengan `Math.abs(prev)`.
   - [`AdminTransactionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTransactionsPage.tsx) (`56L`): `<PageHeader />` + `<Tabs variant="segmented" />` (`?tab=tagihan|paket|biaya-ai`) dengan mounting kondisional panel aktif (`AdminTransactionsPanel` `219L`, `AdminPricingPanel` `104L`, `AdminFinancialsPanel` `226L`).
   - Migrasikan modal ke `<Modal />`/`<ConfirmDialog variant="danger" />` (nama file tetap): `InvoiceDetailModal` (`221L`), `CreateManualPassModal` (`228L`), `TierBulletsModal` (`151L`), `DeleteDepositModal` (`70L`), `DepositFormModal` (`138L`), `VendorRegisterModal` (`185L`), dan `ProductEditorModal` (`248L`). Memperbaiki grid KPI `.fin-kpi-grid` menjadi `4 / 2×2 / 1` (menghapus `3 + 1`) dan `2 → 0` `transition: all` di `admin-transactions.css`.
   - [`AdminProductsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductsPage.tsx) (`85L`): **RBAC per-tab ketat** (`clinical_reviewer` hanya melihat & me-mount `AdminKnowledgeBasePanel` `242L`, tidak pernah me-mount `AdminProductsPanel` `172L`).
   - **Fix bug filter toolbar `/admin/products`:** menambah `flex-direction: row;` desktop dan `flex: none; width: 100%; min-width: 0;` di mobile pada [`admin-products.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-products.css). Membersihkan `1 → 0` `transition: all` di `admin-knowledge-base.css`.

4. **Batch C4 — `Pengaturan AI & Pesan CS` (`/admin/settings`), Pembersihan File Yatim & Jargon**
   - [`AdminSettingsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminSettingsPage.tsx) (`88L`): `<PageHeader />` + `<Tabs variant="segmented" />` (`?tab=model|prompt|pesan-cs`) dengan **RBAC per-tab ketat** (`support_agent` & `business_lead` hanya melihat & me-mount `AdminContactInboxPanel` `191L`; `tech_lead` hanya `AdminModelsPanel` `104L` & `AdminPromptsPanel` `99L`).
   - Memigrasikan `ContactMessageDetailModal.tsx` (`126L`) ke `<Modal size="lg" />` dan memperbaiki placeholder pencarian CS.
   - Menghapus literal backtick `` (`seed`, `top_p`) `` di `ModelConfigForm.tsx:104` & `` (`https://`) `` di `ProductEditorModal.tsx`, serta menghapus seluruh label jargon UI `"Invarian X"`/`"RFC 015"` dari `DualTrackAccountingCard.tsx`, `QuotaMatrixTable.tsx`, `SubscriptionTiersTable.tsx`, `FeatureCreditsTable.tsx`, `pricingService.ts`, `users/types.ts`, `AdminUsersTable.tsx`, `InteractionEditorModal.tsx`, `ModelParamsAndVaultFields.tsx`, dan `modelsService.ts:88` *(logika penguncian Invarian 1–23 tetap 100% aktif)*.
   - **Penghapusan file yatim (0 impor aktif di `src/`, 0 tabel DB / migrasi / Edge Function dihapus):** 8 halaman rumit, 6 wrapper lama, `adminOverviewSections.ts`, `AdminOverviewSection.tsx`, 8 hook `useAdmin*`, 7 folder komponen yatim, 4 file UI yatim di `health/` (**`health/systemHealthService.ts` & `health/types.ts` dipertahankan**), dan 8 CSS yatim. Daftar lengkap tercatat di [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md) sub-bagian *Dihapus & Alasan*.

---

## 2. Bukti Verifikasi Build & Metrik Bundle Gzip (vs Baseline Fase B `cec3173`)

Seluruh perintah keluar dengan kode **`0`**:
- `npm run lint` (`oxlint`): **`0 warnings and 0 errors`** pada `363` file (`240ms`).
- `npm run build` (`tsc -b && vite build`): exit **`0`**, precache `84 entries (2097.54 KiB)`.
- `npm run build:app`: exit **`0`**, precache `65 entries (1723.58 KiB)`.
- `npm run build:admin`: exit **`0`** (`3.93s`).

| Surface / Chunk | Baseline Fase B (`cec3173`) | Fase C | Delta |
| :--- | :--- | :--- | :--- |
| **`build:app` — `index-*.js`** | `115.50 kB (gzip: 42.07 kB)` | `115.50 kB (gzip: 42.07 kB)` | **`0.00 kB`** |
| **`build:app` — `vendor-*.js`** | `231.40 kB (gzip: 74.61 kB)` | `231.40 kB (gzip: 74.61 kB)` | **`0.00 kB`** |
| **`build:app` — `ui-*.js`** | `130.00 kB (gzip: 42.54 kB)` | `130.00 kB (gzip: 42.54 kB)` | **`0.00 kB`** |
| **`build:app` — `ConsumerSubRouter-*.js`** | `103.61 kB (gzip: 28.74 kB)` | `103.61 kB (gzip: 28.74 kB)` | **`0.00 kB`** |
| **`build:app` — `index-*.css`** | `249.39 kB (gzip: 36.49 kB)` | `249.39 kB (gzip: 36.49 kB)` | **`0.00 kB`** |
| **`build:app` — precache** | `65 entries (1723.58 KiB)` | `65 entries (1723.58 KiB)` | **`0`** |
| **`build:admin` — `AdminSubRouter-*.js`** | `8.26 kB (gzip: 2.41 kB)` | **`5.91 kB (gzip: 1.75 kB)`** | **`-2.35 kB (-0.66 kB gzip)`** |
| **`build:admin` — `index-*.js`** | `113.50 kB (gzip: 41.34 kB)` | `113.72 kB (gzip: 41.45 kB)` | `+0.22 kB (+0.11 kB gzip)` |
| **`build:admin` — `vendor-*.js`** | `220.98 kB (gzip: 70.92 kB)` | `231.31 kB (gzip: 74.59 kB)` | `+10.33 kB (+3.67 kB gzip)` *(Radix primitives)* |
| **`build:admin` — `ui-*.js`** | `3.63 kB (gzip: 1.31 kB)` | `81.84 kB (gzip: 26.69 kB)` | `+78.21 kB (+25.38 kB gzip)` *(shared Modal/Confirm/Tabs)* |
| **`build:admin` — `AdminLayout-*.js`** | — | `4.89 kB (gzip: 1.70 kB)` | CSS: `15.09 kB (gzip: 3.09 kB)` |
| **`build:admin` — 5 halaman inti JS** | 18 halaman | `Dashboard 15.50 kB` / `Users 26.42 kB` / `Settings 47.62 kB` / `Products 75.25 kB` / `Transactions 104.39 kB` | Terpisah per rute lazy |

---

## 3. Checklist Hygiene & Kepatuhan Invarian

- [x] `src/pages/admin/` berisi tepat **5 halaman inti** (`AdminDashboardPage`, `AdminUsersPage`, `AdminTransactionsPage`, `AdminProductsPage`, `AdminSettingsPage`).
- [x] `0` file baru/edit `.ts`/`.tsx` > `300L` (terbesar `financialCalculations.ts` `293L`).
- [x] `0` `any`, `0` raw `import { motion }` / `layoutId`, `0` `<div onClick>` di `AdminLayout.tsx`.
- [x] `0` literal `#hex`/`rgba()` di `admin-responsive.css` (`47 → 0`) & seluruh `src/styles/admin-*.css`.
- [x] `0` `transition: all` di seluruh `admin-responsive.css` & `src/styles/admin-*.css`.
- [x] `health/systemHealthService.ts`, `health/types.ts`, `contactInboxTypes.ts`, `models/types.ts`, dan 8 nama file modal di `financials/`, `transactions/`, `users/` dipertahankan utuh.
- [x] `supabase/`, `tests/`, `package.json`, `src/pages/app/`, `src/components/layout/`, `ConsumerSubRouter.tsx` tidak disentuh.

## 4. Catatan untuk `role-tester` & `role-inspektur` (Langkah Berikutnya)

- [`tests/appSurfaceAndAdminNav.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/appSurfaceAndAdminNav.test.ts) baris 11–15 & 79–97 masih mengimpor `ADVANCED_ADMIN_NAV_ITEMS` dan `isAdvancedAdminRoute` yang telah dihapus sesuai ADR 003 *(sesuai batasan, `role-frontend` tidak mengubah `tests/`)*. Mohon `role-tester` memperbarui tes tersebut sekaligus menambahkan unit test `resolveAllowedAdminTab`, `calcDelta` (`prev === 0 && curr < 0` serta `prev < 0`), dan RBAC per-tab `AdminProductsPage`/`AdminSettingsPage`.
- Verifikasi visual live browser (desktop + mobile) belum dijalankan di sesi ini (`role-inspektur` disarankan memeriksa render `/admin`, `/admin/products` `.ap-toolbar-card`, `/admin/transactions?tab=biaya-ai` grid `4/2×2/1`, dan drawer mobile `AdminLayout`).

## 5. Log Penyimpangan

- `AdminLayout.tsx` berakhir di `248L` (target lunak handoff `<= 210L`, batas keras `<= 300L`) karena focus trap + `matchMedia` + `useOverlayBackClose` + aria dialog; `AdminSubRouter.tsx` `87L` (target lunak `<= 75L`) karena konstanta allowlist eksplisit dan 17 baris redirect `<Navigate replace />` yang jelas terbaca.
- Di luar daftar awal handoff, `src/components/admin/models/modelsService.ts:88` dan beberapa tooltip/subjudul tabel di `pricing/`, `financials/`, `users/`, `knowledge-base/`, `models/` ikut dibersihkan dari string jargon `"Invarian X"`/`"RFC 015"` & literal backtick `` (`https://`) `` agar 0 kebocoran jargon ke UI founder.

---

## 6. Batch C.1 Closure — Penutupan Audit Clean-Room (`P1-01`, `P2-02`, `P2-03`, `P2-04`)

Berdasarkan audit Clean-Room [`2026-12-21-inspektur-phase-c-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-phase-c-audit.md), berikut perbaikan surgical yang diterapkan:

1. **`P1-01` (`src/styles/admin-financials.css`):**
   - `.fin-kpi-grid` diubah ke default `repeat(2, minmax(0, 1fr))` (aman pada `1024px–1439px`, termasuk `1280×800`), naik ke `repeat(4, minmax(0, 1fr))` hanya pada `@media (min-width: 1440px)`, dan turun ke `1fr` pada `@media (max-width: 640px)`.
   - `.fin-kpi-card` diberi `min-width: 0; overflow: hidden;`, `.fin-kpi-top` diberi `flex-wrap: wrap; gap: 6px; margin-bottom: 4px;`, `.fin-kpi-label` diberi `min-width: 0;`, dan `.fin-delta-pill` diberi `max-width: 100%; flex-shrink: 0;` agar badge `↗ +100% MoM` / `↘ -100% MoM` tidak pernah meluap melewati batas kartu.
   - `.fin-date-input:focus` & `:focus-visible` dilengkapi `box-shadow: 0 0 0 3px var(--cluv-teal-soft);` dan outline `2px solid var(--cluv-teal)`.
2. **`P2-02` (Copy Jargon):**
   - [`AdminDashboardPage.tsx:47`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx#L47): `'Cek Tagihan & Aktifkan Paket'` + badge `'Tagihan'`.
   - [`AdminTransactionsPanel.tsx:134`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/AdminTransactionsPanel.tsx#L134), [`CreateManualPassModal.tsx:110`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/CreateManualPassModal.tsx#L110), [`InvoiceResolutionBox.tsx:68`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/InvoiceResolutionBox.tsx#L68): `"Aktifkan Paket Manual"`.
   - [`ModelConfigsTable.tsx:70`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/models/ModelConfigsTable.tsx#L70) & [`ModelConfigForm.tsx:187`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/models/ModelConfigForm.tsx#L187): `"KUNCI API"` / `"Nama Kunci API"`.
3. **`P2-03` (Tab Clipping Mobile `390×844`):**
   - `AdminTransactionsPage.tsx`: `Tagihan`, `Paket`, `Biaya AI`.
   - `AdminProductsPage.tsx`: `Produk`, `Bahan AI`.
   - `AdminSettingsPage.tsx`: `Model & Key`, `Prompt`, `Pesan CS`.
   - `src/styles/cluv/components/primitives.css`: `@media (max-width: 640px)` memadatkan `.cluv-tabs-trigger` (`min-width: 0; gap: 6px; padding: 8px 10px; font-size: 0.8125rem;`).
4. **`P2-04` (`AdminKpiGrid.tsx`):**
   - Menghilangkan kurung bersarang: `` `${financeSummary.paidInvoicesCount} tagihan lunas · ${financeSummary.periodLabel.replace(/[()]/g, '')}` ``.
   - `Status Layanan`: `metaClass: 'is-alert'` hanya bila `healthSummary.downCount > 0` (`is-positive` bila seluruh layanan aktif; netral bila hanya ada `Belum Diatur`).

### Hasil Verifikasi Batch C.1 & Exact Gzip Delta (vs Fase C Awal)
- `npm run lint` (`oxlint`, `364` file): exit **`0`** (`0 warnings, 0 errors`).
- Hygiene CSS (`admin-financials.css`, `primitives.css`): **`0`** `#hex`/`rgba()`/`transition: all` baru.
- `npm test`: **`18/19` file, `170/171` tes PASS** (`1` kegagalan terduga pada [`tests/phaseCAdminRebuild.test.ts:489-497`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseCAdminRebuild.test.ts#L489-L497) yang masih memeriksa regex breakpoint lama `@media (max-width: 1199px)` penyebab `P1-01` — tidak diubah oleh `role-frontend`, mohon `role-tester` memperbarui ekspektasi ke default `repeat(2, ...)` + `min-width: 1440px` `repeat(4, ...)` + `max-width: 640px` `1fr`).
- `npm run build`: exit **`0`**, precache `84 entries (2097.87 KiB)` (`+0.33 KiB`).
- `npm run build:app`: exit **`0`**, `index-*.css` `249.49 kB (gzip: 36.50 kB)` (`+0.10 kB / +0.01 kB gzip`), precache `65 entries (1723.68 KiB)` (`+0.10 KiB`).
- `npm run build:admin`: exit **`0`**, `AdminTransactionsPage-*.css` `31.75 kB (gzip: 4.73 kB)` (`+0.25 kB / +0.05 kB gzip`), `index-*.css` `249.49 kB (gzip: 36.50 kB)`, `AdminDashboardPage` `15.54 kB (gzip: 5.29 kB)`, `AdminTransactionsPage` `104.37 kB (gzip: 25.03 kB)`, `AdminProductsPage` `75.23 kB (gzip: 15.50 kB)`, `AdminSettingsPage` `47.60 kB (gzip: 12.49 kB)`.
- *(Catatan: `P2-01` migrasi 4 modal `knowledge-base/` tidak termasuk cakupan Batch C.1 ini.)*
