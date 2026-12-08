# Brief: Fase C — Akurasi KPI Total Exact Count di `AdminUsersPage` & `AdminTransactionsPage`

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase-c-admin-kpi-exact-counts.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)

## Tujuan
Menyelaraskan kartu KPI total pada `AdminUsersPage` dan `AdminTransactionsPage` agar menampilkan jumlah total aktual dari database (`totalUsersCount` & `totalInvoicesCount`) serta memberi keterangan transparan untuk metrik turunan berbasis sampel ketika data melebihi batas paginasi (`> 200` baris).

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [CLUV_FRAMEWORK_CHEATSHEET.md](../frontend/CLUV_FRAMEWORK_CHEATSHEET.md), dan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan tepat 2 file (`AdminUsersPage.tsx`, `AdminTransactionsPage.tsx`).

## Yang diminta
1. **[`src/pages/admin/AdminUsersPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L219-L227)**:
   - Gunakan `totalUsersCount ?? users.length` untuk nilai KPI `Total Pengguna` agar akurat meskipun data melebihi `usersLimit` (`200`).
   - Saat `hasMoreUsers === true`, tampilkan keterangan ringkas & transparan pada label/subteks metrik turunan (`paidUsers`, `freeUsers`, `totalCoinsCirculating`, `adminCount`, misalnya *"dari {users.length} dimuat"*) menggunakan class Cluv eksisting.
2. **[`src/pages/admin/AdminTransactionsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L279-L296)**:
   - Gunakan `totalInvoicesCount ?? invoices.length` untuk nilai KPI `Total Transaksi` agar akurat meskipun data melebihi `invoicesLimit` (`200`).
   - Saat `hasMoreInvoices === true`, tampilkan keterangan ringkas & transparan pada metrik turunan (`paidCount`, `totalRevenue`, `conversionRate`, misalnya *"dari {invoices.length} dimuat"*) menggunakan class Cluv eksisting.

## Di luar cakupan
- Dilarang mengubah skema database, RPC, atau menghapus batas paginasi `.limit(200)`.
- Dilarang menambahkan warna hex hardcoded, inline style baru, atau class CSS baru.

## Kriteria selesai
- Kartu KPI total di `AdminUsersPage` dan `AdminTransactionsPage` memakai `totalUsersCount` dan `totalInvoicesCount` sebagai sumber utama.
- Metrik turunan menampilkan penanda jelas saat `hasMoreUsers` / `hasMoreInvoices` bernilai `true`.
- 0 warna hex hardcoded baru & 0 inline style baru.
- `npx oxlint` pada kedua file 0 warning/error; `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `023` diubah ke `done`, dan perubahan di-commit serta di-push ke `origin/main`.

## Pertanyaan terbuka
- Tidak ada.
