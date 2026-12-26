# Laporan Audit Independen `role-inspektur` — Batch 2.2 Zero-P2, Zero-Hook-Warning & Final Polish

- **Tanggal:** 2026-12-21
- **Peran:** `role-inspektur` (Mode *Strict Audit-Only*, *Clean-Room Trust Boundary*)
- **Branch:** `feat/tailwind-shadcn-rebuild` (`HEAD`: `268f07b` + working tree Batch 2.2)
- **Handoff Masuk:** [`docs/handoff/2026-12-21-asisten-to-inspektur-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-inspektur-batch22-zero-p2-lint-polish.md)
- **Acuan:** `AGENTS.md`, `docs/decisions.md` (`ADR 003`, `ADR 004`), `docs/conventions.md`, [`2026-12-21-inspektur-tahap2-full-tailwind.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-tahap2-full-tailwind.md) (§4 & §8), [`2026-12-21-frontend-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md), [`2026-12-21-tester-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md)
- **Batas Wewenang Mutlak:** **0** berkas diubah di `src/`, `tests/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `CHANGELOG.md`, `docs/decisions.md`, `docs/project-brief.md`, maupun `.env*`; **0** `git commit` / `git push` / merge / deploy; **0** panggilan API Gemini berbayar; **0** rahasia/env dibaca; **0** bypass auth; seluruh tab browser Orca ditutup (`tabs: []`) dan dev server sementara (`npm run dev -- --port 5173 --strictPort`) dihentikan.

---

## 1. Putusan Akhir (*Verdict*)

**`APPROVED`**

Branch `feat/tailwind-shadcn-rebuild` resmi naik dari **`APPROVED WITH MINOR NOTES`** menjadi **`APPROVED`**:

- **0 P0 blocker**, **0 P1 bug**, **0 P2 terbuka**.
- **P2-1 (Font `<h1>` Admin):** Seluruh **5/5 rute `/admin*`** kini ter-render **`Inter, system-ui, sans-serif`**, sementara **`/`** dan **`/chatbot`** (`390×844` & `1280×800`) tetap **`Nunito, "Plus Jakarta Sans", system-ui, sans-serif`**.
- **P2-2 (Tabel `/admin/products?tab=bahan` `1280×800`):** **`wrapSw: 948 === wrapCw: 948` (`noHScroll: true`, `diffPx: 0`)**, kolom `"Aksi"` dan tombol `Edit` + hapus masuk penuh ke dalam wrapper & viewport.
- **P2-3 (Lint Hook Warnings):** Turun dari `24` → **`2` warning CVA saja** (`Button.tsx:213`, `Badge.tsx:76`), **`0 errors`**, **`0` `react-hooks(exhaustive-deps)`**.
- **Perbaikan Temuan RED `role-tester` (`formatIdrCurrency(-0)`):** Terverifikasi tuntas di [`src/utils/ledgerFormatters.ts:46`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts#L46) (`amount !== 0`); **`22/22` file tes / `210/210` tes PASS (`exit 0`)**.
- **Seluruh P3 Polish Batch 2.2** (`Simpan Bahan`, `CsCustomerSummaryModal`, `-Rp 253` / `-$0.02`, `/missions` `390×844`) terverifikasi live dengan **`0` console error/warning** dan **`0` HTTP `>= 400`**.

---

## 2. Verifikasi Allowlist, Kebersihan Statik & Build Gates

### 2.1 Git Status & Protected Paths
- `HEAD`: `268f07b` (`fix(ui,test): batch 2E fix Button/Badge flex stacking, add zero-vanilla-CSS guards & finalize QA`).
- `git diff --stat`: `14 files changed, 198 insertions(+), 204 deletions(-)`.
  - Berkas `src/` tersentuh (`12` file): `src/index.css`, `src/utils/ledgerFormatters.ts`, `src/components/admin/financials/financialCalculations.ts`, `src/components/admin/knowledge-base/{ConditionRulesSection,IngredientEditorModal,IngredientsSection,InteractionsSection}.tsx`, `src/components/admin/products/ProductsTable.tsx`, `src/components/admin/users/{AdminUsersTable,CsCustomerSummaryModal}.tsx`, `src/components/missions/{DailyCheckinCard,MissionsWalletCard}.tsx`.
  - Berkas dokumentasi termodifikasi di luar `src/`: `CHANGELOG.md` (`+5`) dan `docs/project-brief.md` (`33` baris berubah — sinkronisasi pra-eksis ADR 004 sebelum sesi audit ini).
  - Untracked: `docs/handoff/2026-12-21-asisten-to-{frontend,inspektur,tester}-batch22-zero-p2-lint-polish.md`, `docs/reports/2026-12-15-*`, `docs/reports/2026-12-20-*`, `docs/reports/2026-12-21-{frontend,tester}-batch22-zero-p2-lint-polish.md`, `tests/batch22ZeroP2AndPolish.test.ts`, dan `supabase/.branches/` (`_current_branch`, pra-eksis).
- **Protected Paths Check (`git diff -- supabase/ src/store/ src/types/ src/hooks/ package.json .oxlintrc.json vite.config.ts docs/decisions.md .env .env.local supabase/.env.local`):** **kosong (`0` perubahan)**.

### 2.2 Tabel Gates Statik & Build

| Pemeriksaan | Status | Bukti Terukur |
| :--- | :---: | :--- |
| `npm run lint` (`oxlint`) | **LULUS** | `exit 0` — `Found 2 warnings and 0 errors.` (`87ms`, `366` file, `104` rules). Hanya `react(only-export-components)` pada `src/components/ui/Button.tsx:213` (`buttonVariants`) dan `src/components/ui/Badge.tsx:76` (`badgeVariants`). **`0` `react-hooks(exhaustive-deps)`.** |
| `npm test` (`vitest run`) | **LULUS** | `exit 0` — **`Test Files 22 passed (22)`**, **`Tests 210 passed (210)`** (`9.55s`), termasuk `tests/batch22ZeroP2AndPolish.test.ts` (skenario `formatIdrCurrency(-0)` kini hijau). |
| `npm run build:app` (`VITE_APP_SURFACE=app`) | **LULUS** | `exit 0` (`4.57s`), **`43` JS chunks**, **`0` Admin chunks**, PWA `53` precache entries (`1614.55 KiB`). |
| `npm run build:admin` (`VITE_APP_SURFACE=admin`) | **LULUS** | `exit 0` (`4.29s`), **`23` JS chunks**, **`0` Consumer chunks**. |
| `dist/assets/index-B4vFsj1Y.css` | **LULUS** | **`105,012` bytes (`105.01 kB`, `< 110 kB`)**; gzip `15,937` B / `15.94 kB` via `gzip -c` (Vite melaporkan `16.10 kB`). Memuat `.font-display{font-family:var(--font-display)}`, `.font-admin{font-family:var(--font-admin)}`, `--font-display:"Nunito", "Plus Jakarta Sans", system-ui, sans-serif`, `--font-admin:"Inter", system-ui, sans-serif`, `--font-display:var(--font-admin)`. **`0` `cluv-`**, **`0` `--cluv-`**, **`0` `@layer legacy`**. |
| `find src -name '*.css'` & `wc -l src/index.css` | **LULUS** | Hanya `src/index.css` (**`129` baris**, `< 130L`). |
| Batas `<= 300L` (`src/**/*.{ts,tsx}`, excl. `database.types.ts`, `database.ts`) | **LULUS** | **`0` file `> 300L`**. Terbesar di daftar tersentuh: `CsCustomerSummaryModal.tsx` (`297L`), `financialCalculations.ts` (`294L`), `IngredientsSection.tsx` (`292L`). |
| Pola terlarang di 12 file tersentuh (`any`, `#hex`/`rgb()`/`rgba()`, `transition-all`/`transition: all`, `\bcluv-`/`--cluv-`/`@layer legacy`, secret/API key, `<div/span/li/p onClick>`, `const mock`/`faker`/`lorem`) | **LULUS** | **`0` matches** di seluruh kategori. Seluruh 3 hit `outline-none` (`ConditionRulesSection.tsx:175`, `IngredientsSection.tsx:209`, `InteractionsSection.tsx:161`) adalah `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`. |
| Anti-Gaming Audit `tests/batch22ZeroP2AndPolish.test.ts` | **LULUS** | `11` tes mandiri memeriksa blok `@theme` non-inline vs `@theme inline`, bundle CSS terkompilasi, perilaku negatif/`-0`/`0`/`NaN`/`null`/`Infinity` pada `formatIdrCurrency` & `formatUsd`, pemanggilan aktual `coinLedgerHelpers` + `timeZone: 'Asia/Jakarta'` di 4 panggilan `toLocaleDateString`, serta eksekusi `oxlint` nyata (`spawnSync`). Tidak ada assertion yang dilemahkan. |

