# Brief: Batch 2.2 — Clean-Room Independent Testing & Regression Guards (`role-tester`)

- **Untuk:** `role-tester`   **Dari:** `role-asisten`   **Tanggal:** 2026-12-21
- **Status:** done
- **Disetujui user:** ya (syarat wajib user: `role-tester` & `role-inspektur` setelah pekerjaan selesai)
- **Diselesaikan di:** [`docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md) (RED nyata: `formatIdrCurrency(-0)` → `'Rp -0'` di `src/utils/ledgerFormatters.ts:45-49`; menunggu fix `role-frontend`)

## Tujuan
Menjalankan verifikasi independen dan menambahkan tes perilaku + guard regresi permanen untuk seluruh perubahan Batch 2.2 (`feat/tailwind-shadcn-rebuild`).

## Konteks
- Branch aktif: `feat/tailwind-shadcn-rebuild` (working tree memuat hasil `role-frontend` Batch 2.2).
- Laporan builder: [`docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md).
- Handoff builder: [`docs/handoff/2026-12-21-asisten-to-frontend-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-21-asisten-to-frontend-batch22-zero-p2-lint-polish.md).
- Profil risiko proyek: **Ketat (Strict)**.

## Yang diminta
Tambahkan tes regresi permanen dan tes perilaku nyata (boleh di [`tests/tahap2ZeroVanillaCssAndSingleUi.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/tahap2ZeroVanillaCssAndSingleUi.test.ts) dan/atau berkas tes baru `tests/batch22ZeroP2AndPolish.test.ts`) yang mencakup:

1. **Dynamic `--font-display` guard:**
   - Pastikan `src/index.css` mendeklarasikan `--font-display` dan `--font-admin` di dalam blok `@theme { ... }` **non-inline** (BUKAN di dalam `@theme inline { ... }`).
   - Pastikan jika `dist/assets/index-*.css` tersedia, rule `.font-display` memakai `var(--font-display)` (bukan literal `Nunito` yang ter-inline statis).
2. **Behavioral test formatter mata uang negatif/nol/NaN/null:**
   - `formatIdrCurrency` (`@/utils/ledgerFormatters`): `-253` → `'-Rp 253'`, `0` → `'Rp 0'`, `15000` → `'Rp 15.000'`, `NaN` → `'Rp 0'`, `null` → `'Rp 0'`.
   - `formatUsd` (`@/components/admin/financials/financialCalculations`): `(-0.02, 2)` → `'-$0.02'`, `(1.2345, 4)` → `'$1.2345'`, `(NaN, 2)` → `'$0.00'`.
   - Pastikan kedua tes juga menguji nilai batas positif kecil / `-0` (mis. `formatIdrCurrency(-0) === 'Rp 0'`, `formatUsd(-0, 2) === '$0.00'`).
3. **CS modal & polish regression guards:**
   - `src/components/admin/users/CsCustomerSummaryModal.tsx` mengimpor dan memakai `formatSignedCredits`, `getCoinDirection`, `getCoinTypeLabel` dari `@/utils/coinLedgerHelpers`, tidak memuat `render: (tx) => tx.type` atau `` `+${tx.amount}` `` mentah, serta menyertakan `timeZone: 'Asia/Jakarta'` pada seluruh panggilan `toLocaleDateString('id-ID', ...)` di file tersebut.
   - `src/components/admin/knowledge-base/IngredientEditorModal.tsx` tidak memuat `'Simpan Parameter'`, dan memuat `'Simpan Perubahan'` + `'Simpan Bahan'`.
   - `src/components/missions/DailyCheckinCard.tsx` tidak menduplikasi `'Check-in Harian WIB'` dan memakai `'Mulai Streak Hari Ini'`.
   - `src/components/missions/MissionsWalletCard.tsx` tidak menggabungkan `dot` + `icon={<Zap` pada badge `readyCount > 0`.
4. **Zero `react-hooks(exhaustive-deps)` guard:**
   - Jalankan `npx oxlint --format=github src/ tests/` (boleh sekaligus via `execFileSync` di dalam tes atau cek eksplisit di laporan — direkomendasikan guard eksplisit di laporan + verifikasi dalam tes bila cepat & deterministik) untuk memastikan **`0` warning `react-hooks(exhaustive-deps)`** dan **`0` warning di `tests/`**.
5. **Jalankan verifikasi akhir:**
   - `npm test` (`exit 0`, seluruh suite & tes hijau).
   - `npx oxlint tests/` (`0 warnings`, `0 errors`).
6. **Laporan & Penutupan Handoff:**
   - Tulis laporan ke `docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md`.
   - Ubah `Status: done` dan isi `Diselesaikan di:` pada handoff ini.

## Di luar cakupan
- **DILARANG** mengubah berkas produksi di `src/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`, `CHANGELOG.md`, atau `.env*`.
- **DILARANG** melemahkan assertion tes yang sudah ada.
- **DILARANG** menjalankan `git commit`, `git push`, merge, atau deploy.
- **DILARANG** memanggil API Gemini berbayar.

## Kriteria selesai
- Seluruh 4 kelompok tes/guard Batch 2.2 aktif, bermakna (non-tautologis), dan lulus.
- `npm test` → `exit 0` (`100%` lulus, `0` skipped baru).
- `npx oxlint tests/` → `0 warnings`, `0 errors`.
- `npx oxlint --format=github src/ tests/` → `0` `react-hooks(exhaustive-deps)` warnings.
- Laporan `docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md` dan handoff ini (`Status: done`) selesai; `git status --short` membuktikan hanya `tests/` + laporan + handoff ini yang disentuh `role-tester`.
