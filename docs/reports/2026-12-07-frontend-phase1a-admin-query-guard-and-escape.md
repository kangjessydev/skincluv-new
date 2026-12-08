# Laporan: `/role-frontend` — Fase 1A: Query Guard Admin (Anti-OOM) & Penutup Modal `Escape`

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md](../handoff/016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md) (rujukan induk: [014-inspektur-to-frontend-unbounded-queries-and-a11y.md](../handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md))
- **Mode:** normal

## Ringkasan
Menuntaskan seluruh cakupan Brief `016` (Fase 1A) pada 3 halaman panel Admin untuk mencegah *Out-of-Memory* (OOM) akibat *unbounded queries* sekaligus memastikan seluruh modal dialog di ketiga halaman tersebut dapat ditutup melalui tombol keyboard `Escape` sesuai Vercel Web Interface Guidelines (`anti-ai-slop-ui.md`).

## Yang dikerjakan
1. **[`src/pages/admin/AdminFinancialsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx)**:
   - Menambahkan konstanta batas aman `MAX_FINANCIAL_LOGS = 2000` & `MAX_FINANCIAL_INVOICES = 1000` ([baris 122–123](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L122-L123)) dan state `truncationNotice` ([baris 134–137](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L134-L137)).
   - Menambahkan `queryWindow` (`useMemo`, [baris 207–244](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L207-L244)) yang menghitung tanggal awal query secara adaptif mencakup periode aktif, periode pembanding MoM, serta jendela 31 hari untuk burn rate & 3 hari buffer invoice.
   - Menerapkan `.limit(MAX_FINANCIAL_LOGS)` & `.gte('created_at', queryWindow.logsStartIso)` pada `ai_request_logs`, serta `.limit(MAX_FINANCIAL_INVOICES)` & `.gte('created_at', queryWindow.invoicesStartIso)` pada `tripay_invoices` ([baris 249–284](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L249-L284)). Query `provider_deposits` dan `provider_balances` (WAC Invarian 17) dipertahankan utuh.
   - Menambahkan banner peringatan Cluv `.cluv-alert.is-warning.is-compact.cluv-mt-3` ketika batas data tercapai ([baris 1194–1208](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L1194-L1208)).
   - Menambahkan listener `Escape` untuk modal Hapus Deposit, Vendor, dan Topup ([baris 190–204](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L190-L204)).
2. **[`src/pages/admin/AdminUsersPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx)**:
   - Membatasi query `profiles` dengan `.limit(usersLimit)` (`USERS_PAGE_SIZE = 200`, `{ count: 'exact' }`) serta memuat `active_subscriptions`, `coin_balances`, dan `user_roles` secara paralel per chunk `USER_IN_CHUNK_SIZE = 100` via `.in('user_id', ids)` ([baris 35–44, 123–183](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L123-L183)).
   - Menambahkan footer informasi jumlah data & tombol muat `USERS_PAGE_SIZE` pengguna lagi memakai kelas Cluv kanonikal ([baris 660–676](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L660-L676)).
   - Menambahkan listener `Escape` untuk modal Adjust Credit, Role, dan CS Summary ([baris 85–99](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L85-L99)).
3. **[`src/pages/admin/AdminTransactionsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx)**:
   - Membatasi query `tripay_invoices` dengan `.limit(invoicesLimit)` (`INVOICES_PAGE_SIZE = 200`, `{ count: 'exact' }`) ([baris 51, 102–144](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L102-L144)).
   - Menambahkan footer informasi jumlah data & tombol muat `INVOICES_PAGE_SIZE` transaksi lagi memakai kelas Cluv kanonikal ([baris 654–670](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L654-L670)).
   - Menambahkan listener `Escape` untuk modal Settle Confirm, Detail Invoice, dan Create Manual Pass ([baris 83–97](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L83-L97)).

## Hasil Verifikasi Build, Lint, & Audit CSS
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005 modules transformed`, `✓ built in 2.69s`).
- **`npm run lint` (`oxlint`)**:
  - Keseluruhan proyek (103 file): **0 error**, 20 warning bawaan di file lain yang tidak disentuh.
  - Pada 3 file yang diubah (`npx oxlint src/pages/admin/AdminFinancialsPage.tsx src/pages/admin/AdminUsersPage.tsx src/pages/admin/AdminTransactionsPage.tsx`): **0 warning, 0 error**.
- **Pemeriksaan Invarian Cluv**: `git diff src/pages/admin/ | grep -E "^\+.*(#[0-9a-fA-F]{3,8}|style=\{\{)"` → **0 hasil** (0 hex hardcoded baru, 0 inline style baru).

## Checklist SOP (`role-frontend`)
- [x] **Context Guard & Phase-Gating**: Patuh (hanya mengubah tepat 3 file kode di cakupan Brief `016`; tidak menyentuh file Brief `017` maupun `018`).
- [x] **Cluv Framework & Zero Hardcoded Hex/Inline Style**: Patuh (memakai `.cluv-alert.is-warning.is-compact`, `.cluv-flex-between`, `.cluv-caption`, `.cluv-text-muted`, `.cluv-tabular-nums`, `.cluv-btn.is-outline.is-sm`).
- [x] **Aksesibilitas Keyboard & Tabular Nums**: Patuh (tombol `Escape` menutup modal sambil menghormati state loading; counter angka memakai `.cluv-tabular-nums`).
- [x] **Invarian 17 (WAC Finansial) & Batas Domain**: Patuh (`provider_balances` & `provider_deposits` tidak diubah; skema DB/RPC tidak disentuh).
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada rute atau halaman baru.

## Perubahan
- File kode diubah (3 file):
  - `src/pages/admin/AdminFinancialsPage.tsx`: +122 / -24 baris
  - `src/pages/admin/AdminUsersPage.tsx`: +106 / -22 baris
  - `src/pages/admin/AdminTransactionsPage.tsx`: +49 / -4 baris
  - *(Total 3 file: `+277` / `-50` baris)*
- File dokumentasi diperbarui: `docs/handoff/016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md` (`Status: done`), `CHANGELOG.md`.
- Efek samping build/install lokal: `package-lock.json` (9 baris `peer: true` dihapus otomatis oleh `npm install`) dan artefak kompilasi `vite.config.d.ts` dari `tsc -b`.
- Dipakai ulang: komponen CSS Cluv eksisting (`.cluv-alert`, `.cluv-btn`, `.cluv-tabular-nums`, utility layout). Tidak membuat file/komponen CSS baru.

## Belum terverifikasi
- Uji klik langsung pada browser terhadap data Supabase riil belum dijalankan di VM ini karena `.env.local` tidak tersedia di sandbox (kredensial privat tidak dibawa ke repo sesuai keamanan).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menambahkan `showSettleConfirm` pada urutan prioritas handler `Escape` di `AdminTransactionsPage.tsx` | Modal konfirmasi settle berada di atas modal detail invoice sehingga `Escape` harus menutup dialog teratas lebih dahulu | Ya (selaras instruksi Escape modal Brief `016`) |

## Handoff yang dibuat
- Tidak membuat handoff baru; Brief [016](../handoff/016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md) ditutup ke `done`. Handoff induk [014](../handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md) tetap `open` sampai Fase 1B ([Brief 017](../handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md)) diselesaikan.

## Rangkuman sesi
Fase 1A (`Brief 016`) selesai dan lulus kompilasi TypeScript, Vite production build, dan Oxlint 0 error. Langkah berikutnya: jalankan **`/role-frontend`** untuk mengeksekusi **[Brief 017](file:///home/antigravity/kangjessydev/skincluv-new/docs/handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md)** (Fase 1B).