---

## 3. Verifikasi Live Orca Browser (`http://localhost:5173`)

Dev server sementara dijalankan via `npm run dev -- --port 5173 --strictPort` (sebelumnya port `5173` tidak aktif: HTTP `000`). Profil default Orca browser sudah memiliki sesi login Admin aktif (`hasSbAuthKey: true`, terhubung ke Supabase lokal `127.0.0.1:54321`) sehingga **seluruh rute publik maupun terautentikasi dapat diverifikasi live tanpa bypass auth**.

### 3.1 Telemetri Global Sesi
- **Console Logs:** `31` entri (`consoleTruncated: false`) → `22` `debug`, `9` `info`, **`0` `error`**, **`0` `warning`**.
- **Network Requests:** `500` entri diperiksa (`networkTruncated: true`) → **`0` HTTP `>= 400`**.
- **Panggilan Gemini AI Berbayar:** **`0`**.

### 3.2 Matriks Hasil Verifikasi Rute, Tipografi, Layout & Modal

| Rute / Pengujian | Viewport | Bukti Empiris Terukur | Status |
| :--- | :---: | :--- | :---: |
| **`/`** (Publik) | `1280×800` | `h1Text`: `"Pahami Kebutuhan Kulitmu Sebelum Salah Pilih Skincare."`, `h1FontFamily`: **`Nunito, "Plus Jakarta Sans", system-ui, sans-serif`** (`48px`), `scrollW: 1270` / `innerW: 1280` (`overflow: false`). Screenshot bersih. | **LULUS** |
| **`/admin`** | `1280×800` | `h1Count: 1`, `h1Text`: `"Ringkasan Admin"`, `h1FontFamily`: **`Inter, system-ui, sans-serif`**, `scrollW: 1270` (`overflow: false`). | **LULUS** |
| **`/admin/users`** | `1280×800` | `h1Count: 1`, `h1Text`: `"Pengguna"`, `h1FontFamily`: **`Inter, system-ui, sans-serif`**, `scrollW: 1280` (`overflow: false`). | **LULUS** |
| **`/admin/transactions?tab=biaya-ai`** | `1280×800` | `h1Count: 1`, `h1Text`: `"Transaksi & Paket"`, `h1FontFamily`: **`Inter, system-ui, sans-serif`**, `scrollW: 1270` (`overflow: false`). | **LULUS** |
| **`/admin/products?tab=bahan`** | `1280×800` | `h1Count: 1`, `h1Text`: `"Katalog Produk"`, `h1FontFamily`: **`Inter, system-ui, sans-serif`**, `scrollW: 1270` (`overflow: false`). | **LULUS** |
| **`/admin/settings`** | `1280×800` | `h1Count: 1`, `h1Text`: `"Pengaturan AI & Pesan CS"`, `h1FontFamily`: **`Inter, system-ui, sans-serif`**, `scrollW: 1270` (`overflow: false`). | **LULUS** |
| **Tabel `/admin/products?tab=bahan`** | `1280×800` | **`wrapSw: 948 === wrapCw: 948` (`noHScroll: true`, `diffPx: 0`)**; `lastTh`: `"Aksi"` (`lastThRight: 1237 <= wrapRight: 1238`, `lastThFitsWrap: true`); tombol `Edit` (`1125..1189`) & `Hapus bahan Glycerin` (`1193..1229`) keduanya `fitsWrap: true, fitsVp: true`; `comedoCells`: `["0/5", "0/5", "0/5"]`; `rowCount: 102`. Screenshot mengonfirmasi tampilan tajam & tanpa clipping. | **LULUS** |
| **Modal `Tambah Entri Bahan Baru`** (`/admin/products?tab=bahan`) | `1280×800` | Tombol dialog: `""` (close `X`), `"Batal"`, **`"Simpan Bahan"`** (`type: "submit"`, `hasSimpanParameter: false`). Setelah `Escape`: `dialogStillOpen: false`. | **LULUS** |
| **Modal `Ringkasan Bantuan CS`** (`/admin/users` → `Admin Uji Lokal`) | `1280×800` | Baris mutasi: **`+5.000`** / **`Penyesuaian Admin`** / `Kompensasi / Penyesuaian CS` / `21 Des`, dan 4× **`-1`** / **`Penggunaan AI`** / `AI feature usage` / `21 Des`. `hasRawEnum: false`, `hasUnformatted5000: false`, `hasImgTag: 0` (isolasi biometrik RFC 015 terjaga). Setelah `Escape`: `dialogStillOpen: false`. | **LULUS** |
| **Format Negatif `/admin/transactions?tab=biaya-ai`** | `1280×800` | `negRpBad: []`, `negRpGood: ["-Rp 253", ...]` (Laba Kotor AI tampil **`-Rp 253`**); `negUsdBad: []`, `negUsdGood: ["-$0.02", "-$0.02", "-$0.02"]` (Trek 3 tampil **`-$0.02`**). *(Catatan visual: pada screenshot terdapat kerning/spasi render ringan pada font Inter antara tanda `-` dan `Rp`/`$` di elemen heading KPI, sedangkan `innerText` murni `"-Rp 253"` dan `"-$0.02"` tanpa spasi.)* | **LULUS** |
| **`/missions`** | `390×844` | `checkinWibNoParenCount: 0`, `checkinWibParenCount: 1` (`"Check-in Harian (WIB)"`), `hasMulaiStreak: true` (`"Mulai Streak Hari Ini"`), `hasDotBolt: false`, `siapKlaimText: ["2 Siap Klaim"]`, `scrollW: 390` (`overflow: false`). Screenshot mengonfirmasi badge `⚡ 2 Siap Klaim` bersih tanpa titik ganda. | **LULUS** |
| **`/chatbot`** | `390×844` & `1280×800` | Keduanya: `h1Count: 1`, `h1Text: "Halo, Admin"`, `h1FontFamily`: **`Nunito, "Plus Jakarta Sans", system-ui, sans-serif`**, `overflow: false` (`390/390` & `1280/1280`). Tombol `+ Chat Baru`, `Mulai Skin Assessment`, `Cek Foto Kemasan` sejajar horizontal; ke-4 starter chip utuh di atas composer mobile. | **LULUS** |

