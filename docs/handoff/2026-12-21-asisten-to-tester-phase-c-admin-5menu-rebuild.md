# Handoff: role-asisten → role-tester (phase-c-admin-5menu-rebuild)

- **Dari:** role-asisten   **Untuk:** role-tester
- **Tanggal:** 2026-12-21
- **Status:** done
- **Diselesaikan di:** `docs/reports/2026-12-21-tester-phase-c-admin-5menu-rebuild.md`
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah `role-frontend` menyelesaikan **Fase C** (Admin 18 → 5 menu bersih, migrasi primitif Fase A, fix bug live `calcDelta` & `.ap-toolbar-card`, pembersihan `admin-responsive.css` & 8 halaman rumit), diperlukan pembaruan 3 tes eksisting secara presisi (tanpa melemahkan keamanan!) + suite uji baru `tests/phaseCAdminRebuild.test.ts` sebelum audit live browser.

## Bukti
- Handoff pembangun: `docs/handoff/2026-12-21-asisten-to-frontend-phase-c-admin-5menu-rebuild.md`
- Laporan pembangun: `docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md` (menunggu selesai)
- 3 tes eksisting terkait Admin: `tests/appSurfaceAndAdminNav.test.ts`, `tests/repoInvariants.test.ts:95-112`, `tests/batchD1AssetsAndInbox.test.ts:185`.

## Tindakan yang disarankan
1. Perbarui 3 tes eksisting secara presisi:
   - `tests/appSurfaceAndAdminNav.test.ts`: uji 5 menu `CORE_ADMIN_NAV_ITEMS` baru (`/admin`, `/admin/users`, `/admin/transactions`, `/admin/products`, `/admin/settings`), RBAC seluruh 5 peran (`super_admin`, `business_lead`, `tech_lead`, `support_agent`, `clinical_reviewer`), dan behavioral unit tests `resolveAllowedAdminTab`.
   - `tests/repoInvariants.test.ts:95-112`: izinkan 8 modal admin lolos bila memakai `<Modal` / `<ConfirmDialog` (Radix ARIA dialog bawaan) ATAU literal `role="dialog"` + `aria-modal="true"`.
   - `tests/batchD1AssetsAndInbox.test.ts:185`: cek `ContactMessageDetailModal.tsx` memakai `<Modal` (atau literal `role="dialog"` + `aria-modal="true"`).
2. Buat `tests/phaseCAdminRebuild.test.ts` mencakup:
   - **Behavioral unit tests `calcDelta`** (`financialCalculations.ts`): `prev=0, curr=0` → `0% flat`; `prev=0, curr=100` → `+100% up`; **`prev=0, curr=-187` → `-100% down`**; `prev=-100, curr=-50` → `+50.0% up`; `prev=-100, curr=-200` → `-100.0% down`; `prev=100, curr=125` → `+25.0% up`.
   - **RBAC Per-Tab & Route Isolation:** `support_agent` hanya melihat & mount `pesan-cs` di `AdminSettingsPage`; `clinical_reviewer` hanya melihat & mount `bahan` di `AdminProductsPage`; `business_lead` tidak melihat `model`/`prompt`; `tech_lead` tidak melihat `pesan-cs`.
   - **Pemangkasan 8 Halaman & Kebersihan:** `src/pages/admin/` hanya tepat **5 file halaman**; 8 halaman rumit + 6 wrapper + CSS/hook yatim terhapus & `0` stale refs di `src/`; `health/systemHealthService.ts` & `useAdminDashboardSummary.ts` utuh; `AdminSubRouter.tsx` memuat semua redirect aman; `admin-responsive.css` = `0` `#hex`/`rgba()`, `0` `transition: all`, memakai `--cluv-font-admin`; `admin-products.css` memuat `flex-direction: row` pada `.ap-toolbar-card`.
   - **Invarian & Kebersihan:** `<= 300L` semua file baru/edit, `0` `any`, `0` `transition: all` di seluruh `src/styles/admin-*.css`, `0` `<div onClick>` di `AdminLayout.tsx`, Invarian 1/2/3/6/16/17/18/23 terjaga.
3. Jalankan penuh `npm test`, `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` (semua exit `0`), tulis laporan `docs/reports/2026-12-21-tester-phase-c-admin-5menu-rebuild.md`, dan tutup handoff ini (`Status: done`).

## Di luar cakupan
- DILARANG mengubah kode produksi (`src/`, `supabase/`, `package.json`, `index.html`, `.agents/`).
- DILARANG melemahkan asersi keamanan atau Invarian.
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- `npm test`, `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` semua exit `0`.
- Laporan `docs/reports/2026-12-21-tester-phase-c-admin-5menu-rebuild.md` tersedia & handoff ini `Status: done`.

## Disetujui user
ya (Clean-Room Trust Boundary wajib untuk Fase C)
