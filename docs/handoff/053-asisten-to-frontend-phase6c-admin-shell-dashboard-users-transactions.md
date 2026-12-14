# Handoff: role-asisten → role-frontend (Fase 6 Batch 6C: Admin Layout, Dashboard Overview, CRM & Transaksi)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-13-phase6c-admin-shell-dashboard-users-transactions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6c-admin-shell-dashboard-users-transactions.md)
- **Prioritas:** tinggi (P0/P1 Portal Admin & Modularisasi `<= 300` Baris)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) untuk shell Admin, halaman Overview, CRM (`AdminUsersPage` `1.183` baris), dan Transaksi (`AdminTransactionsPage` `1.082` baris) sekaligus menyambungkan kontrak RPC `Migration 097`:
1. **`[ADM-05]` & `[ADM-15]` CRM Pelanggan:** Sambungkan `AdminUsersPage` ke RPC `cs_list_customers` (bebas `avatar_url`/biometrik, membuka akses `support_agent`, pagination server-side, KPI global), perbaiki input angka negatif saldo (`coinAmount` string draft), cegah ubah role diri sendiri & `super_admin` oleh non-super admin, bersihkan label `'Kedaluwarsa'`/`'Dibatalkan'` pada CS Summary, serta hapus kelas tak terimpor `.admin-pricing-input` dan `as any`.
2. **`[ADM-13]` Penempatan Menu `/admin/pricing`:** Pindahkan kartu `/admin/pricing` di `AdminDashboardPage` dari `canSeeConfig` ke `canSeeBusiness` selaras `App.tsx` & `AdminRoute.tsx`, dan bersihkan klaim usang `'GPT'`/`'memori klinis pasien'`.
3. **`[ADM-14]` Transaksi Tripay:** Hapus `6` panggilan `window.alert()`, reset `showSettleConfirm`/`settleNotes`/`actionNotice` setiap modal detail ditutup (X, backdrop, Escape, Batal), sembunyikan aksi settlement pada status non-`UNPAID`, bedakan badge `EXPIRED` & `REFUND`, tampilkan paket berbayar dinamis dari `useSubscriptionTiers({ paidOnly: true })` (tanpa harga hardcoded), dukung `user_id: string | null` (Invarian 20), dan cari user `CreateManualPassModal` via `cs_list_customers`.
4. **`[ADM-20]`–`[ADM-25]` Hygiene, Cluv FW & Aksesibilitas:** Aktifkan `.cluv-surface-admin` di `AdminLayout.tsx`, hilangkan hex standalone di CSS terkait & `142` inline `style={{}}` di Batch 6C, penuhi kosakata Invarian 19/23, serta pecah semua berkas `.ts`/`.tsx` ke batas ketat `<= 300` baris.

## Bukti
- [`src/components/admin/AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx) (hilang `.cluv-surface-admin`)
- [`src/pages/admin/AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx#L225) (`423` baris, kartu `/admin/pricing` di `canSeeConfig`)
- [`src/pages/admin/AdminUsersPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminUsersPage.tsx) (`1.183` baris, `115` inline `style={{}}`, kueri langsung terblokir untuk `support_agent`)
- [`src/pages/admin/AdminTransactionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTransactionsPage.tsx) (`1.082` baris, `6` `window.alert()`, `26` inline `style={{}}`, harga pass hardcoded)

## Tindakan yang disarankan
1. Buat `src/utils/adminPermissions.ts` (`getAdminPermissions`, `sanitizeAdminError`) lalu perbarui `AdminLayout.tsx` & `src/components/admin/admin-responsive.css`.
2. Pecah `AdminDashboardPage.tsx` menjadi `AdminDashboardPage.tsx`, `src/components/admin/dashboard/adminOverviewSections.ts`, dan `src/components/admin/dashboard/AdminOverviewSection.tsx`.
3. Pecah `AdminUsersPage.tsx` menjadi hook `src/hooks/useAdminUsers.ts` + `src/components/admin/users/*` (`7` berkas modular) serta bersihkan `#hex` & kelas di `src/styles/admin-users.css`.
4. Pecah `AdminTransactionsPage.tsx` menjadi hook `src/hooks/useAdminTransactions.ts` + `src/components/admin/transactions/*` (`7` berkas modular) serta perbarui `src/styles/admin-transactions.css`.
5. Catat di `CHANGELOG.md`, tulis `docs/reports/2026-12-13-phase6c-admin-shell-dashboard-users-transactions.md`, dan verifikasi `wc -l <= 300`, `oxlint`, serta `npm run build`.

## Di luar cakupan
- Tidak menyentuh `AdminFinancialsPage` (Batch 6D-1), `AdminPricingPage` (Batch 6D-2), maupun halaman Batch 6E & 6F.
- Tidak mengubah migrasi DB atau Edge Functions (sudah ditangani Batch 6B pada commit `65c5435`).

## Kriteria selesai
1. Seluruh berkas `.ts`/`.tsx` baru & diubah di Batch 6C berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` `avatar_url`, dan `0` `#hex`.
2. `npm run lint` mengembalikan `0 warnings, 0 errors` dan `npm run build` selesai kode `0`.
3. `git status --short` hanya berisi allowlist Batch 6C dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan batch & eksekusi Batch 6C)
