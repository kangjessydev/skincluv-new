# Laporan Pengujian Otomatis (`role-tester`): Pemasangan Suite Tes Vitest & Audit Invarian Adversarial

- **Tanggal:** 2026-12-15
- **Peran:** `role-tester` (Mode B — *Adversarial & Falsifiability Audit*, Clean-Room Trust Boundary)
- **Handoff Acuan:** [`062-asisten-to-tester-vitest-invariant-suite.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/062-asisten-to-tester-vitest-invariant-suite.md) (`Status: done`) dan penutupan administratif [`027-inspektur-to-frontend-admin-aria-dialog-parity.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/027-inspektur-to-frontend-admin-aria-dialog-parity.md) (`Status: done`)
- **Basis Commit:** `5c519bf` (*fix(security): phase 7 batch 7a rls lockdown, zero-any & project map refresh*)
- **Dependensi Tes Terverifikasi:** `vitest@^5.1.2` (`vitest/5.1.2`, diping langsung via `npm view vitest version peerDependencies --json` pada `2026-12-15`, kompatibel dengan `vite@8.2.0` & Node `v24.11.0`).

---

## 1. Ringkasan Eksekusi & Daftar Berkas Tes (`<= 300` Baris/Berkas)

Seluruh 6 suite berjalan secara terisolasi melalui konfigurasi standalone [`vitest.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vitest.config.ts) (`environment: 'node'`) tanpa menyentuh `vite.config.ts` maupun kode produksi di `src/` & `supabase/`:

| Berkas Tes | Baris | Cakupan Modul & Dimensi Uji |
|---|---|---|
| [`tests/adminPermissions.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/adminPermissions.test.ts) | `151` | Matriks RBAC, Invarian 16 (*CS Isolation*), multi-role badge precedence, serta `sanitizeAdminError` |
| [`tests/wibAndMissions.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/wibAndMissions.test.ts) | `253` | Batas tengah malam & minggu ISO WIB (`Asia/Jakarta`), kabisat, BVA cooldown `144` jam, streak login, check-in 7 hari |
| [`tests/dashboardMcid.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/dashboardMcid.test.ts) | `186` | Invarian 14 guardrail MCID `+/- 5` poin & `< 7` hari, jam sirkadian WIB, BVA skor `45/65/80`, route misi |
| [`tests/billingAndTripay.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/billingAndTripay.test.ts) | `226` | Allowlist HTTPS `tripay.co.id`, BVA panjang ref `2/3/80/81`, status & countdown fake-timers, `subscriptionHelpers` (Invarian 2), `coinLedgerHelpers` |
| [`tests/scansAndBenchmark.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/scansAndBenchmark.test.ts) | `240` | Guardrail alergi wajah, normalisasi ingredient Invarian 6/13 + tes adversarial `is_drug_or_banned`, BVA `64/65/84/85`, Golden Benchmark RFC 022 |
| [`tests/repoInvariants.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/repoInvariants.test.ts) | `113` | Zero `service_role`/`any`/`dangerouslySetInnerHTML`/`corsHeaders`, batas `<= 300` baris, Migration `081` & `098`, serta `role="dialog"` + `aria-modal="true"` pada 8 modal admin (Handoff `027`) |

---

## 2. Bukti Verifikasi Verbatim (`2026-12-15`)

### A. Jumlah Baris Berkas Tes (`wc -l tests/*.test.ts`)
```text
  151 tests/adminPermissions.test.ts
  226 tests/billingAndTripay.test.ts
  186 tests/dashboardMcid.test.ts
  113 tests/repoInvariants.test.ts
  240 tests/scansAndBenchmark.test.ts
  253 tests/wibAndMissions.test.ts
 1169 total
```

### B. Hasil `npm test` (`vitest run`) — `VITEST_EXIT_CODE=1`
- **Ringkasan:** `Test Files  1 failed | 5 passed (6)` · `Tests  1 failed | 45 passed (46)` (`Duration  8.82s`).
- **45 tes lulus** pada `adminPermissions.test.ts` (`8/8`), `billingAndTripay.test.ts` (`9/9`), `wibAndMissions.test.ts` (`9/9`), `dashboardMcid.test.ts` (`6/6`), `repoInvariants.test.ts` (`6/6`), dan `7/8` pada `scansAndBenchmark.test.ts`.
- **1 tes gagal (RED sah — temuan adversarial Mode B):**
  ```text
   FAIL  tests/scansAndBenchmark.test.ts > ingredientScanHelpers & scanHistoryHelpers — Invarian 6, 13 & Adversarial Guard > memaksa badge=hindari dan menolak label Aman pada item berbahaya/ilegal (Adversarial Guard)
  AssertionError: expected 'Aman' to be 'Bahaya/Ilegal' // Object.is equality

  Expected: "Bahaya/Ilegal"
  Received: "Aman"

   ❯ tests/scansAndBenchmark.test.ts:145:38
  ```

### C. Linter & Build (`npm run lint` & `npm run build`)
- `npm run lint`:
  ```text
  Found 0 warnings and 0 errors.
  Finished in 152ms on 362 files with 104 rules using 2 threads.
  ```
- `npm run build`:
  ```text
  ✓ 2183 modules transformed.
  ✓ built in 2.89s
  PWA v1.3.0
  mode      generateSW
  precache  109 entries (3024.43 KiB)
  NO_DECLARATION_ARTIFACT_OK
  ```

### D. Diff Allowlist Check (`git diff --name-only`)
```text
docs/handoff/027-inspektur-to-frontend-admin-aria-dialog-parity.md
package-lock.json
package.json
```
*(Berkas untracked baru sebelum laporan ini: `docs/handoff/062-...`, `tests/*.test.ts`, dan `vitest.config.ts` — **`0` berkas di `src/` atau `supabase/` dimodifikasi**.)*

---

## 3. Temuan Adversarial & Tindak Lanjut
- **Temuan RED (`[TEST-01]`):** [`src/utils/ingredientScanHelpers.ts:124-125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L124-L125) masih mengizinkan `badgeLabel: 'Aman'` lolos pada item dengan `is_drug_or_banned: true` akibat ekspresi `badgeLabel = badgeLabel || 'Bahaya/Ilegal'`.
- **Prinsip Clean-Room:** Assertion tidak dilonggarkan dan kode produksi tidak disentuh oleh `role-tester`; tiket perbaikan resmi telah diterbitkan di [`docs/handoff/063-tester-to-frontend-banned-ingredient-badge-label.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/063-tester-to-frontend-banned-ingredient-badge-label.md) untuk menunggu persetujuan user.

---

## 4. Batas Verifikasi Jujur (*Epistemic Honesty*)
- Suite Vitest ini menguji fungsi logika bisnis klien, validator benchmark, dan invarian statis repositori dalam runtime `Node`.
- Pengujian ini **belum** mencakup rendering komponen DOM browser / E2E Playwright, serta **belum** mengeksekusi langsung PostgreSQL RLS/RPC maupun Edge Functions Deno di environment Supabase Staging live.

---

## 5. Verifikasi Pasca-Perbaikan Handoff 063 (GREEN)
- **Perbaikan Produksi (`role-frontend`):** [`src/utils/ingredientScanHelpers.ts:124`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L124) kini memaksa `badgeLabel = 'Bahaya/Ilegal'` saat `item.is_drug_or_banned === true`, tanpa mengubah atau melonggarkan [`tests/scansAndBenchmark.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/scansAndBenchmark.test.ts).
- **Output Verbatim (`npm test`, `npm run lint`, `npm run build`):**
  ```text
  Test Files  6 passed (6)
       Tests  46 passed (46)
    Duration  2.68s

  Found 0 warnings and 0 errors.
  Finished in 89ms on 362 files with 104 rules using 2 threads.

  ✓ 2183 modules transformed.
  ✓ built in 3.05s
  NO_DECLARATION_ARTIFACT_OK
  ```
- **Penutupan Handoff:** [`063-tester-to-frontend-banned-ingredient-badge-label.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/063-tester-to-frontend-banned-ingredient-badge-label.md) diperbarui ke `Status: done`.
