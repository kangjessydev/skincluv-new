# Laporan: `role-tester` — Batch 2.2 Clean-Room Independent Testing & Regression Guards

- **Tanggal:** 2026-12-21
- **Brief/handoff terkait:** [`docs/handoff/2026-12-21-asisten-to-tester-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-tester-batch22-zero-p2-lint-polish.md)
- **Mode:** Mode B — Adversarial & Falsifiability Audit (Clean-Room Trust Boundary)
- **Status Hasil Tes:** **RED — 1 bug nyata ditemukan (`formatIdrCurrency(-0)` → `'Rp -0'`)**, 10/11 tes baru lulus, 21/21 file tes lama lulus.

## Ringkasan Eksekutif
Suite tes perilaku dan guard regresi permanen Batch 2.2 telah ditambahkan di [`tests/batch22ZeroP2AndPolish.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batch22ZeroP2AndPolish.test.ts) (`11` kasus uji baru) tanpa menyentuh satu pun berkas produksi di luar allowlist. Audit independen berhasil menangkap **1 bug nyata pada kode produksi**: `formatIdrCurrency(-0)` di [`src/utils/ledgerFormatters.ts:45-49`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts#L45-L49) mengembalikan **`'Rp -0'`** alih-alih **`'Rp 0'`**. Sesuai aturan Clean-Room Anti-Gaming (`role-tester`), assertion **dibiarkan RED** (tidak dilonggarkan dan kode produksi tidak diubah).

Seluruh guard lainnya (`@theme` non-inline & bundle CSS, `formatUsd`, `CsCustomerSummaryModal`, `IngredientEditorModal`, `DailyCheckinCard`, `MissionsWalletCard`, `IngredientsSection`, serta `0` warning `react-hooks(exhaustive-deps)` dan `0` warning di `tests/`) **lulus bersih**.

## Cakupan Tes & Guard yang Ditambahkan
File baru: [`tests/batch22ZeroP2AndPolish.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batch22ZeroP2AndPolish.test.ts) (`11` tes, `0` skipped, tanpa mengubah `tests/tahap2ZeroVanillaCssAndSingleUi.test.ts`):

1. **Dynamic `--font-display` & `--font-admin` (`2` tes — PASS):**
   - Mem-parse blok `@theme inline { ... }` vs `@theme { ... }` non-inline di [`src/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css) (setelah strip komentar CSS): memastikan `--font-display` dan `--font-admin` **tidak** berada di `@theme inline`, dan **ada** di `@theme` non-inline.
   - Memeriksa bundle produksi [`dist/assets/index-B4vFsj1Y.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/dist/assets/index-B4vFsj1Y.css): memastikan rule `.font-display` memakai `font-family:var(--font-display)` (tanpa literal `Nunito`), `.font-admin` memakai `font-family:var(--font-admin)` (tanpa literal `Inter`), definisi `--font-display`/`--font-admin` ter-emit, dan override `--font-display:var(--font-admin)` ada.
2. **Behavioral Currency Formatters (`3` tes — `2` PASS, `1` FAIL/RED):**
   - `formatIdrCurrency` (core & invalid): `-253` → `'-Rp 253'`, `-15000` → `'-Rp 15.000'`, `-1` → `'-Rp 1'`, `0` → `'Rp 0'`, `1` → `'Rp 1'`, `15000` → `'Rp 15.000'`, `NaN` → `'Rp 0'`, `null` → `'Rp 0'`, `undefined` → `'Rp 0'`, `Infinity` → `'Rp 0'`, `-Infinity` → `'Rp 0'`, dan nilai negatif tidak pernah menghasilkan `'Rp -'` (**PASS**).
   - `formatIdrCurrency(-0)` → `'Rp 0'` (**FAIL/RED — menerima `'Rp -0'`**).
   - `formatUsd`: `(-0.02, 2)` → `'-$0.02'`, `(-12.5, 2)` → `'-$12.50'`, `(-0, 2)` → `'$0.00'`, `(0, 2)` → `'$0.00'`, `(0.01, 2)` → `'$0.01'`, `(1.2345, 4)` → `'$1.2345'`, `(NaN, 2)` → `'$0.00'`, `(Infinity, 2)` → `'$0.00'`, `(-Infinity, 2)` → `'$0.00'`, dan tidak pernah mengandung `'$-'` (**PASS**).
3. **CS Modal, Responsive Table & UI Polish Regression Guards (`5` tes — PASS):**
   - [`CsCustomerSummaryModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/CsCustomerSummaryModal.tsx): impor **dan pemanggilan** `formatSignedCredits`, `getCoinDirection`, `getCoinTypeLabel` dari `@/utils/coinLedgerHelpers`; tidak memuat `render: (tx) => tx.type` atau `` `+${tx.amount}` ``; **keempat** panggilan `toLocaleDateString(...)` (diekstrak per-panggilan dengan balanced parentheses) memakai `'id-ID'` dan `timeZone: 'Asia/Jakarta'`.
   - [`IngredientEditorModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/IngredientEditorModal.tsx): tanpa `'Simpan Parameter'`, memuat `'Simpan Perubahan'` dan `'Simpan Bahan'`.
   - [`DailyCheckinCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/missions/DailyCheckinCard.tsx): tanpa `'Check-in Harian WIB'`, memuat `'Mulai Streak Hari Ini'` dan heading `'Check-in Harian (WIB)'`.
   - [`MissionsWalletCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/missions/MissionsWalletCard.tsx): parsing tag `<Badge ...>` memastikan badge dengan `icon={<Zap` tidak memuat prop `dot` maupun `pulse`.
   - [`IngredientsSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/IngredientsSection.tsx): memakai `2xl:max-w-[230px]` & `2xl:max-w-[220px]` tanpa `xl:max-w-`, memformat `{item.comedogenic_rating}/5`, dan memakai `useCallback`.
4. **Oxlint Guard (`1` tes — PASS):**
   - Menjalankan `node_modules/.bin/oxlint --format=github src/ tests/` via `spawnSync` (`shell: false`) dan memvalidasi `exit 0`, `0` baris `exhaustive-deps`, serta `0` diagnostic `file=tests/`.

## Temuan Bug & Catatan Audit

### [P2 / Bug Nyata — RED] `formatIdrCurrency(-0)` mengembalikan `'Rp -0'`
- **Lokasi:** [`src/utils/ledgerFormatters.ts:45-49`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts#L45-L49)
- **Akar masalah:** Di JavaScript, `-0 < 0` bernilai `false`, dan pada Node/ICU `(-0).toLocaleString('id-ID')` menghasilkan string `'-0'`, sehingga baris `return \`Rp ${safe.toLocaleString('id-ID')}\`` menghasilkan `'Rp -0'`.
- **Reproduksi empiris:**
  - `node -e "console.log('toLocaleString(-0):', JSON.stringify((-0).toLocaleString('id-ID')))"` → `"-0"`.
  - Vitest `tests/batch22ZeroP2AndPolish.test.ts:212:35` → `AssertionError: expected 'Rp -0' to be 'Rp 0'`.
- **Saran perbaikan untuk `role-frontend` (belum diubah oleh `role-tester`):**
  ```ts
  export function formatIdrCurrency(amount?: number | null): string {
    const safe = typeof amount === 'number' && Number.isFinite(amount) && amount !== 0 ? amount : 0
    if (safe < 0) return `-Rp ${Math.abs(safe).toLocaleString('id-ID')}`
    return `Rp ${safe.toLocaleString('id-ID')}`
  }
  ```

### [P3 / Observasi Edge-Case — tidak dijadikan test gagal] `formatUsd(-0.001, 2)`
- **Lokasi:** [`src/components/admin/financials/financialCalculations.ts:290-294`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialCalculations.ts#L290-L294)
- **Observasi:** `formatUsd(-0, 2)` lulus (`'$0.00'`). Namun untuk angka negatif kecil yang dibulatkan ke nol seperti `(-0.001, 2)`, cabang `if (safe < 0)` dievaluasi sebelum pembulatan `toFixed(decimals)`, sehingga menghasilkan `'-$0.00'` (dicek dari inspeksi kode baris 292 dan `node -e "console.log('-$' + Math.abs(-0.001).toFixed(2))"` → `"-$0.00"`). Disarankan dinormalisasi oleh `role-frontend` bila diperlukan saat memperbaiki `formatIdrCurrency(-0)`.

### [Info / Di luar cakupan Batch 2.2] `AdminUsersTable.tsx` tanpa `timeZone: 'Asia/Jakarta'`
- **Lokasi:** [`src/components/admin/users/AdminUsersTable.tsx:37-42`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersTable.tsx#L37-L42)
- **Catatan:** Helper `formatDate` memanggil `toLocaleDateString('id-ID', ...)` tanpa `timeZone: 'Asia/Jakarta'`. Di luar daftar 4 panggilan wajib Batch 2.2 pada `CsCustomerSummaryModal.tsx`; dicatat sebagai info saja.

## Bukti Perintah Verifikasi

### 1. `npm test` (`vitest run`) — `exit 1` (1 RED nyata)
```text
 ❯ tests/batch22ZeroP2AndPolish.test.ts (11 tests | 1 failed) 187ms
   ✓ Batch 2.2 — Dynamic Fonts (src/index.css & compiled CSS bundle) (2)
   ❯ Batch 2.2 — Behavioral Currency Formatters (negatif, -0, 0, positif kecil, NaN, null) (3)
     ✓ formatIdrCurrency memformat nilai negatif, 0, positif, NaN, null, undefined, dan Infinity dengan benar 8ms
     × formatIdrCurrency menormalkan -0 menjadi Rp 0 (bukan Rp -0) 17ms
     ✓ formatUsd memformat nilai negatif, -0, 0, positif kecil, presisi 4 desimal, NaN, dan Infinity dengan benar 2ms
   ✓ Batch 2.2 — CS Modal, Responsive Table & UI Polish Regression Guards (5)
   ✓ Batch 2.2 — Oxlint Zero Hook Warning & Zero Test Warning Guard (1)

 FAIL  tests/batch22ZeroP2AndPolish.test.ts > Batch 2.2 — Behavioral Currency Formatters (negatif, -0, 0, positif kecil, NaN, null) > formatIdrCurrency menormalkan -0 menjadi Rp 0 (bukan Rp -0)
AssertionError: expected 'Rp -0' to be 'Rp 0' // Object.is equality

Expected: "Rp 0"
Received: "Rp -0"

 ❯ tests/batch22ZeroP2AndPolish.test.ts:212:35

 Test Files  1 failed | 21 passed (22)
      Tests  1 failed | 209 passed (210)
   Start at  15:15:05
   Duration  9.51s
```

### 2. `npx oxlint tests/` — `exit 0`
```text
Found 0 warnings and 0 errors.
Finished in 21ms on 22 files with 104 rules using 2 threads.
```

### 3. `npx oxlint --format=github src/ tests/` — `exit 0`
```text
::warning file=src/components/ui/Button.tsx,line=213,endLine=213,col=18,endColumn=32,title=react(only-export-components)::src/components/ui/Button.tsx:213:18: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
::warning file=src/components/ui/Badge.tsx,line=76,endLine=76,col=17,endColumn=30,title=react(only-export-components)::src/components/ui/Badge.tsx:76:17: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.

Found 2 warnings and 0 errors.
Finished in 257ms on 319 files with 104 rules using 2 threads.
```
- Jumlah warning `react-hooks(exhaustive-deps)`: **`0`**.
- Jumlah warning/error di `tests/`: **`0`**.

### 4. Pemeriksaan `dist/assets/index-*.css`
```text
--font-display:"Nunito", "Plus Jakarta Sans", system-ui, sans-serif
--font-admin:"Inter", system-ui, sans-serif
--font-display:var(--font-admin)
.font-admin{font-family:var(--font-admin)}
.font-display{font-family:var(--font-display)}
```

## Checklist Clean-Room & Batas Wewenang
- [x] `role-tester/SKILL.md` dan handoff brief dibaca sebelum bertindak.
- [x] Tidak menyentuh `src/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`, `CHANGELOG.md`, atau `.env*`.
- [x] Tidak melemahkan assertion yang sudah ada maupun assertion baru (tes `formatIdrCurrency(-0)` dipertahankan **RED**).
- [x] Tidak menjalankan `git commit`, `git push`, merge, atau deploy.
- [x] Hanya menambah [`tests/batch22ZeroP2AndPolish.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batch22ZeroP2AndPolish.test.ts), membuat laporan ini, dan memperbarui status handoff yang ditugaskan.

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menambahkan 1 tes ringan untuk `IngredientsSection.tsx` (`2xl:max-w-`, tanpa `xl:max-w-`, `comedogenic_rating}/5`, `useCallback`) | Mengunci perbaikan P2-2 yang tercantum di laporan builder Batch 2.2 | — |
| Memisahkan `formatIdrCurrency(-0)` ke `it(...)` tersendiri | Agar kegagalan RED pada `-0` tidak menghentikan eksekusi assertion `0`, `15000`, `NaN`, `null`, `Infinity` tanpa melemahkan satu pun ekspektasi | — |

## Belum terverifikasi
- Verifikasi visual live browser (`1280×800` & `390×844`) — berada di luar cakupan `role-tester` (ditangani `role-inspektur`).
- Perbaikan `formatIdrCurrency(-0)` di `src/utils/ledgerFormatters.ts` dan re-run `npm test` hingga `exit 0` — menunggu eksekusi `role-frontend`.

## Rangkuman sesi
Clean-room testing Batch 2.2 selesai: `tests/batch22ZeroP2AndPolish.test.ts` menambahkan `11` tes perilaku dan guard regresi permanen (`10` lulus, `1` RED nyata pada `formatIdrCurrency(-0)` → `'Rp -0'` di `src/utils/ledgerFormatters.ts:45-49`). `oxlint` lulus dengan `0` warning di `tests/` dan `0` warning `react-hooks(exhaustive-deps)` di `src/ tests/`. Perlu follow-up 1 baris dari `role-frontend` di `src/utils/ledgerFormatters.ts` (dan opsional normalisasi `-0.00` di `formatUsd`) lalu re-run `npm test` sebelum Batch 2.2 dinyatakan hijau penuh.

---

## Re-Verification Addendum (All Green — 2026-12-27)

- **Status Hasil Re-Verifikasi:** **100% PASS (ALL GREEN)** — `22/22` file tes, `212/212` tes lulus (`0` gagal).
- **Perbaikan Produksi yang Terverifikasi (tanpa menyentuh `src/` oleh `role-tester`):**
  1. `formatIdrCurrency(-0)` → `'Rp 0'` di [`src/utils/ledgerFormatters.ts:45-49`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts#L45-L49) — tes yang sebelumnya **RED** kini **GREEN** tanpa melonggarkan assertion.
  2. P3-1: `formatUsd` menormalkan negatif yang membulat ke nol (`safe < 0 && Number(absFormatted) !== 0`) di [`src/components/admin/financials/financialCalculations.ts:290-295`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialCalculations.ts#L290-L295).
  3. P3-2: Helper `formatDate` di [`src/components/admin/users/AdminUsersTable.tsx:36-44`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersTable.tsx#L36-L44) kini menyertakan `timeZone: 'Asia/Jakarta'`.
- **Tes Regresi Baru di [`tests/batch22ZeroP2AndPolish.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batch22ZeroP2AndPolish.test.ts) (`+2` tes, total `13/13` PASS):**
  - `formatUsd menormalkan nilai negatif yang membulat ke nol menjadi $0.00 (tanpa -$0.00)`: `formatUsd(-0.001, 2) === '$0.00'`, `formatUsd(-0.004, 2) === '$0.00'`, `formatUsd(-0.006, 2) === '-$0.01'` (menghindari `-0.005` akibat pembulatan biner IEEE-754).
  - `AdminUsersTable memastikan helper formatDate menyertakan timeZone Asia/Jakarta`: mengekstrak blok `function formatDate(...)` dan memvalidasi panggilan `toLocaleDateString(...)` memuat `'id-ID'` serta `timeZone: 'Asia/Jakarta'`.
- **Bukti Perintah:**
  - `npm test` (`exit 0`, `Duration 10.05s`): `Test Files 22 passed (22)` | `Tests 212 passed (212)` (termasuk `tests/batch22ZeroP2AndPolish.test.ts (13 tests) 189ms`).
  - `npx oxlint tests/` (`exit 0`): `Found 0 warnings and 0 errors.` pada `22` file.
  - `npx oxlint --format=github src/ tests/` (`exit 0`): `Found 2 warnings and 0 errors.` pada `319` file (hanya 2 warning eksisting `react(only-export-components)` di `src/components/ui/Button.tsx:213` dan `src/components/ui/Badge.tsx:76`; `0` warning `exhaustive-deps`, `0` warning/error di `tests/`).
