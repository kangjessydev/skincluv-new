# Laporan Uji Fase C — `role-tester`: Admin 5-Menu Rebuild (`ADR 003`)

- **Peran:** `role-tester` (Clean-Room Independent Verification)
- **Tanggal:** 2026-12-21
- **Handoff:** [`2026-12-21-asisten-to-tester-phase-c-admin-5menu-rebuild.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-tester-phase-c-admin-5menu-rebuild.md)
- **Laporan Pembangun:** [`2026-12-21-frontend-phase-c-admin-5menu-rebuild.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-phase-c-admin-5menu-rebuild.md)
- **Status:** **GREEN** (`19/19` berkas tes, `172/172` tes pasca Batch C.1; `lint` exit `0`, seluruh 3 target `build` Fase C exit `0`)

---

## 1. Baseline Pra-Perubahan (Bukti RED Awal)

Sebelum pembaruan tes, `npm test` dijalankan pada kondisi repo pasca-Fase C:
- **`3` berkas tes gagal (`4` tes RED), `15` lulus (`157` lulus / `161` total):**
  1. `tests/appSurfaceAndAdminNav.test.ts` (2 gagal): mengimpor `ADVANCED_ADMIN_NAV_ITEMS` & `isAdvancedAdminRoute` yang telah dihapus sesuai ADR 003, serta mengharapkan rute lama `/admin/models` alih-alih `/admin/settings`.
  2. `tests/repoInvariants.test.ts:112` (1 gagal): mengharuskan literal `role="dialog"` + `aria-modal="true"` di 8 file modal admin yang kini dimigrasikan ke `<Modal />` / `<ConfirmDialog />` (Radix).
  3. `tests/batchD1AssetsAndInbox.test.ts:186` (1 gagal): mengharuskan literal `role="dialog"` di `ContactMessageDetailModal.tsx` yang kini memakai `<Modal />`.

---

## 2. Perubahan Berkas Tes (Diff Allowlist: Hanya `tests/`, `docs/reports/`, `docs/handoff/`)

1. **[`tests/appSurfaceAndAdminNav.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/appSurfaceAndAdminNav.test.ts)**
   - Mempertahankan penuh uji isolasi `resolveAppSurface` dan sanitasi URL.
   - Memperbarui uji `CORE_ADMIN_NAV_ITEMS` ke tepat 5 rute & label ADR 003 (`/admin`, `/admin/users`, `/admin/transactions`, `/admin/products`, `/admin/settings`) untuk seluruh 5 peran (`super_admin`, `business_lead`, `tech_lead`, `support_agent` meski `isAdmin=true`, `clinical_reviewer`), role kosong, legacy `admin`, dan multi-role aditif + uji langsung `hasNavPermission`.
   - Mengganti tes `isAdvancedAdminRoute` dengan behavioral unit tests `resolveAllowedAdminTab` (valid, `null`, kosong, whitespace, tab terlarang lintas peran, case-mismatch, `__proto__`, `constructor`, `toString`, path traversal `../admin`, daftar kosong).
2. **[`tests/repoInvariants.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/repoInvariants.test.ts)** (baris `95-134` saja)
   - Mengizinkan 8 modal admin lolos bila memakai import nyata `Modal` / `ConfirmDialog` dari `@/components/ui` + JSX `<Modal` / `<ConfirmDialog` (setelah komentar di-strip) **atau** literal `role="dialog"` + `aria-modal="true"`.
   - **Penguatan anti-spoofing:** sekaligus memverifikasi `src/components/ui/Modal.tsx` membungkus `@radix-ui/react-dialog` (`Dialog.Root` + `Dialog.Content`) dan `src/components/ui/ConfirmDialog.tsx` membungkus `@radix-ui/react-alert-dialog` (`AlertDialog.Root` + `AlertDialog.Content`).
