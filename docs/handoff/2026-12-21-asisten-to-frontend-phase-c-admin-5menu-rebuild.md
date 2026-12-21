# Handoff: role-asisten → role-frontend (phase-c-admin-5menu-rebuild)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-21
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah **Fase A** (`e7986d0`) dan **Fase B** (`cec3173`) selesai dan lulus audit Clean-Room (`APPROVED`), diperlukan eksekusi **Fase C** sesuai **ADR 003** (`docs/decisions.md`): merombak konsol Admin dari **18 halaman penuh jargon enterprise → 5 menu inti berbahasa manusiawi** memakai primitif `@/components/ui` Fase A, menutup bug live Admin (kotak filter kosong ~280px `/admin/products`, bug matematika `+100% MoM` pada angka negatif `calcDelta`, literal backtick `ModelConfigForm.tsx:104`, slug `"unconfigured"` di `/admin`, font `Inter` tertimpa `--cluv-font-app`), membersihkan `40+` literal hex/rgba di `admin-responsive.css` & seluruh `transition: all` CSS Admin, serta menghapus 8 halaman rumit + kode/hook/CSS yatimnya (**0 tabel DB / migrasi / Edge Function dihapus**).

## Bukti
- `docs/decisions.md` (ADR 003)
- `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md` (Pilar 3)
- `docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md` (`admin-products.css:6`, `financialCalculations.ts:9-21`, `ModelConfigForm.tsx:104`, `admin-responsive.css` 47 hex/rgba & 4 `transition: all` & `.admin-modal-*` mati & font fallback).
- `src/routes/AdminSubRouter.tsx`, `src/components/admin/adminNavConfig.ts`, `src/components/admin/AdminLayout.tsx`, `src/hooks/useAdminDashboardSummary.ts`.

## Tindakan yang disarankan
Kerjakan berurutan dalam **4 batch** (verifikasi `npm run lint` & `npx tsc -b` di akhir tiap batch):
1. **Batch C1 — Nav 5-Menu, `AdminLayout`, `AdminSubRouter` & Hygiene `admin-responsive.css`:**
   - `adminNavConfig.ts` (`<= 110L`): tepat 5 menu `CORE_ADMIN_NAV_ITEMS` (`/admin` *Ringkasan*, `/admin/users` *Pengguna*, `/admin/transactions` *Transaksi & Paket*, `/admin/products` *Katalog Produk* `config_or_ai_hub`, `/admin/settings` *Pengaturan AI & Pesan CS* `config_or_users`). Hapus `ADVANCED_ADMIN_NAV_ITEMS` & `isAdvancedAdminRoute`. Ekspor pure helper `resolveAllowedAdminTab<T extends string>(requested: string | null, allowedTabs: readonly T[], fallback: T): T`.
   - `AdminLayout.tsx` (`<= 210L`): hapus accordion `Pengaturan Lanjutan`; mobile drawer pakai `useOverlayBackClose`, `role="dialog"`, `aria-modal="true"`, `inert` saat tersembunyi di mobile, focus trap (kembali fokus ke trigger), Escape handler, dan backdrop **`<button type="button" tabIndex={-1}>`** (0 `<div onClick>`).
   - `admin-responsive.css`: ganti seluruh `47` literal `#hex`/`rgba()` ke `var(--cluv-*)`/`color-mix(...)`, hapus `4` `transition: all`, hapus `.admin-modal-overlay`/`.admin-modal-card` mati, set `.admin-layout-root` ke `var(--cluv-font-admin)` (`Inter`), `tabular-nums` default di `.admin-layout-root .cluv-stat-value`, guard `prefers-reduced-motion`, dan left-anchor `.admin-page-container` (`margin-left: 0; margin-right: auto;`).
   - `AdminSubRouter.tsx` (`<= 75L`): hanya lazy-import 5 halaman inti + `<AdminRoute>` ketat + `<Navigate replace />` untuk seluruh rute lama (`pricing` → `/admin/transactions?tab=paket`, `financials` → `/admin/transactions?tab=biaya-ai`, `knowledge/ingredients` & `knowledge-base` → `/admin/products?tab=bahan`, `models` → `/admin/settings?tab=model`, `prompts` → `/admin/settings?tab=prompt`, `inbox` → `/admin/settings?tab=pesan-cs`, serta 8 rute pangkas + `*` → `/admin`).
