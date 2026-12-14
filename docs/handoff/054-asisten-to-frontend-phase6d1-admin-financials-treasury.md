# Handoff: role-asisten → role-frontend (Fase 6 Batch 6D-1: Admin Financials & Treasury Dual-Track)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6d1-admin-financials-treasury.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6d1-admin-financials-treasury.md)
- **Prioritas:** tinggi (P0/P1 Admin Financials, Treasury Dual-Track & Modularisasi `<= 300` Baris)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) untuk [`AdminFinancialsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminFinancialsPage.tsx) (`2.583` baris), [`admin-financials.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-financials.css) (`1.296` baris), dan [`database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts), sekaligus menyambungkan ke RPC agregasi server `get_admin_financial_summary` (`Migration 097`):
1. **`[ADM-01]` Pemisahan Unit USD vs Token vs Postpaid/Free Tier:** Pisahkan tegas `prepaid_usd` (`remaining_usd`), `prepaid_tokens` (`remaining_tokens`), `postpaid_usd`, dan `free_tier`; cegah saldo token masuk ke `totalRemainingUSD` atau dikalikan kurs IDR/USD.
2. **`[ADM-02]` Kecocokan `CHECK` `billing_type` DB:** Sinkronkan `src/types/database.types.ts` dan form vendor dengan constraint `Migration 070` (`prepaid_usd`, `prepaid_tokens`, `postpaid_usd`, `free_tier`) — hilangkan `'postpaid_credit'` seluruhnya.
3. **`[ADM-03]` & `[ADM-10]` Agregasi Server-Side & Kalkulasi WAC/Margin Jujur:** Gunakan RPC `get_admin_financial_summary` dengan batas periode WIB eksplisit (menggantikan penarikan mentah `2.000` log + `1.000` invoice + `provider_deposits` tanpa limit); gunakan `summary.wac_rate_idr` (bukan konstanta `16000`) dan kembalikan `null`/`'N/A'` untuk margin saat omzet `0` (bukan `'100%'`).
4. **`[ADM-11]` Simulator Dinamis DB & Presisi WIB Deposit:** Hubungkan Simulator Diskon Promo ke paket berbayar live `useSubscriptionTiers({ paidOnly: true })` (hapus harga hardcoded `49000`/`Rp 69.000`/`~Rp 350`), perbaiki kalkulasi COGS per invoice lunas, serta perbaiki geser waktu `-7 jam` WIB pada input `datetime-local` (`+07:00`).
5. **`[ADM-04]` & `[ADM-20]`–`[ADM-25]` Keamanan, Cluv Tokens, Aksesibilitas & Modularisasi `<= 300` Baris:** Gunakan `sanitizeAdminError`, hapus `style={{}}`, `: any`/`as any`, dan seluruh `#hex` di TSX + `admin-financials.css` (100% token `var(--cluv-*)`), perbaiki `.progress-bar-fill` lewat native `<progress className="fin-progress">`, tambahkan grafik tren harian akrual SVG murni (`daily_series`), selaraskan diksi Invarian 19/23, serta pecah semua `.ts`/`.tsx` ke batas ketat `<= 300` baris.

## Bukti
- [`src/pages/admin/AdminFinancialsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminFinancialsPage.tsx) (`2.583` baris, `30` inline `style={{}}`, agregasi klien terpotong, pencampuran unit token ke USD, simulator hardcoded, `'postpaid_credit'`).
- [`src/styles/admin-financials.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-financials.css) (`1.296` baris dengan `#hex` literal & `.progress-bar-fill` transparan).
- [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts#L931) (`ai_providers` & `provider_balances` memakai `'postpaid_credit'`).

## Tindakan yang disarankan
1. Perbaiki enum `billing_type` di `src/types/database.types.ts` sesuai `Migration 070`.
2. Tulis ulang `src/styles/admin-financials.css` memakai 100% token `var(--cluv-*)` (`0` `#hex`).
3. Buat modul logika & data di `src/components/admin/financials/{types,periodHelpers,financialCalculations,financialsService}.ts` + `src/hooks/useAdminFinancials.ts`.
4. Pecah UI & modal ke 11 komponen di `src/components/admin/financials/*` dan refaktor `src/pages/admin/AdminFinancialsPage.tsx` (`<= 220` baris).
5. Verifikasi seluruh 17 berkas `.ts`/`.tsx` Batch 6D-1 `<= 300` baris, `0` anti-pattern, `oxlint`, dan `npm run build`.

## Di luar cakupan
- Tidak menyentuh `AdminPricingPage` (Batch 6D-2), Batch 6E, Batch 6F, maupun file migrasi SQL.

## Kriteria selesai
1. Seluruh 17 berkas `.ts`/`.tsx` Batch 6D-1 berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` `postpaid_credit`, dan `0` `#hex` (termasuk `admin-financials.css`).
2. `npm run lint` (`oxlint`) mengembalikan `0 warnings, 0 errors` dan `npm run build` (`tsc -b && vite build`) selesai kode `0`.
3. `git status --short` hanya berisi allowlist Batch 6D-1 dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan commit Batch 6C & eksekusi Batch 6D-1)
