# Laporan Implementasi Fase 5 Batch 5C: Riwayat Tagihan & Mutasi AI Credits

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/047-asisten-to-frontend-phase5c-transaction-coin-ledger.md`](../handoff/047-asisten-to-frontend-phase5c-transaction-coin-ledger.md) *(Status: `done`)*
- **Baseline Commit:** `b521ef3` (`fix(profile): phase 5 batch 5b profile hub, skin preferences, billing info & notifications`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](./2026-12-12-phase5-profile-billing-privacy-faq-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 5C menutup perbaikan integritas ledger finansial & AI Credits (`[ACC-06]`, `[ACC-13]`), membersihkan tautan usang, hex hardcoded `#127a75`, `14` inline `style={{}}` statis, kelas CSS mati, dan kosakata Invarian 23 (`[ACC-17]`–`[ACC-19]` cakupan 5C), menutup `3` warning `oxlint` (`8` → `5` tersisa di repo), serta memecah [`TransactionHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx) (`552` → `265` baris) dan [`CoinHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx) (`552` → `292` baris) menjadi `10` berkas `.ts`/`.tsx` di bawah **`<= 300` baris**.

---

## 2. Ringkasan Perbaikan per Area

### A. Utilitas WIB & Ledger + Primitif CSS Cluv
1. **[`src/utils/ledgerFormatters.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts) (`79` baris — `[ACC-13]`):**
   - Memusatkan `formatWibShortDate`, `formatWibBriefDate`, `formatIdrCurrency`, dan `groupByWibMonth` dengan zona waktu tetap `Asia/Jakarta` (memanfaatkan `getWibDateParts` dari `wibTime.ts`) beserta guard `NaN`.
2. **[`src/utils/invoiceHistoryHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/invoiceHistoryHelpers.ts) (`131` baris — `[ACC-13]`):**
   - Mendukung resolusi status client-expired (`UNPAID` lewat `expired_at` → `EXPIRED`), `SETTLEMENT_PENDING`, & `REFUND`, judul paket akurat (`GLOW` vs `PRO`/`PREMIUM`), pemisahan `amount_idr` vs `total_amount_idr` (+ biaya gateway), serta filter/pencarian tanpa bug `'skincluv pro'.includes(q)`.
3. **[`src/utils/coinLedgerHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/coinLedgerHelpers.ts) (`76` baris — `[ACC-06]`, `[ACC-13]`):**
   - Menentukan arah mutasi berdasarkan nilai riil `amount` (`> 0` masuk, `< 0` keluar, `0` netral) sehingga `admin_adjustment` negatif tidak lagi dibalik menjadi pemasukan `+Credits` maupun memunculkan tanda `-0`.
   - Mengevaluasi `type === 'mission_reward'`, catatan pengembalian/refund, `admin_adjustment`, dan penggunaan AI secara berurutan agar judul misi tidak terbajak oleh kata `'wajah'`/`'komposisi'`/`'chat'`, sekaligus mengganti `'Refund: AI provider error'` dengan teks Indonesia yang jelas.
4. **[`src/styles/cluv/components/cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css) & [`src/components/ledger/LedgerFilterControls.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/LedgerFilterControls.tsx) (`197` baris — `[ACC-17]`, `[ACC-18]`, `[ACC-20]`):**
   - Menambahkan 5 rule token-only (`CSS_HEX_CLEAN`: `.cluv-filter-dropdown-menu.is-align-right`, `.cluv-dot-indicator.is-refund`, `.cluv-receipt-hero-amount`, `.cluv-btn.cluv-receipt-copy-btn`, `.cluv-receipt-code`) dan mengekstrak kontrol filter desktop/mobile (`Escape` + click-outside) agar tidak terduplikasi.

### B. Riwayat Tagihan (`TransactionHistoryPage`)
- **[`useTransactionHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useTransactionHistory.ts) (`185` baris)**, **[`InvoiceDetailSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/InvoiceDetailSheet.tsx) (`219` baris)**, & **[`TransactionHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx) (`552` → `265` baris):**
  - Menggunakan `PUBLIC_INVOICE_SELECT` (tanpa kolom admin `admin_notes`/`settled_by`/`settlement_type`), `.limit(100)`, `reqSeqRef`/unmount guard, reset state saat logout, serta UI `<Alert>` + tombol retry saat gagal muat.
  - Menambahkan tombol **Cek Status Pembayaran** / **Cek Status Aktivasi** yang memanggil `verifyPaymentAndSyncAccount` (`src/lib/paymentVerification.ts`) lalu menyinkronkan invoice, badge `SETTLEMENT_PENDING`, dan store langganan/saldo.
  - Menyembunyikan `"Bayar Sekarang"` pada invoice kedaluwarsa, menautkan ke `/paket` (bukan `/pricing`), memperbaiki `Toast` error salin agar memakai `variant="error"`, dan menghapus unused import `Link` & `ChevronDown`.

