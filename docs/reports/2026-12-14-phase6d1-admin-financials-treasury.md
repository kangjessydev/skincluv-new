# Laporan Fase 6 Batch 6D-1 — Hardening & Modularisasi Admin Financials & Treasury Dual-Track

- **Tanggal:** 2026-12-14
- **Peran:** `role-frontend` (melanjutkan tiket [`Handoff 054`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/054-asisten-to-frontend-phase6d1-admin-financials-treasury.md))
- **Base Commit:** `39af31c` (`feat(admin-ui): phase 6 batch 6c modular admin shell, dashboard, crm & transactions`)
- **Status Handoff:** `done` (Batch 6D-1 siap direview sebelum commit; belum di-commit)
- **Temuan Audit Ditutup:** `[ADM-01]`, `[ADM-02]`, `[ADM-03]`, cakupan Batch 6D-1 `[ADM-04]`, `[ADM-10]`, `[ADM-11]`, dan cakupan Batch 6D-1 `[ADM-20]`–`[ADM-25]`

---

## 1. Ringkasan Perbaikan Teknis Batch 6D-1

### A. Sinkronisasi Skema & Kontrak Data (`[ADM-02]`, `[ADM-03]`)
- Memperbarui [`database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) pada tabel `ai_providers` dan view `provider_balances`: mengganti `'postpaid_credit'` menjadi `'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'` agar cocok 100% dengan constraint `CHECK` pada `Migration 070`.
- Mengganti penarikan klien mentah (`2.000` log + `1.000` invoice + `provider_deposits` tanpa batas) dengan pemanggilan RPC server `get_admin_financial_summary` (`Migration 097`) melalui [`financialsService.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialsService.ts), [`financialParsers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialParsers.ts), dan [`useAdminFinancials.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAdminFinancials.ts).
- Membatasi query tambahan `ai_providers` (`.limit(100)`) serta memaginasi `provider_deposits` di server (`DEPOSITS_PAGE_SIZE = 50` via `.range()` + `{ count: 'exact' }`), disertai pembungkus error `sanitizeAdminError`.

### B. Integritas Dual-Track Accounting, Pemisahan Unit & Presisi WIB (`[ADM-01]`, `[ADM-10]`, `[ADM-11]`)
- **Pemisahan Unit USD vs Token vs Postpaid/Free Tier (`financialCalculations.ts` & `ProviderRunwaySection.tsx`):** `prepaid_usd`, `prepaid_tokens`, `postpaid_usd`, dan `free_tier` dihitung terpisah. Saldo paket token (`remaining_tokens`) dan provider non-prepaid tidak lagi dijumlahkan ke `totalRemainingUsd` maupun dikalikan kurs IDR/USD.
- **Kurs WAC Dinamis & Margin Jujur (`financialCalculations.ts` & `FinancialKpiGrid.tsx`):** Seluruh kalkulasi COGS/IDR dan valuasi cadangan memakai `summary.wac_rate_idr` (disertai badge penanda sumber `WAC Deposit` vs `Acuan Standar`), serta menampilkan `Margin Bersih: N/A (Belum ada omzet)` ketika omzet periode `0`.
- **Presisi WIB (`periodHelpers.ts` & `DepositFormFields.tsx`):** Rentang periode (`MTD`, `LAST_MONTH`, `LAST_30_DAYS`, `CUSTOM`) menggunakan batas `+07:00`, dan input `datetime-local` deposit dikonversi melalui `toWibDateTimeLocalInput` / `fromWibDateTimeLocalInput` (`+07:00`) serta tidak lagi mengisi otomatis saldo USD ketika provider bertipe `prepaid_tokens`.
- **Grafik Tren Akrual SVG (`FinancialTrendChart.tsx`):** Menampilkan perbandingan harian WIB antara omzet lunas vs biaya konsumsi akrual (`cost_usd * wacRate`) sesuai Invarian 17 (tidak mem-plot arus kas deposit sebagai biaya berjalan).
- **Simulator Promo Dinamis (`PromoFloorSimulator.tsx`):** Menghapus seluruh nominal hardcoded (`49000` / `Rp 69.000` / `~Rp 350`), mengambil daftar Paket Akses berbayar langsung via `useSubscriptionTiers({ paidOnly: true })`, dan menghitung rata-rata COGS riil per tagihan lunas.