---

## 4. Verifikasi Penutupan Temuan & Catatan Minor Informasional (P3)

### 4.1 Penutupan Seluruh Item Batch 2.2
| Item | Status | Bukti |
| :--- | :---: | :--- |
| P2-1 Font `<h1>` Admin seragam `Inter` | **TERTUTUP** | `src/index.css:60-63` + `dist/assets/index-B4vFsj1Y.css` + 5/5 rute `/admin*` live |
| P2-2 Tabel `/admin/products?tab=bahan` `1280×800` bebas scroll horizontal | **TERTUTUP** | `wrapSw: 948 === wrapCw: 948`, `Edit` & hapus `fitsWrap: true, fitsVp: true` |
| P2-3 Eliminasi `22` `react-hooks(exhaustive-deps)` | **TERTUTUP** | `npm run lint`: `0 errors, 2 warnings` (CVA saja) |
| RED `formatIdrCurrency(-0)` (`role-tester`) | **TERTUTUP** | `src/utils/ledgerFormatters.ts:46` (`amount !== 0`) + `npm test` `22/22` (`210/210` PASS) |
| P3 `CsCustomerSummaryModal` (`+5.000`, label manusiawi, WIB) | **TERTUTUP** | Reuse `@/utils/coinLedgerHelpers`, 4/4 `toLocaleDateString` ber-`Asia/Jakarta`, verified live |
| P3 `formatIdrCurrency` / `formatUsd` negatif | **TERTUTUP** | `-Rp 253` & `-$0.02` live + unit test |
| P3 `DailyCheckinCard` & `MissionsWalletCard` | **TERTUTUP** | `'Mulai Streak Hari Ini'` & badge `2 Siap Klaim` tanpa `• ⚡` |
| P3 `IngredientEditorModal` submit label | **TERTUTUP** | `'Simpan Bahan'` live (`Escape` menutup modal) |

