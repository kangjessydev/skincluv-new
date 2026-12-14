# Laporan Fase 6 Batch 6C — Frontend Shell Admin, Dashboard Overview, CRM (`AdminUsersPage`), & Transaksi (`AdminTransactionsPage`)

- **Tanggal:** 2026-12-13
- **Peran:** `role-frontend` (melanjutkan tiket [`Handoff 053`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/053-asisten-to-frontend-phase6c-admin-shell-dashboard-users-transactions.md))
- **Base Commit:** `65c5435` (`feat(admin-db): phase 6 batch 6b migration 097 rbac telemetry & system health`)
- **Status Handoff:** `done` (Batch 6C siap direview sebelum commit; belum di-commit)
- **Temuan Audit Ditutup:** `[ADM-05]`, `[ADM-13]`, `[ADM-14]`, `[ADM-15]`, dan cakupan Batch 6C dari `[ADM-20]`–`[ADM-25]`

---

## 1. Ringkasan Perubahan Batch 6C

### A. Shell Admin, Helper RBAC, & Dashboard Overview (`AdminLayout` + `AdminDashboardPage`)
- Membuat [`adminPermissions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/adminPermissions.ts) (`83` baris) berisi `getAdminPermissions` (penyelarasan batas peran UI dengan RBAC database Batch 6B) dan `sanitizeAdminError`.
- Memperbarui [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx) (`272` → `239` baris): menerapkan `.cluv-surface-admin`, menggunakan `getAdminPermissions`, menambahkan atribut ARIA pada drawer navigasi mobile, serta menyelaraskan label Invarian 23 (`"Riwayat Tagihan"` dan `"Paket Akses & AI Credits"`).
- Memodularisasi [`AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx) (`423` → `36` baris) bersama [`adminOverviewSections.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/dashboard/adminOverviewSections.ts) (`264` baris) dan [`AdminOverviewSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/dashboard/AdminOverviewSection.tsx) (`75` baris):
  - Memindahkan tautan `/admin/pricing` dari `canSeeConfig` ke `canSeeBusiness`.
  - Menghapus penyebutan `'GPT'` serta menyelaraskan teks antarmuka terhadap Invarian 19 dan Invarian 23.
  - Menggunakan `cluv-title-section cluv-m-0` tanpa inline `style={{}}`.