### C. Tokenisasi CSS, WCAG Modal & Modularisasi `<= 300` Baris (`[ADM-20]`–`[ADM-25]`)
- Menulis ulang [`admin-financials.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-financials.css) (`1,296` → `1,234` baris) memakai 100% token `var(--cluv-*)` (`0` hex literal) dan menambahkan rule `progress.fin-progress` untuk menggantikan class Tailwind mati.
- Menghapus `30` atribut inline `style={{}}`, `any` / `as any`, blok `<style>`, dan pesan/diksi non-kanonikal (`"Paket Akses"`, `AI Credits`).
- Menyematkan `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `htmlFor`/`id`, tombol bertipe eksplisit, `Escape` guard, serta `<Alert />` inline pada [`DepositFormModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/DepositFormModal.tsx), [`VendorRegisterModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/VendorRegisterModal.tsx), [`DeleteDepositModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/DeleteDepositModal.tsx), dan toast halaman.

---

## 2. Tabel Metrik Ukuran Berkas Batch 6D-1 (`wc -l`)

| Berkas | Sebelum | Sesudah | Batas `<= 300` |
| :--- | :---: | :---: | :---: |
| `src/hooks/useAdminFinancials.ts` | *(baru)* | `246` | Lulus |
| `src/pages/admin/AdminFinancialsPage.tsx` | `2,583` | `263` | Lulus |
| `src/components/admin/financials/types.ts` | *(baru)* | `191` | Lulus |
| `src/components/admin/financials/financialParsers.ts` | *(baru)* | `128` | Lulus |
| `src/components/admin/financials/periodHelpers.ts` | *(baru)* | `183` | Lulus |
| `src/components/admin/financials/financialCalculations.ts` | *(baru)* | `292` | Lulus |
| `src/components/admin/financials/financialsService.ts` | *(baru)* | `237` | Lulus |
| `src/components/admin/financials/FinancialPeriodBar.tsx` | *(baru)* | `113` | Lulus |
| `src/components/admin/financials/FinancialKpiGrid.tsx` | *(baru)* | `133` | Lulus |
| `src/components/admin/financials/DualTrackAccountingCard.tsx` | *(baru)* | `167` | Lulus |
| `src/components/admin/financials/FinancialTrendChart.tsx` | *(baru)* | `170` | Lulus |
| `src/components/admin/financials/ProviderRunwaySection.tsx` | *(baru)* | `261` | Lulus |
| `src/components/admin/financials/DepositHistoryTable.tsx` | *(baru)* | `192` | Lulus |
| `src/components/admin/financials/FeatureEconomicsTable.tsx` | *(baru)* | `104` | Lulus |
| `src/components/admin/financials/PromoFloorSimulator.tsx` | *(baru)* | `196` | Lulus |
| `src/components/admin/financials/DepositFormFields.tsx` | *(baru)* | `221` | Lulus |
| `src/components/admin/financials/DepositFormModal.tsx` | *(baru)* | `169` | Lulus |
| `src/components/admin/financials/VendorRegisterModal.tsx` | *(baru)* | `229` | Lulus |
| `src/components/admin/financials/DeleteDepositModal.tsx` | *(baru)* | `126` | Lulus |
| **Total 19 berkas `.ts`/`.tsx` Batch 6D-1** | `2,583` | **`3,621`** | **19 / 19 Lulus** |
| **Stylesheet `src/styles/admin-financials.css`** | `1,296` | `1,234` | `0` `#hex` |

---

## 3. Hasil Verifikasi Teknis

Seluruh pemeriksaan dijalankan langsung setelah suntingan kode/CSS terakhir:

1. **Batas Ukuran Berkas (`<= 300` baris):** `OVER_300_OK=0` pada 19 berkas `.ts`/`.tsx` (`3,621` total baris; terpanjang `292` di `financialCalculations.ts`).
2. **Pola Terlarang TS/TSX (`grep -En ": any\b|as any\b|style=\{\{|window\.alert\(|\balert\(|<style|#[0-9a-fA-F]{3,6}|postpaid_credit"`):** `FORBIDDEN_TS_OK=0` (`0` temuan).
3. **Hex & Enum Usang di `admin-financials.css` + seluruh `src/`:** `CSS_FIN_HEX_OK=0` dan `NO_POSTPAID_CREDIT_OK=0`.
4. **Linting (`npm run lint` → `oxlint`):** `Found 0 warnings and 0 errors. Finished in 75ms on 270 files with 104 rules using 2 threads.`
5. **Type Check & Production Build (`npm run build` → `tsc -b && vite build`):**
   - Exit `0`, `✓ 2100 modules transformed.`, `✓ built in 1.68s` (`PWA v1.3.0`, `precache 108 entries (2867.09 KiB)`).
   - `NO_DECLARATION_ARTIFACT_OK` (tidak ada `vite.config.d.ts`).

---

## 4. Diff Allowlist Check (Batch 6D-1)

- **Modifikasi (4):** `CHANGELOG.md`, `src/pages/admin/AdminFinancialsPage.tsx`, `src/styles/admin-financials.css`, `src/types/database.types.ts`.
- **Baru (20 termasuk dokumentasi):**
  - `docs/handoff/054-asisten-to-frontend-phase6d1-admin-financials-treasury.md`
  - `docs/reports/2026-12-14-phase6d1-admin-financials-treasury.md`
  - `src/hooks/useAdminFinancials.ts`
  - `src/components/admin/financials/{types,financialParsers,periodHelpers,financialCalculations,financialsService}.ts`
  - `src/components/admin/financials/{FinancialPeriodBar,FinancialKpiGrid,DualTrackAccountingCard,FinancialTrendChart,ProviderRunwaySection,DepositHistoryTable,FeatureEconomicsTable,PromoFloorSimulator,DepositFormFields,DepositFormModal,VendorRegisterModal,DeleteDepositModal}.tsx`

---

## 5. Keterbukaan Epistemik (*Epistemic Honesty*)

- Verifikasi lokal di atas bersifat **statis dan kompilasi/bundle (`oxlint`, `tsc -b`, `vite build`, dan grep invarian)**.
- Di workspace lokal tidak tersedia `.env.local` maupun CLI `supabase`/`deno`, sehingga `Migration 096`, `Migration 097` (termasuk RPC `get_admin_financial_summary`), Edge Function `admin-system-health`, dan pembaruan `tripay-check-status` **masih menunggu `supabase db push` / `supabase functions deploy` ke proyek remote**, serta pengujian interaktif browser terhadap RPC baru dan mutasi deposit/vendor belum dijalankan secara langsung ke server remote.
