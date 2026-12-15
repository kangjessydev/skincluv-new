# Handoff 027: role-inspektur → role-frontend

- **Dari:** role-inspektur   **Untuk:** role-frontend
- **Tanggal:** 2026-12-07
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** Fase 6C/6D-1 modular refactor (terverifikasi pada 8 komponen modal di `src/components/admin/financials/`, `src/components/admin/transactions/`, `src/components/admin/users/` + dikunci oleh regression test `tests/repoInvariants.test.ts`)
- **Prioritas:** rendah (opsional / non-blocking)

## Masalah / kebutuhan
Audit verifikasi final pasca Fase A–F (`2026-12-07`) mengonfirmasi bahwa seluruh modal dan drawer pada cakupan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) (`ChatbotPage` + 7 halaman admin) sudah mendukung penutupan `Escape` serta atribut semantik `role="dialog" aria-modal="true" aria-label`. Namun, 3 halaman admin dari gelombang lebih awal ([Brief 016](./016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md)) baru memiliki listener keyboard `Escape` dan belum memiliki atribut semantik dialog (`role="dialog"`, `aria-modal="true"`, `aria-label`) pada ke-8 kotak modalnya.

## Bukti
1. **[`src/pages/admin/AdminFinancialsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx)** (sudah memiliki listener `Escape` di `L190-L204`, belum ada `role="dialog"`):
   - Modal Catat/Edit Deposit Provider (`L2040`: `<div className="topup-modal-card" ...>`).
   - Modal Daftarkan Vendor Baru (`L2250`: `<div className="topup-modal-card" ...>`).
   - Modal Konfirmasi Hapus Deposit (`L2377-L2390`: kotak modal konfirmasi hapus dengan inline `background: '#ffffff'` warisan pra-hardening di `L2379`).
2. **[`src/pages/admin/AdminTransactionsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx)** (sudah memiliki listener `Escape` di `L82-L97`, belum ada `role="dialog"`):
   - Modal Detail Tagihan Transaksi (`L685`: `<div className="cluv-modal-box is-lg" ...>`).
   - Modal Aktivasi Pass Manual Langsung (`L952`: `<div className="cluv-modal-box" ...>`).
3. **[`src/pages/admin/AdminUsersPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx)** (sudah memiliki listener `Escape` di `L85-L99`, belum ada `role="dialog"`):
   - Modal Koreksi Saldo Credits (`L691`: `<div className="cluv-modal-box is-sm" ...>`).
   - Modal Kelola Hak Akses Role (`L804`: `<div className="cluv-modal-box is-md" ...>`).
   - Modal CS Summary / Ringkasan Akun Aman (`L962-L966`: `<div className="cluv-modal-box is-lg" ...>`).

## Tindakan yang disarankan
- *(Cakupan tepat 3 file — langsung memenuhi batas Phase-Gating ≤ 3 file apabila user menyetujui eksekusi.)*
1. Tambahkan `role="dialog"`, `aria-modal="true"`, dan `aria-label` yang deskriptif pada seluruh 8 kotak modal di `AdminFinancialsPage.tsx`, `AdminTransactionsPage.tsx`, dan `AdminUsersPage.tsx`.
2. Opsional pembersihan kecil: ganti `background: '#ffffff'` warisan pada kotak modal hapus di `AdminFinancialsPage.tsx:2379` dengan token CSS `var(--cluv-surface)`.

## Di luar cakupan
- Dilarang mengubah kalkulasi WAC (`provider_balances`/`provider_deposits`), query guard `.limit()`, logika settle Tripay, maupun RPC CS aman (Invarian 16 & 17).
- Dilarang menyentuh [Handoff 013 Bagian B](./013-inspektur-to-frontend-dummy-cleanup-and-landing.md).

## Kriteria selesai
- Seluruh 8 kotak modal di 3 file memiliki `role="dialog"`, `aria-modal="true"`, dan `aria-label`.
- `npx oxlint` pada ketiga file melaporkan 0 warning/error; `npm run build && npm run lint` lulus 0 error.

## Disetujui user
ya (penutupan administratif disetujui 2026-12-15)