### 4.2 Catatan P3 Non-Blocking (Tidak Menghalangi `APPROVED`)
1. **`formatUsd(-0.001, 2)`** (`src/components/admin/financials/financialCalculations.ts:290-294`): pengecekan `if (safe < 0)` dievaluasi sebelum pembulatan `toFixed(decimals)` sehingga nilai kecil di bawah ambang pembulatan seperti `-0.001` dapat menghasilkan `'-$0.00'` (dikonfirmasi dari laporan `role-tester` dan inspeksi kode). Aman ditangani dalam refactor kecil berikutnya bila diperlukan.
2. **`AdminUsersTable.tsx:37-42`**: helper `formatDate` memanggil `toLocaleDateString('id-ID', ...)` tanpa `timeZone: 'Asia/Jakarta'` (di luar cakupan 4 panggilan wajib Batch 2.2 pada `CsCustomerSummaryModal.tsx`).
3. **Catatan Diff Dokumentasi:** `docs/project-brief.md` tampak termodifikasi di working tree (sinkronisasi pra-eksis dari `ADR 004` di luar diff `src/` Batch 2.2); pastikan ikut ditinjau saat commit final oleh pengguna/orkestrator.

---

## 5. Kebersihan Lingkungan Pasca-Audit
- **Tab Orca Browser:** ditutup via `orca tab close --index 0` → `orca tab list --json` mengembalikan **`"tabs": []`**.
- **Dev Server Sementara:** task daemon `npm run dev -- --port 5173 --strictPort` (`task-28`) dihentikan via `manage_task kill`.

