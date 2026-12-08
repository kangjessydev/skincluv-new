# Brief: Fase 1A — Query Guard Admin (Anti-OOM) & Penutup Modal Escape

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase1a-admin-query-guard-and-escape.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui untuk eksekusi bertahap per fase)
- **Rujukan:** [014-inspektur-to-frontend-unbounded-queries-and-a11y.md](./014-inspektur-to-frontend-unbounded-queries-and-a11y.md)

## Tujuan
Menerapkan pembatasan pengambilan data (anti-OOM) dan dukungan penutupan modal via tombol `Escape` pada 3 halaman panel Admin (`AdminFinancialsPage`, `AdminUsersPage`, `AdminTransactionsPage`).

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [AGENTS.md](../../AGENTS.md), dan [Handoff 014](./014-inspektur-to-frontend-unbounded-queries-and-a11y.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Prasyarat lingkungan VM:** Pastikan `node_modules/` sudah terpasang (`npm install` jika belum ada) sebelum menjalankan verifikasi `npm run build` dan `npm run lint`.
- **Phase-Gating:** Handoff 014 dipecah menjadi Brief `016` (Fase 1A, 3 file admin) dan Brief `017` (Fase 1B, 3 file user app & modal global) agar tidak melanggar batas <= 3 file per sesi.

## Yang diminta
1. **[`src/pages/admin/AdminFinancialsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L186-L209)**:
   - Batasi query `ai_request_logs` dan `tripay_invoices` secara adaptif mengikuti rentang waktu aktif `periodRange` (mencakup periode pembanding MoM dan grafik tren bulanan agar metrik periode tidak rusak, bukan potong statis 30 hari) serta tambahkan *safety cap* `.limit(...)` yang aman dan penanda/notifikasi ringan di UI bila data terpotong batas.
   - Pastikan kalkulasi WAC pada `provider_balances` dan `provider_deposits` (Invarian 17) tetap akurat dan utuh 100%.
   - Tambahkan listener keyboard `Escape` untuk menutup modal aktif: modal Topup (`showTopupModal`), modal Vendor (`showVendorModal`), dan modal Hapus Deposit (`depositToDelete`, hormati guard `isDeletingDeposit`).
2. **[`src/pages/admin/AdminUsersPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L92-L97)**:
   - Batasi query `profiles` (misalnya `.limit(200)` + dukungan tombol/aksi muat lebih banyak bila diperlukan), lalu batasi query `active_subscriptions`, `coin_balances`, dan `user_roles` hanya untuk `user_id` yang termuat (`.in('user_id', profileIds)`).
   - Tambahkan listener keyboard `Escape` untuk menutup modal aktif: Adjust Credit (`adjustCoinUser`), Manage Role (`roleModalUser`), dan CS Summary (`csSummaryUser`, hormati guard `!isLoadingCsSummary`).
3. **[`src/pages/admin/AdminTransactionsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L81-L108)**:
   - Batasi query `tripay_invoices` (misalnya `.limit(200)` + dukungan muat lebih banyak bila diperlukan) serta pastikan state pemuatan tetap konsisten.
   - Tambahkan listener keyboard `Escape` untuk menutup modal Detail Invoice (`selectedInvoice`) dan Create Manual Pass (`showCreatePassModal`).

## Di luar cakupan
- Dilarang mengubah skema tabel Supabase, RLS, atau fungsi RPC backend.
- Dilarang mengubah rumus/sumber valuasi WAC pada financial ledger (`provider_balances` / `provider_deposits`).
- Dilarang menyentuh file Fase 1B (`DashboardPage.tsx`, `AppFaqPage.tsx`, `CoinConfirmModal.tsx`) maupun file Fase 2 (`AdminModelsPage.tsx`, `supabase/functions/invoke-ai/index.ts`).

## Kriteria selesai
- Seluruh query pada 3 halaman admin di atas terbukti memiliki batas pengambilan data yang aman (`file:baris` / diff).
- Seluruh modal di 3 halaman admin dapat ditutup dengan menekan tombol `Escape`.
- Tetap patuh Cluv Framework (0 warna hex hardcoded, 0 inline style tata letak/warna baru).
- `npm run build` (`tsc -b && vite build`) dan `npm run lint` lulus dengan 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, dan status Brief `016` diubah ke `done`.

## Pertanyaan terbuka
- Tidak ada (seluruh keputusan teknis sudah selaras dengan Handoff 014 dan persetujuan user).