### C. Riwayat Mutasi AI Credits (`CoinHistoryPage`)
- **[`useCoinHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useCoinHistory.ts) (`102` baris)**, **[`CoinDetailSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/CoinDetailSheet.tsx) (`121` baris)**, & **[`CoinHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx) (`552` → `292` baris):**
  - Menjumlahkan `totalIncome`, `totalExpense`, `creditCount`, dan `debitCount` secara akurat via `getCoinDirection(t.amount)` dengan `.limit(200)`, sequence guard, reset logout, & UI error retry.
  - Menegakkan `.cluv-tabular-nums` pada saldo & mutasi, mengganti label ke terminologi kanonikal Invarian 23 (`"Riwayat Mutasi AI Credits"`, `"PEMASUKAN AI CREDITS"`, `"PENGELUARAN AI CREDITS"`), menghapus seluruh inline style statis & hex `#127a75`, memperbaiki `Toast` error, dan menghapus unused `useNavigate`/`navigate`.

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

Seluruh `10` berkas `.ts`/`.tsx` Batch 5C memenuhi batas ketat **`<= 300` baris**:

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/utils/ledgerFormatters.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts) | `79` | Lulus *(baru)* |
| [`src/utils/invoiceHistoryHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/invoiceHistoryHelpers.ts) | `131` | Lulus *(baru)* |
| [`src/utils/coinLedgerHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/coinLedgerHelpers.ts) | `76` | Lulus *(baru)* |
| [`src/hooks/useTransactionHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useTransactionHistory.ts) | `185` | Lulus *(baru)* |
| [`src/hooks/useCoinHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useCoinHistory.ts) | `102` | Lulus *(baru)* |
| [`src/components/ledger/LedgerFilterControls.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/LedgerFilterControls.tsx) | `197` | Lulus *(baru)* |
| [`src/components/ledger/InvoiceDetailSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/InvoiceDetailSheet.tsx) | `219` | Lulus *(baru)* |
| [`src/components/ledger/CoinDetailSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ledger/CoinDetailSheet.tsx) | `121` | Lulus *(baru)* |
| [`src/pages/app/TransactionHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx) | `265` | Lulus *(turun dari `552`)* |
| [`src/pages/app/CoinHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx) | `292` | Lulus *(turun dari `552`)* |
| **Total 10 berkas `.ts`/`.tsx`** | **`1667`** | **10/10 Lulus (`76–292` baris)** |

---

## 4. Bukti Verifikasi Perintah (Pasca-Suntingan Akhir)

1. **Linter (`npm run lint` / `oxlint`):**
   - `Found 5 warnings and 0 errors. Finished in 338ms on 210 files with 104 rules using 2 threads.`
   - `0` error di seluruh repository; `0` warning di seluruh `10` berkas Batch 5C; `5` warning tersisa seluruhnya berada di berkas target Batch 5D (`PrivacyCenterPage` ×3, `AppFaqPage` ×2).
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Exit code `0`, `✓ built in 2.98s`, `PWA v1.3.0`, `precache 101 entries (2862.28 KiB)`, dan `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk teramati: `LedgerFilterControls` (`4.89 kB | gzip: 1.65 kB`), `CoinHistoryPage` (`11.89 kB | gzip: 3.59 kB`), `TransactionHistoryPage` (`14.28 kB | gzip: 4.47 kB`).
3. **Guardrail Statis & CSS:**
   - `grep -En` pada seluruh `10` berkas Batch 5C mengembalikan `BATCH5C_GUARDRAILS_CLEAN` (`0` kemunculan `/pricing`, `'skincluv pro'.includes`, `cluv-pt-1`, `cluv-mr-1`, `as any`, `style={{`, hex `#`, `PEMASUKAN KREDIT`, `PENGGUNAAN KREDIT`, maupun `Riwayat Kredit`).
   - Diff `src/styles/cluv/` mengembalikan `CSS_HEX_CLEAN`.

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Karena tidak tersedianya `.env.local`, CLI `supabase`, dan CLI `deno` secara lokal, kueri database live (`tripay_invoices`, `coin_transactions`), panggilan Edge Function `tripay-check-status`, serta uji interaksi browser/WebView (pencarian, dropdown keyboard, dan salin clipboard) **belum dijalankan di runtime live**.
2. Berkas Batch 5D (`PrivacyCenterPage`, `AppFaqPage`) tidak disentuh sesuai Handoff 047.