2. **Batch C2 — `Ringkasan` (`/admin`) & `Pengguna` (`/admin/users`):**
   - `AdminKpiGrid.tsx` (`<= 175L`): tautan KPI arahkan ke rute 5-menu baru (hilangkan tautan `/admin/system-health` & `/admin/knowledge/handbook`).
   - `AdminDashboardPage.tsx` (`<= 195L`): hapus panel *"12 modul lanjutan disembunyikan"*, `showAllModules`, `buildAdminOverviewSections`, `AdminOverviewSection`; pakai `<PageHeader />`, `<Button />`, `<Badge />`; terjemahkan status layanan ke bahasa Indonesia manusiawi (`Aktif`, `Belum Diatur`, `Terbatas`, `Gangguan`, `Mengecek` — **0** slug `"unconfigured"`); bahasa `quickActions` sehari-hari.
   - `AdminUsersPage.tsx` (`<= 190L`): pakai `<PageHeader />` & `<Button />`, bebas jargon `"Invarian 16"`; migrasikan `AdjustCreditsModal.tsx`, `ManageRoleModal.tsx`, `CsCustomerSummaryModal.tsx` ke `<Modal />` Fase A (pertahankan 100% **Invarian 16** CS-safe DTO & nama file yang sama!). Bersihkan `transition: all` di `admin-users.css` & perbaiki placeholder terpotong di mobile.
3. **Batch C3 — `Transaksi & Paket` (`/admin/transactions`) & `Katalog Produk` (`/admin/products`):**
   - **Fix bug `calcDelta`** (`src/components/admin/financials/financialCalculations.ts:9-21`): `prev === 0 && curr < 0` → `{ pct: -100, text: '-100%', direction: 'down' }`; `prev !== 0` → bagi dengan `Math.abs(prev)`.
   - `AdminTransactionsPage.tsx` (`<= 160L`): `<PageHeader />` + `<Tabs variant="segmented" />` (`?tab=tagihan|paket|biaya-ai`). Ekstrak `AdminTransactionsPanel.tsx` (`InvoiceDetailModal` & `CreateManualPassModal` → `<Modal />`), `AdminPricingPanel.tsx` (`TierBulletsModal` → `<Modal />`, tetap kunci `universal_ai` & `face_validation` **Invarian 1, 2, 23** tanpa jargon di subtitle UI), `AdminFinancialsPanel.tsx` (judul *"Biaya & Saldo AI"*, perbaiki grid KPI `3 + 1`, `DeleteDepositModal` → `<ConfirmDialog variant="danger" />`, `DepositFormModal` & `VendorRegisterModal` → `<Modal />`, **Invarian 17** utuh). Bersihkan `transition: all` di `admin-transactions.css`, `admin-pricing.css`, `admin-financials.css`.
   - `AdminProductsPage.tsx` (`<= 165L`): `<PageHeader />` + `<Tabs variant="segmented" />` (`?tab=produk|bahan`) dengan **guard RBAC per-tab ketat** (`clinical_reviewer` hanya lihat & mount tab `bahan`, tidak bisa mount `produk`!). Ekstrak `AdminProductsPanel.tsx` (`ProductEditorModal` → `<Modal size="lg" />`, `<Button />`), `AdminKnowledgeBasePanel.tsx` (**Invarian 6** utuh, `<Button />`).
   - **Fix bug filter toolbar ~280px (`admin-products.css`):** tambah `flex-direction: row;` pada `.ap-toolbar-card` desktop (mobile `@media (max-width: 768px)` tetap `column` dengan `.ap-search-wrap { flex: none; width: 100%; }`). Bersihkan `transition: all` di `admin-knowledge-base.css`.
