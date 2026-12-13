# Handoff: role-asisten → role-frontend (Fase 5 Batch 5C: Hardening & Modularisasi Riwayat Tagihan & Mutasi AI Credits)

- **Dari:** role-asisten   **Untuk:** role-frontend (moderator eksekusi Fase 5 Batch 5C)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase5c-transaction-coin-ledger.md`](../reports/2026-12-13-phase5c-transaction-coin-ledger.md) (`oxlint`: `5` warnings pre-existing Batch 5D / `0` warnings Batch 5C / `0` errors; `tsc -b && vite build` exit `0`)
- **Prioritas:** tinggi (P0/P1: Pembalikan `admin_adjustment` negatif menjadi `+Credits`, search broken `'skincluv pro'`, salah klasifikasi `REFUND`, `.select('*')` kolom admin `tripay_invoices`, tombol bayar aktif saat expired & absen tombol `Cek Status`, hijacking judul misi, zona WIB, `Toast` error hijau, tautan `/pricing`, `#127a75` hex & 14 inline `style={{}}`, 3 warning `oxlint`, & pemecahan file `> 300` baris)

## Masalah / kebutuhan
Menutup temuan `[ACC-06]`, `[ACC-13]`, serta `[ACC-17]`, `[ACC-18]`, `[ACC-19]`, dan `[ACC-20]` untuk cakupan riwayat tagihan (`TransactionHistoryPage`) dan mutasi AI Credits (`CoinHistoryPage`) dari [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](../reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md).

## Bukti
- `src/pages/app/TransactionHistoryPage.tsx:2, 13, 68-109, 115-167, 258, 279, 343, 358-405, 425-549`
- `src/pages/app/CoinHistoryPage.tsx:2, 34, 41, 67-125, 136-159, 205, 220, 263-288, 361-401, 436-549`

## Tindakan yang disarankan (Diff Allowlist Batch 5C)
1. **CSS Cluv Minimal:** `src/styles/cluv/components/cards.css`.
2. **Utils & Hooks (`≤ 300` baris):** `src/utils/ledgerFormatters.ts`, `src/utils/invoiceHistoryHelpers.ts`, `src/utils/coinLedgerHelpers.ts`, `src/hooks/useTransactionHistory.ts`, `src/hooks/useCoinHistory.ts`.
3. **Komponen Ledger (`≤ 300` baris):** `src/components/ledger/LedgerFilterControls.tsx`, `src/components/ledger/InvoiceDetailSheet.tsx`, `src/components/ledger/CoinDetailSheet.tsx`.
4. **Halaman Ramping (`≤ 300` baris):** `src/pages/app/TransactionHistoryPage.tsx`, `src/pages/app/CoinHistoryPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/handoff/047-asisten-to-frontend-phase5c-transaction-coin-ledger.md`, `docs/reports/2026-12-13-phase5c-transaction-coin-ledger.md`.

## Di luar cakupan
- Tidak menyentuh `PrivacyCenterPage`, `AppFaqPage`, `CheckoutPage`, `PaymentSuccessPage`, atau `Edge Functions`.

## Kriteria selesai
- Semua `10` berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npm run lint` `0 errors`, `0` warning pada berkas Batch 5C (sisa `≤ 5` warning hanya di berkas Batch 5D).
- `npm run build` (`tsc -b && vite build`) exit `0` tanpa `vite.config.d.ts`.
- Bebas `/pricing`, `'skincluv pro'.includes`, `cluv-pt-1`, `cluv-mr-1`, `as any`, inline `style={{}}`, hex hardcoded baru, dan diksi lama (`PEMASUKAN KREDIT`, `PENGGUNAAN KREDIT`, `Riwayat Kredit`).

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 5B & eksekusi Batch 5C)