## 6. Referensi Standar (Open Attribution)
- Pemeriksaan tata letak, kontras, fokus keyboard, dan aksesibilitas dialog mengacu pada **Vercel Web Interface Guidelines** dan **WAI-ARIA Authoring Practices Guide (Dialog/Tabs)**.

---

## Addendum P3 Polish Re-Verification (`APPROVED` — 2026-12-27)

- **Peran:** `role-inspektur` (Mode *Strict Audit-Only*, *Clean-Room Trust Boundary*)
- **Verdict Akhir:** **`APPROVED`** (**`0 P0`, `0 P1`, `0 P2`**, kedua catatan P3 non-blocking §4.2 resmi **TERTUTUP**).
- **Batas Wewenang & Kebersihan:** `0` perubahan pada `src/`, `tests/`, `supabase/`, `CHANGELOG.md`, package/config, `docs/decisions.md`, `docs/project-brief.md`, atau `.env*`; `0` `git commit`/`git push`; `0` panggilan Gemini API berbayar; `0` tab Orca browser dibuka / `0` dev server sementara dijalankan.

### 1. Audit Diff, Allowlist & Protected Paths
- **`git status --short` / `git diff --stat` (`6 files changed, 62 insertions(+), 3 deletions(-)`):**
  - `src/components/admin/financials/financialCalculations.ts` (`+3/-2`): guard `const absFormatted = Math.abs(safe).toFixed(decimals)` dan `if (safe < 0 && Number(absFormatted) !== 0) return \`-$\${absFormatted}\`` sehingga nilai negatif yang membulat ke nol (`-0.001`, `-0.004`, `-0`) menghasilkan `'$0.00'`, bukan `'-$0.00'`, sementara `-0.006` menghasilkan `'-$0.01'`.
  - `src/components/admin/users/AdminUsersTable.tsx` (`+1/-0`): menambahkan `timeZone: 'Asia/Jakarta'` pada satu-satunya pemanggilan `toLocaleDateString('id-ID', ...)` di `formatDate` (`baris 38–44`).
  - `tests/batch22ZeroP2AndPolish.test.ts` (`+20/-0`): menambah `2` tes regresi non-tautologis (perilaku `formatUsd` untuk `-0.001`/`-0.004`/`-0.006` serta guard AST/brace-balanced untuk `formatDate` di `AdminUsersTable.tsx`). `extractCssAtRuleBlock` dan `extractCallArguments` terverifikasi menghitung kedalaman `{}`/`()` dan literal string dengan akurat.
  - `CHANGELOG.md` (`+1/-1`): sinkronisasi catatan P3 Batch 2.2.
  - File laporan pendamping di working tree (diharapkan): `docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md` (`+20/-0`) dan `docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md` (`+17/-0`).
  - Untracked pra-eksis: `supabase/.branches/_current_branch` (timestamp `Dec 20 08:42`, tidak diubah).