3. **[`tests/batchD1AssetsAndInbox.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batchD1AssetsAndInbox.test.ts)** (baris `185-196` saja)
   - Memverifikasi `Modal.tsx` berbasis `@radix-ui/react-dialog` (`Dialog.Content`) dan `ContactMessageDetailModal.tsx` (setelah komentar di-strip) memakai import `Modal` dari `@/components/ui` + `<Modal` atau literal ARIA dialog.
4. **[`tests/phaseCAdminRebuild.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseCAdminRebuild.test.ts)** *(baru — 10 tes)*
   - **Behavioral unit tests `calcDelta` (`financialCalculations.ts`):** `prev=null`; `prev=0, curr=0` → `0% flat`; `prev=0, curr=100` → `+100% up`; **`prev=0, curr=-187` → `-100% down`**; batas `±0.01`; `prev=-100, curr=-50` → `+50.0% up`; `prev=-100, curr=-200` → `-100.0% down`; `prev=-100, curr=-100/0/50`; `prev=100, curr=125/75/100/0/-50`.
   - **Dual-Track Accounting (`computeMacroFinancials`, Invarian 17):** oracle `revenue=1_000_000`, `cost_usd=10`, `wac_rate_idr=16_000`, `deposit_paid_idr=5_000_000` membuktikan `grossProfitIdr = 840_000` (berbasis akrual, bukan kas deposit) & propagasi `deltaProfit = -100% down` saat `prev=0, curr=-187`.
   - **RBAC Per-Tab & Route Isolation (Invarian 16):** membedah `PRODUCTS_ALLOWED_ROLES` & `SETTINGS_ALLOWED_ROLES` di `AdminSubRouter.tsx`, `ROLE_GROUP_MAP` + `isLegacyAdminFallback` di `AdminRoute.tsx`, oracle matriks + guard mount kondisional di `AdminSettingsPage.tsx` (`support_agent` & `business_lead` hanya `pesan-cs` tanpa pernah mount `AdminModelsPanel`/`AdminPromptsPanel`; `tech_lead` tanpa `pesan-cs`) dan `AdminProductsPage.tsx` (`clinical_reviewer` hanya `bahan` tanpa pernah mount `AdminProductsPanel`).
   - **Pemangkasan 8 Halaman, Redirect & CSS:** `src/pages/admin/` berisi tepat **5 file**; 8 halaman rumit + 6 wrapper + overview lama + 4 UI health yatim + 8 hook + 7 folder komponen + 8 CSS yatim terhapus & `0` stale refs di seluruh `src/`; `health/systemHealthService.ts`, `health/types.ts`, `useAdminDashboardSummary.ts` utuh; seluruh 18 `<Route ... <Navigate ... replace /> />` di `AdminSubRouter.tsx` terverifikasi + `0` tautan mati di `AdminKpiGrid`/`AdminDashboardPage`; `admin-responsive.css` = `0` `#hex`/`rgb`/`rgba()`, `0` `transition: all`, memakai `--cluv-font-admin` (`Inter`), `tabular-nums`, left-anchor, `prefers-reduced-motion`, tanpa selector modal mati; `admin-products.css` memiliki `flex-direction: row` desktop & full-width mobile `.ap-search-wrap`; `admin-financials.css` `.fin-kpi-grid` `4 / 2×2 / 1`; seluruh `src/styles/admin-*.css` = `0` `#hex`/`rgba()`/`transition: all`.
   - **Invarian & Kebersihan Fase C:** seluruh file admin `<= 300L`, `0` anotasi `any`, `0` `<div onClick>` di `AdminLayout.tsx` (focus trap, Escape, `useOverlayBackClose`, ARIA dialog drawer), `0` slug `"unconfigured"` mentah & label manusiawi di `AdminDashboardPage.tsx`, `0` literal backtick `` (`seed`, `top_p`) `` di `ModelConfigForm.tsx` & `` `https://` `` di `ProductEditorModal.tsx`, `0` jargon `"Invarian X"`/`"RFC 01X"` & `0` istilah legacy `"Koin"` (Invarian 23), serta verifikasi Invarian **1 & 2** (`LOCKED_INVARIANT_SLUGS`, `isLockedInvariantFeature`, guard `universal_ai` di `modelsService.ts`), **3** (behavioral `buildModelParametersPayload`: kunci `thinking_budget: 0` untuk `face_validation` & `ingredient_scan`, omit pada `face_analysis`), **6** (`ingredient_interactions`/`clinical_condition_rules`), **16** (`0` akses biometrik di `src/components/admin/users/` & `useAdminUsers.ts`), dan **18** (`tripay-invoice` menagih langsung dari `price_idr`).

---

## 3. Bukti Eksekusi Penuh (Exit Code `0` Semua)

