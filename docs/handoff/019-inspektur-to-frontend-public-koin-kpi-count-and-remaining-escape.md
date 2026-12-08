# Handoff 019: role-inspektur → role-frontend

- **Dari:** role-inspektur   **Untuk:** role-frontend
- **Tanggal:** 2026-12-07
- **Status:** done (Tuntas via Brief 022–026; penutup: docs/reports/2026-12-07-frontend-phase-f-admin-modals-escape-batch3.md)  <!-- open → accepted → done | rejected -->
- **Prioritas:** sedang

## Masalah / kebutuhan
Audit verifikasi pasca-hardening (`2026-12-07`) menemukan tiga sisa celah frontend non-kritis: (1) 2 kemunculan istilah legacy `"koin"` di halaman publik (`DownloadPage.tsx` dan `TermsPage.tsx`), (2) kartu KPI total di `AdminUsersPage.tsx` dan `AdminTransactionsPage.tsx` yang menghitung jumlah baris termuat (`<= 200`) alih-alih jumlah total database dari `{ count: 'exact' }`, serta (3) 2 drawer di `ChatbotPage.tsx` dan 7 modal admin lainnya yang belum memiliki penutupan tombol keyboard `Escape`.

## Bukti
1. **Istilah `"koin"` di halaman publik (Invarian 23):**
   - [`src/pages/public/DownloadPage.tsx:21`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/DownloadPage.tsx#L21): `q: 'Apakah semua data profil dan koin saya tetap tersinkronisasi?'` (sementara jawaban di baris `22` sudah menulis `saldo Credits`).
   - [`src/pages/public/TermsPage.tsx:240`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/TermsPage.tsx#L240): `...atau manipulasi kuota dan saldo koin secara tidak sah.`
2. **Akurasi total KPI saat data > 200 baris:**
   - [`src/pages/admin/AdminUsersPage.tsx:220`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L220): `const totalUsers = users.length` (sementara `totalUsersCount` sudah tersedia dari query `{ count: 'exact' }`).
   - [`src/pages/admin/AdminTransactionsPage.tsx:280`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L280): `const total = invoices.length` (sementara `totalInvoicesCount` sudah tersedia dari `{ count: 'exact' }`).
3. **Overlay modal/drawer tanpa handler keyboard `Escape`:**
   - [`src/pages/app/ChatbotPage.tsx:829, 974`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L829) (`cluv-chat-drawer-overlay` untuk Memory & History drawer).
   - 7 halaman admin: [`AdminAuditLogsPage.tsx:487`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminAuditLogsPage.tsx#L487), [`AdminHandbookPage.tsx:665, 848`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminHandbookPage.tsx#L665), [`AdminKnowledgeBasePage.tsx:440`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminKnowledgeBasePage.tsx#L440), [`AdminLogsPage.tsx:548`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx#L548), [`AdminPricingPage.tsx:588`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L588), [`AdminProductFormulasPage.tsx:287`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx#L287), [`AdminTrainingDatasetsPage.tsx:404`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTrainingDatasetsPage.tsx#L404).

## Tindakan yang disarankan
- **Catatan Phase-Gating wajib:** Karena tiket ini menyentuh lebih dari 3 file, panggil `/role-asisten` terlebih dahulu untuk memecahnya ke brief <= 3 file per sesi jika user menyetujui eksekusinya.
1. Ubah istilah `"koin"` di `DownloadPage.tsx:21` dan `TermsPage.tsx:240` menjadi `"AI Credits"` / `"saldo AI Credits"`.
2. Tampilkan `totalUsersCount` (atau beri label eksplisit *sampel termuat*) pada kartu KPI `AdminUsersPage.tsx` dan `AdminTransactionsPage.tsx` agar tidak menyesatkan saat data melebihi `200` baris.
3. Tambahkan listener keyboard `Escape` + atribut `role="dialog" aria-modal="true"` pada drawer `ChatbotPage.tsx` dan 7 modal admin tersebut secara bertahap.

## Di luar cakupan
- Dilarang mengubah teks resmi Landing Page & nomor WhatsApp pada [Handoff 013 Bagian B](./013-inspektur-to-frontend-dummy-cleanup-and-landing.md).
- Dilarang mengubah skema tabel/kolom database legacy (`coin_balances`, `coin_transactions`, sesuai Invarian 23).

## Kriteria selesai
- `grep -rni "koin" src/pages/` tidak menyisakan istilah `"koin"` pada teks tampilan publik maupun aplikasi pengguna.
- Kartu KPI di `AdminUsersPage` dan `AdminTransactionsPage` mencerminkan jumlah total atau keterangan cakupan data secara akurat.
- Seluruh modal/drawer terkait dapat ditutup via `Escape`, dan `npm run build && npm run lint` lulus 0 error.

## Disetujui user
ya (dipecah sesuai Phase-Gating ke Brief 022, 023, 024, 025, & 026 — Opsi 1)