### B. Manajemen Pengguna & CRM (`AdminUsersPage`)
- Memodularisasi [`AdminUsersPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminUsersPage.tsx) (`1,183` → `190` baris) menjadi 9 berkas TS/TSX terstruktur (masing-masing `62`–`278` baris):
  - [`useAdminUsers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAdminUsers.ts) (`241` baris): migrasi daftar pelanggan ke RPC server `cs_list_customers` dengan debounce `300ms`, paginasi server (`USERS_PAGE_SIZE = 50`), penjaga konkurensi `reqSeqRef`, serta integrasi `admin_adjust_user_coins`, `admin_set_user_role`, dan `cs_get_customer_summary`.
  - [`types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/types.ts) (`238` baris): `AdminUserItem` tanpa `avatar_url` (Invarian 16 / UU PDP), `parseCsListResponse`, `parseCsSummary`, `ROLE_OPTIONS`, `getCsRoleBadgeMeta`, `getCsSubStatusMeta`.
  - [`AdminUsersTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersTable.tsx) (`233` baris) & [`ManageRoleModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/ManageRoleModal.tsx) (`143` baris): menonaktifkan tombol perubahan role terhadap akun sendiri dan target `super_admin`/`admin` untuk operator non-super-admin, serta menyembunyikan/menonaktifkan opsi `super_admin` saat `!canAssignSuperAdmin`.
  - [`AdjustCreditsModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdjustCreditsModal.tsx) (`191` baris): draft input string `amountInput` (mendukung input tanda `'-'`), peringatan zero-floor, kelas `.cluv-input` + `<Alert />` tanpa `window.alert()`.
  - [`CsCustomerSummaryModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/CsCustomerSummaryModal.tsx) (`278` baris): DTO CS-safe, chip kuota, badge 5 status tagihan, label `"Saldo AI Credits"`, dan banner non-medis.
  - [`AdminUsersKpiGrid.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersKpiGrid.tsx) (`62` baris) & [`AdminUsersFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersFilterBar.tsx) (`104` baris).

### C. Manajemen Transaksi & Pembayaran (`AdminTransactionsPage`)
- Memodularisasi [`AdminTransactionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTransactionsPage.tsx) (`1,082` → `244` baris) menjadi 10 berkas TS/TSX terstruktur (masing-masing `74`–`300` baris):
  - [`transactionsService.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/transactionsService.ts) (`300` baris) & [`useAdminTransactions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAdminTransactions.ts) (`129` baris): mengambil halaman tagihan (`INVOICES_PAGE_SIZE = 200`), menghitung KPI, menyaring tagihan, serta mengeksekusi `tripay-check-status`, `admin_manual_settle_invoice`, dan `admin_manual_create_and_settle_pass` tanpa `alert()`.
  - [`types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/types.ts) (`106` baris): `AdminInvoiceRecord` (`user_id: string | null`), `extractJoinedProfile`, `getInvoiceStatusBadgeMeta` (5 status: `PAID`, `UNPAID`, `EXPIRED`, `FAILED`, `REFUND`), `getSettlementLabelMeta`, dan `parseRpcSettlementResponse`.
  - [`AdminTransactionsKpiGrid.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/AdminTransactionsKpiGrid.tsx) (`74` baris), [`AdminTransactionsFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/AdminTransactionsFilterBar.tsx) (`124` baris — filter paket `paidTiers` dinamis serta chip `EXPIRED` & `REFUND`), dan [`AdminTransactionsTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/AdminTransactionsTable.tsx) (`172` baris — label `'Akun Dihapus (UU PDP)'` bila `user_id === null`, badge 5 status, format waktu WIB).
  - [`InvoiceResolutionBox.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/InvoiceResolutionBox.tsx) (`169` baris) & [`InvoiceDetailModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/InvoiceDetailModal.tsx) (`240` baris): menyembunyikan aksi settlement manual pada status terminal non-`UNPAID`, validasi `isSafeTripayUrl`, pembersihan timer salin, kosakata `"Paket Akses"`, dan reset state detail via `closeInvoiceDetail`.
  - [`CreateManualPassModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/transactions/CreateManualPassModal.tsx) (`262` baris): pencarian pelanggan via `cs_list_customers` dengan debounce, daftar paket berbayar dinamis DB via `useSubscriptionTiers({ paidOnly: true })`, validasi catatan minimal 3 karakter, dan notifikasi `<Alert />` inline.

### D. Styling Cluv Tokens (`admin-responsive.css`, `admin-users.css`, `admin-transactions.css`)
- [`admin-responsive.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/admin-responsive.css) (`1,021` baris): mengganti seluruh nilai `#hex` standalone di luar fallback `var(--cluv-*, #...)` dengan token CSS dan menambahkan utilitas `.cluv-stat-subtext`, `.cluv-card-icon-wrap.is-neutral`, `.admin-table-*`, `.admin-modal-*`, `.admin-field-*`, `.admin-radio-input`, dan `.admin-notice-box`.
- [`admin-users.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-users.css) (`418` baris): mengganti `#ffffff` dengan `var(--cluv-surface)` dan menambahkan kelas token `.admin-users-*` serta `.admin-cs-*`.
- [`admin-transactions.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-transactions.css) (`355` baris): menambahkan `.is-expired`, `.is-refund`, `.admin-settlement-box.is-terminal`, `.admin-note-quote`, dan `.admin-settle-confirm-box` berbasis token CSS.

---

## 2. Tabel Metrik Ukuran File Batch 6C (`wc -l`)

| Berkas | Sebelum | Sesudah | Batas `<= 300` |
| :--- | :---: | :---: | :---: |
| `src/utils/adminPermissions.ts` | *(baru)* | `83` | Lulus |
| `src/components/admin/AdminLayout.tsx` | `272` | `239` | Lulus |
| `src/components/admin/dashboard/adminOverviewSections.ts` | *(baru)* | `264` | Lulus |
| `src/components/admin/dashboard/AdminOverviewSection.tsx` | *(baru)* | `75` | Lulus |
| `src/pages/admin/AdminDashboardPage.tsx` | `423` | `36` | Lulus |
| `src/hooks/useAdminUsers.ts` | *(baru)* | `241` | Lulus |
| `src/components/admin/users/types.ts` | *(baru)* | `238` | Lulus |
| `src/components/admin/users/AdminUsersKpiGrid.tsx` | *(baru)* | `62` | Lulus |
| `src/components/admin/users/AdminUsersFilterBar.tsx` | *(baru)* | `104` | Lulus |
| `src/components/admin/users/AdminUsersTable.tsx` | *(baru)* | `233` | Lulus |
| `src/components/admin/users/AdjustCreditsModal.tsx` | *(baru)* | `191` | Lulus |
| `src/components/admin/users/ManageRoleModal.tsx` | *(baru)* | `143` | Lulus |
| `src/components/admin/users/CsCustomerSummaryModal.tsx` | *(baru)* | `278` | Lulus |
| `src/pages/admin/AdminUsersPage.tsx` | `1,183` | `190` | Lulus |
| `src/hooks/useAdminTransactions.ts` | *(baru)* | `129` | Lulus |
| `src/components/admin/transactions/types.ts` | *(baru)* | `106` | Lulus |
| `src/components/admin/transactions/transactionsService.ts` | *(baru)* | `300` | Lulus |
| `src/components/admin/transactions/AdminTransactionsKpiGrid.tsx` | *(baru)* | `74` | Lulus |
| `src/components/admin/transactions/AdminTransactionsFilterBar.tsx` | *(baru)* | `124` | Lulus |
| `src/components/admin/transactions/AdminTransactionsTable.tsx` | *(baru)* | `172` | Lulus |
| `src/components/admin/transactions/InvoiceResolutionBox.tsx` | *(baru)* | `169` | Lulus |
| `src/components/admin/transactions/InvoiceDetailModal.tsx` | *(baru)* | `240` | Lulus |
| `src/components/admin/transactions/CreateManualPassModal.tsx` | *(baru)* | `262` | Lulus |
| `src/pages/admin/AdminTransactionsPage.tsx` | `1,082` | `244` | Lulus |
| **Total 24 berkas `.ts`/`.tsx` Batch 6C** | — | **`4,197`** | **24 / 24 Lulus** |
| **CSS (`admin-responsive.css`, `admin-users.css`, `admin-transactions.css`)** | `886 / 212 / 270` | `1,021 / 418 / 355` (`1,794`) | Tokenized |

---

## 3. Hasil Verifikasi Teknis

Seluruh pemeriksaan di bawah dijalankan langsung setelah perubahan kode/CSS terakhir Batch 6C:

1. **Batas Ukuran File (`<= 300` baris):** `OVER_300_OK=0` pada 24 berkas `.ts`/`.tsx` (`4,197` total baris; maks `300` di `transactionsService.ts`).
2. **Pola Terlarang TS/TSX (`grep -En ": any\b|as any\b|style=\{\{|window\.alert\(|\balert\(|<style|avatar_url|#[0-9a-fA-F]{3,6}"`):** `FORBIDDEN_TS_OK=0` (`0` temuan).
3. **Hex Standalone CSS:**
   - `admin-users.css` & `admin-transactions.css`: `CSS_USERS_TX_HEX_OK=0` (`0` hex literal).
   - `admin-responsive.css` (di luar fallback `var(--..., #...)`): `CSS_RESPONSIVE_STANDALONE_HEX_OK=0` (`0` hex standalone).
4. **Linting (`npm run lint` → `oxlint`):** `Found 0 warnings and 0 errors. Finished in 132ms on 252 files with 104 rules using 2 threads.`
5. **Type Check & Production Build (`npm run build` → `tsc -b && vite build`):**
   - `✓ 2082 modules transformed.`
   - `✓ built in 1.76s` (`PWA v1.3.0`, `precache 108 entries (2852.38 KiB)`).
   - `NO_DECLARATION_ARTIFACT_OK` (tidak menghasilkan `vite.config.d.ts`).

---

## 4. Diff Allowlist Check (Batch 6C)

Seluruh berkas Batch 6C berada dalam cakupan berikut:
- **Modifikasi (8):** `CHANGELOG.md`, `src/components/admin/AdminLayout.tsx`, `src/components/admin/admin-responsive.css`, `src/pages/admin/AdminDashboardPage.tsx`, `src/pages/admin/AdminUsersPage.tsx`, `src/pages/admin/AdminTransactionsPage.tsx`, `src/styles/admin-users.css`, `src/styles/admin-transactions.css`.
- **Baru (23 termasuk dokumentasi):**
  - `docs/handoff/053-asisten-to-frontend-phase6c-admin-shell-dashboard-users-transactions.md`
  - `docs/reports/2026-12-13-phase6c-admin-shell-dashboard-users-transactions.md`
  - `src/utils/adminPermissions.ts`
  - `src/components/admin/dashboard/adminOverviewSections.ts`, `src/components/admin/dashboard/AdminOverviewSection.tsx`
  - `src/hooks/useAdminUsers.ts`, `src/components/admin/users/{types,AdminUsersKpiGrid,AdminUsersFilterBar,AdminUsersTable,AdjustCreditsModal,ManageRoleModal,CsCustomerSummaryModal}.{ts,tsx}`
  - `src/hooks/useAdminTransactions.ts`, `src/components/admin/transactions/{types,transactionsService,AdminTransactionsKpiGrid,AdminTransactionsFilterBar,AdminTransactionsTable,InvoiceResolutionBox,InvoiceDetailModal,CreateManualPassModal}.{ts,tsx}`

---

## 5. Keterbukaan Epistemik & Ruang Uji Lanjut

- Verifikasi lokal saat ini bersifat **statis & kompilasi/bundle (`oxlint`, `tsc -b`, `vite build`, serta grep invarian)**.
- Di lingkungan workspace lokal tidak tersedia `.env.local` maupun biner CLI `supabase`/`deno`, sehingga:
  - `Migration 096`, `Migration 097` (Batch 6B), Edge Function `admin-system-health`, dan pembaruan `tripay-check-status` **masih menunggu `supabase db push` / `supabase functions deploy` ke proyek remote**.
  - Pengujian runtime browser terhadap RPC baru (`cs_list_customers`, `cs_get_customer_summary`, `admin_manual_settle_invoice`, `admin_manual_create_and_settle_pass`, `admin_adjust_user_coins`, `admin_set_user_role`) dan alur interaktif modal belum dijalankan secara live terhadap instance Supabase remote.
