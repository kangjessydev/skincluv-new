# Brief: Pemasangan Suite Tes Otomatis Vitest & Penguncian Invarian (`role-tester`)

- **Untuk:** role-tester   **Dari:** role-asisten   **Tanggal:** 2026-12-15
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-15-tester-vitest-invariant-suite.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-15-tester-vitest-invariant-suite.md) (temuan RED nyata diserahkan ke [`063-tester-to-frontend-banned-ingredient-badge-label.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/063-tester-to-frontend-banned-ingredient-badge-label.md))
- **Disetujui user:** ya (Rekomendasi #1 disetujui user pada 2026-12-15)

## Tujuan
Menutup celah ketiadaan test runner otomatis (`[QA-04]` pada Laporan Fase 7) dengan memasang suite tes `Vitest` (Node-only, Clean-Room Trust Boundary) untuk mengunci RBAC, konversi WIB & misi, MCID 5 poin, Tripay/billing/ledger, validasi/benchmark AI scan, serta invarian statis repositori.

## Konteks
- Rujukan utama: [`docs/project-brief.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-brief.md), [`docs/conventions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/conventions.md), [`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md), dan [`docs/reports/2026-12-14-phase7-cleanroom-final-qa-readiness.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase7-cleanroom-final-qa-readiness.md).
- Profil risiko: **Ketat (Strict)**.

## Yang diminta
Menulis 6 berkas tes (`<= 300` baris/berkas, Clean-Room Independent Oracle, 8 dimensi & BVA `N-1 / N / N+1`):
1. `tests/adminPermissions.test.ts` — matriks RBAC `adminPermissions.ts` (Invarian 16 CS Isolation, role precedence, error sanitizer).
2. `tests/wibAndMissions.test.ts` — batas tengah malam & minggu ISO WIB (`wibTime.ts`) serta streak/check-in/expiry misi (`missionHelpers.ts`).
3. `tests/dashboardMcid.test.ts` — guardrail MCID 5 poin / 7 hari, ritme sirkadian, status/score variant, dan route misi (`dashboardHelpers.ts`).
4. `tests/billingAndTripay.test.ts` — allowlist URL Tripay, validasi ref, status/countdown invoice, subscription tier/kuota Invarian 2, dan mutasi ledger koin (`tripayHelpers.ts`, `invoiceHistoryHelpers.ts`, `subscriptionHelpers.ts`, `coinLedgerHelpers.ts`).
5. `tests/scansAndBenchmark.test.ts` — guardrail alergi wajah, normalisasi ingredient Invarian 6 & 13 (termasuk tes adversarial `is_drug_or_banned`), history scan, serta Golden Benchmark RFC 022 (`faceScanHelpers.ts`, `ingredientScanHelpers.ts`, `scanHistoryHelpers.ts`, `faceScanBenchmarkValidator.ts`).
6. `tests/repoInvariants.test.ts` — penjaga statis repositori (zero `service_role`/`any`/`dangerouslySetInnerHTML`, batas `<= 300` baris, constraint DB `081` & `098`, dan `role="dialog"` + `aria-modal="true"` pada 8 komponen modal admin dari Handoff 027).

## Di luar cakupan
- **DILARANG keras mengubah satu baris pun kode produksi** di `src/` atau `supabase/`, maupun `vite.config.ts` / `tsconfig*.json`.
- **DILARANG melonggarkan assertion** bila ditemukan kegagalan RED nyata pada kode produksi; wajib dibiarkan RED dan dilaporkan lewat tiket handoff terpisah.
- Tidak mencakup E2E browser Playwright atau panggilan Supabase/Deno live.

## Kriteria selesai
- Seluruh berkas tes `<= 300` baris, lolos `npm run lint` (`oxlint`: 0 errors/0 warnings) dan `npm run build` (`tsc -b && vite build`: 0 errors).
- `npm test` mengeksekusi seluruh 6 suite secara deterministik, bukti output tercatat di `docs/reports/`, dan `git diff --name-only` menunjukkan 0 perubahan di `src/` maupun `supabase/`.