4. **Batch C4 — `Pengaturan AI & Pesan CS` (`/admin/settings`), Hapus 8 Halaman Rumit + 6 Wrapper Lama & Docs:**
   - Buat `AdminSettingsPage.tsx` (`<= 140L`): `<PageHeader />` + `<Tabs variant="segmented" />` (`?tab=model|prompt|pesan-cs`) dengan **guard RBAC per-tab ketat** (`support_agent` & `business_lead` hanya lihat & mount `pesan-cs`, tidak boleh mount `model`/`prompt`; `tech_lead` hanya `model`/`prompt`!). Ekstrak `AdminModelsPanel.tsx` (perbaiki literal backtick `` (`seed`, `top_p`) `` di `ModelConfigForm.tsx:104`, bebas jargon `"Invarian 2 & 3"` di UI sambil tetap mengunci **Invarian 2 & 3**), `AdminPromptsPanel.tsx` (`prompt_versions`), `AdminContactInboxPanel.tsx` (`ContactMessageDetailModal` → `<Modal size="lg" />`, `<Button />`, perbaiki placeholder terpotong). Bersihkan `transition: all` di `admin-models.css` & `admin-prompts.css`.
   - Verifikasi `grep` 0 import aktif lalu hapus: 8 halaman rumit (`AdminMissionsPage`, `AdminHandbookPage`, `AdminProductFormulasPage`, `AdminLogsPage`, `AdminMarketIntelligencePage`, `AdminAuditLogsPage`, `AdminSystemHealthPage`, `AdminTrainingDatasetsPage`), 6 wrapper lama (`AdminPricingPage`, `AdminFinancialsPage`, `AdminKnowledgeBasePage`, `AdminModelsPage`, `AdminPromptsPage`, `AdminContactInboxPage`), `adminOverviewSections.ts`, `AdminOverviewSection.tsx`, 8 hook yatim (`useAdminMissions`, `useAdminHandbook`, `useAdminProductFormulas`, `useAdminLogs`, `useAdminMarketIntelligence`, `useAdminAuditLogs`, `useAdminSystemHealth`, `useAdminTrainingDatasets`), folder yatim (`missions/`, `handbook/`, `formulas/`, `ai-logs/`, `market-intelligence/`, `audit/`, `training-datasets/`), UI yatim di `health/` (**WAJIB PERTAHANKAN `health/systemHealthService.ts` dan `health/types.ts`**!), dan 8 CSS yatim (`admin-missions.css`, `admin-handbook.css`, `admin-product-formulas.css`, `admin-logs.css`, `admin-market-intelligence.css`, `admin-audit-logs.css`, `admin-system-health.css`, `admin-training-datasets.css`).
   - Update `CHANGELOG.md` (`[Unreleased]` wajib sub-bagian *Dihapus & Alasan*) & `docs/project-map.md`.
   - Jalankan `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` (semua exit `0`), tulis laporan `docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md` (exact gzip sizes & delta vs Fase B `cec3173`), dan tutup handoff ini (`Status: done`).

## Di luar cakupan
- DILARANG mengubah `supabase/`, halaman/shell konsumen, `package.json`, `tests/`, atau item Hold Fase P2.
- DILARANG menghapus `health/systemHealthService.ts`, `health/types.ts`, `contactInboxTypes.ts`, `models/types.ts`, atau 8 nama file modal di `financials/`, `transactions/`, `users/`.
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- `src/pages/admin/` berisi tepat **5 halaman inti**, 0 accordion `Pengaturan Lanjutan`, RBAC per-tab ketat.
- `admin-responsive.css` = `0` literal `#hex`/`rgba()`, seluruh `src/styles/admin-*.css` = `0` `transition: all`, `.ap-toolbar-card` fixed, `calcDelta` fixed, font Admin = `Inter`.
- File baru/edit `.ts`/`.tsx` `<= 300L`, `0` `any`, `0` raw `import { motion }` / `layoutId`, Invarian 1–23 terjaga.
- `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` exit `0`.
- Laporan `docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md` selesai & handoff ini `Status: done`.

## Disetujui user
ya (perintah `/role-asisten putuskan dan selesaikan, di akhir jangan lupa tester dan inspektur`)
