# Handoff 014: role-inspektur → role-frontend

- **Dari:** role-inspektur
- **Untuk:** role-frontend
- **Tanggal:** 2026-11-28
- **Status:** done (Tuntas via Brief 016 Fase 1A & Brief 017 Fase 1B)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Terdapat query database tanpa batas (`.limit()` atau filter tanggal) di 4 halaman admin (`AdminFinancialsPage`, `AdminUsersPage`, `AdminTransactionsPage`) yang berisiko membuat tab browser mengalami Out of Memory (OOM) atau macet saat volume data riil membesar. Selain itu, ditemukan kebocoran istilah legacy "koin" di `DashboardPage` dan `AppFaqPage`, serta backdrop modal yang belum mendukung penutupan via tombol Escape keyboard (aksesibilitas).

## Bukti
1. [src/pages/admin/AdminFinancialsPage.tsx:188-205](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminFinancialsPage.tsx#L188-L205): Query `ai_request_logs` mengambil semua data seumur hidup tanpa `.limit()` dan tanpa `.gte('created_at', ...)`.
2. [src/pages/admin/AdminFinancialsPage.tsx:206-209](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminFinancialsPage.tsx#L206-L209): Query `tripay_invoices` tanpa batas limit.
3. [src/pages/admin/AdminUsersPage.tsx:93](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminUsersPage.tsx#L93): Query `profiles` tanpa batas limit.
4. [src/pages/admin/AdminTransactionsPage.tsx:82-108](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminTransactionsPage.tsx#L82-L108): Query `tripay_invoices` tanpa limit pagination.
5. [src/pages/app/DashboardPage.tsx:1163](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/app/DashboardPage.tsx#L1163): Menulis `"Mutasi saldo koin masuk & terpakai"` (bukan `"AI Credits"`).
6. [src/pages/app/AppFaqPage.tsx:276](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/app/AppFaqPage.tsx#L276): Menulis `"saldo koin permanen"` (bukan `"AI Credits"`).

## Tindakan yang disarankan
1. Pasang default batas tanggal 30 hari terakhir atau batasi `.limit(200)` pada query admin log dan riwayat transaksi.
2. Perbarui teks di `DashboardPage.tsx` dan `AppFaqPage.tsx` agar menggunakan istilah kanonikal "AI Credits" sesuai Invarian 23.
3. Tambahkan listener keyboard `Escape` pada komponen modal overlay agar mematuhi Vercel Web Interface Guidelines.

## Di luar cakupan
- Dilarang mengubah skema tabel Supabase atau RPC backend.
- Dilarang mengubah logika perhitungan WAC pada financial ledger.

## Kriteria selesai
- Seluruh query admin memiliki batas pengambilan data yang aman.
- Tidak ada kata "koin" yang tampil di antarmuka pengguna (`src/pages/app/`).
- Build bersih via `tsc -b && vite build`.

## Disetujui user
ya (dipecah sesuai Phase-Gating ke Brief 016 & Brief 017)