- **Protected Paths (`git diff -- supabase/ src/store/ src/types/ src/hooks/ package.json .oxlintrc.json vite.config.ts docs/decisions.md docs/project-brief.md '.env*'`):** **`0` perubahan** (output kosong).
- **Grep pola terlarang** (`any`, `#hex`, `rgb()/rgba()`, `transition-all`, `transition: all`, `cluv-`, `--cluv-`, `@layer legacy`, `outline-none`) pada 2 file `src/` berubah: **`CLEAN_0_MATCHES`**.

### 2. Bukti Output Verifikasi Independen (`2026-12-27`)

| Pemeriksaan | Status | Bukti Empiris |
| :--- | :---: | :--- |
| `wc -l` | **LULUS** | `295 src/components/admin/financials/financialCalculations.ts` (`<= 300L`), `242 src/components/admin/users/AdminUsersTable.tsx` (`<= 300L`). |
| `npm run lint` (`oxlint`) | **LULUS** | `exit 0` — `Found 2 warnings and 0 errors.` (`335ms` pada `366` file, `104` rules). Hanya `2` warning CVA `react(only-export-components)` di `src/components/ui/Button.tsx:213` (`buttonVariants`) dan `src/components/ui/Badge.tsx:76` (`badgeVariants`). |
| `npm test` (`vitest run`) | **LULUS** | `exit 0` — `Test Files  22 passed (22)`, `Tests  212 passed (212)`, `Duration  18.42s` (termasuk `tests/batch22ZeroP2AndPolish.test.ts` `13/13` PASS). |
| `npm run build:app` | **LULUS** | `exit 0` — `2577` modules, `built in 4.04s`, **`43` JS chunks**, **`0` Admin chunks** (`ZERO_ADMIN_CHUNKS`), `dist/assets/index-B4vFsj1Y.css` (`105,012` B / `105.01 kB │ gzip: 16.10 kB`), PWA `precache  53 entries (1614.55 KiB)`. |
| `npm run build:admin` | **LULUS** | `exit 0` — `2530` modules, `built in 9.97s`, **`23` JS chunks**, **`0` Consumer chunks** (inspeksi manual seluruh `23` chunk; match regex awal hanya false-positive `AdminDashboardPage` & `adminPermissions`), `dist/assets/index-B4vFsj1Y.css` (`105,012` B / `105.01 kB │ gzip: 16.10 kB`). |
| CSS Token Dinamis (`dist/assets/index-B4vFsj1Y.css`) | **LULUS** | Keduanya memuat `.font-admin{font-family:var(--font-admin)}`, `.font-display{font-family:var(--font-display)}`, `--font-display:var(--font-admin)`; `0` hit `cluv-`/`--cluv-`/`@layer legacy`. |
| `npm audit --omit=dev --audit-level=moderate` | **LULUS** | `exit 0` — `found 0 vulnerabilities`. |

### 3. Status Penutupan Catatan P3 §4.2
1. **`formatUsd(-0.001, 2)` (`financialCalculations.ts:290-295`):** **TERTUTUP** — terverifikasi kode & unit test (`-0.001`/`-0.004` → `'$0.00'`, `-0.006` → `'-$0.01'`).
2. **`AdminUsersTable.tsx` `formatDate` timezone WIB (`AdminUsersTable.tsx:36-44`):** **TERTUTUP** — menyertakan `timeZone: 'Asia/Jakarta'` & dijaga regresi di `tests/batch22ZeroP2AndPolish.test.ts:307-319`.
3. *(Catatan diff §4.2 poin 3 mengenai `docs/project-brief.md` sudah tidak muncul dalam `git status --short` / `git diff` saat ini.)*