| Perintah | Exit Code | Ringkasan Output |
| :--- | :---: | :--- |
| `npm test` | **`0`** | `Test Files 19 passed (19)` · `Tests 171 passed (171)` (`9.98s`) |
| `npm run lint` | **`0`** | `oxlint`: `Found 0 warnings and 0 errors.` pada `364 files` (`88ms`) |
| `npm run build` | **`0`** | `built in 2.93s` · `precache 84 entries (2097.54 KiB)` |
| `npm run build:app` | **`0`** | `built in 3.50s` · `precache 65 entries (1723.58 KiB)` |
| `npm run build:admin` | **`0`** | `built in 2.40s` |

*(Tidak ada perubahan pada `src/`, `supabase/`, `package.json`, `index.html`, atau `.agents/`. Tidak menjalankan `git commit`, `git push`, atau membaca `supabase/.env.local`.)*

---

## 4. Batas Verifikasi & Catatan Tindak Lanjut

- Repo saat ini tidak memasang `jsdom` / `@testing-library/react`, sehingga isolasi mount tab (`AdminProductsPage`, `AdminSettingsPage`) dan aksesibilitas modal Radix diuji via kombinasi behavioral unit tests + verifikasi statis berbasis strip-komentar/regex pada guard JSX & primitif Radix (`Modal.tsx`, `ConfirmDialog.tsx`). Render DOM live, fokus keyboard nyata, layout `.ap-toolbar-card`, grid KPI `4 / 2×2 / 1`, dan mobile drawer tetap **belum terverifikasi di browser** — lanjutkan audit live browser oleh `role-inspektur` sesuai [`2026-12-21-asisten-to-inspektur-phase-c-admin-5menu-rebuild.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-inspektur-phase-c-admin-5menu-rebuild.md).
- Tidak ditemukan regresi baru pada kode produksi Fase C; seluruh 171 tes hijau.

## 5. Batch C.1 — Pembaruan Uji Regresi (`P1-01`, `P2-02`, `P2-03`, `P2-04`)

Pembaruan terfokus pada [`tests/phaseCAdminRebuild.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseCAdminRebuild.test.ts) (sekarang `11` tes):
- **`P1-01` (`.fin-kpi-grid` anti-tabrakan):** default `repeat(2, minmax(0, 1fr))`, `@media (min-width: 1440px)` `repeat(4, minmax(0, 1fr))`, `@media (max-width: 640px)` `1fr`, `.fin-kpi-top` `flex-wrap: wrap;`, dan `.fin-date-input:focus-visible` memiliki `outline: 2px solid`.
- **`P2-02` (copy non-teknis):** `0` hit label kapital `"Pass Manual"` / `"SECRET VAULT"` di seluruh `src/pages/admin/` & `src/components/admin/` (diganti `"Aktifkan Paket Manual"`, `"Nama Kunci API"`, `"KUNCI API"`). *(Catatan faktual: prosa huruf kecil `"pass manual"` dan `"secret Vault"` masih muncul di subtitle/pesan error internal `AdminTransactionsPanel.tsx`, `CreateManualPassModal.tsx`, `transactionsService.ts`, dan `modelsService.ts` — tidak termasuk cakupan label kapital P2-02.)*
- **`P2-03` (label tab ringkas mobile):** `AdminTransactionsPage` (`Paket`, `Biaya AI`), `AdminProductsPage` (`Produk`, `Bahan AI`), `AdminSettingsPage` (`Model & Key`, `Prompt`, `Pesan CS`), serta aturan compact `@media (max-width: 640px) { .cluv-tabs-trigger { min-width: 0; ... } }` di `src/styles/cluv/components/primitives.css`.
- **`P2-04` (`AdminKpiGrid`):** bebas `(${financeSummary.periodLabel})` (memakai `.replace(/[()]/g, '')`), dan `is-alert` hanya muncul saat `healthSummary.downCount > 0`.

### Bukti Eksekusi Batch C.1 (tanpa overwrite `dist/`)
| Perintah | Exit Code | Ringkasan Output |
| :--- | :---: | :--- |
| `npm test` | **`0`** | `Test Files 19 passed (19)` · `Tests 172 passed (172)` (`13.71s`) |
| `npm run lint` | **`0`** | `oxlint`: `Found 0 warnings and 0 errors.` pada `364 files` (`440ms`) |

## 6. Log Penyimpangan

- Tidak ada penyimpangan.
