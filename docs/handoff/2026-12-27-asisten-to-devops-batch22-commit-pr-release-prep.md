# Brief: Option A — Sync `feat/tailwind-shadcn-rebuild` + Clean Cherry-Pick Patch PR (`fix/admin-p3-format-usd-wib-date` → `main@5108144`)

- **Untuk:** `role-devops`   **Dari:** `role-asisten`   **Tanggal:** 2026-12-27
- **Status:** done
- **Disetujui user:** ya (user meminta seluruh langkah yang bisa dieksekusi diselesaikan otomatis; merge ke `main` & deploy eksternal tetap di tangan user)
- **Diselesaikan di:** [`docs/reports/2026-12-27-devops-release-gate-and-pr.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-27-devops-release-gate-and-pr.md) (PR live: https://github.com/kangjessydev/skincluv-new/pull/1)

## Konteks Faktual Terverifikasi
- `origin/main` / `main` saat ini berada di **`5108144`** (`fix(ops): remove stale project ref and support publishable key in keepalive`).
- `c23f7da` **sudah menjadi ancestor `origin/main`**, dan `origin/main` berada **8 commit di depan `HEAD`** (`ADR 005` Pivot Skincluv Sintesis Tahap 0/1/2, migrasi `20240001000104`–`107`, `wrangler.jsonc`, serta `uqr@^0.1.3` di `package.json`).
- **2 perbaikan P3 Batch 2.2** (`formatUsd` `-0.00` guard & `AdminUsersTable.tsx` `formatDate` `timeZone: 'Asia/Jakarta'`) + 2 tes regresi **belum ada** di `origin/main`, dan telah lulus `role-tester` (`22/22` file, `212/212` tes) serta `role-inspektur` **`APPROVED`**.
- **Scope PR ini murni frontend + tes + laporan (`0` migrasi DB baru, `0` perubahan Edge Function).**

## Yang diminta (Opsi A)
1. **Preserve & Push pada `feat/tailwind-shadcn-rebuild`:**
   - Pastikan `git branch --show-current` adalah `feat/tailwind-shadcn-rebuild`.
   - Stage **SECARA EKSPLISIT HANYA** 7 berkas teraudit (DILARANG `git add -A` atau `git add .`):
     - `CHANGELOG.md`
     - `src/components/admin/financials/financialCalculations.ts`
     - `src/components/admin/users/AdminUsersTable.tsx`
     - `tests/batch22ZeroP2AndPolish.test.ts`
     - `docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`
     - `docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md`
     - `docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md`
   - Verifikasi `git diff --cached --name-only` memuat tepat 7 berkas tersebut (0 `supabase/.branches/`, 0 handoff, 0 `.env*`).
   - Commit: `fix(admin,test): close final P3 polish (formatUsd -0.00 guard & WIB timezone in AdminUsersTable)`
   - Catat `PATCH_SHA=$(git rev-parse --short HEAD)`.
   - Push: `git push origin feat/tailwind-shadcn-rebuild` (mensinkronkan `c23f7da` + `PATCH_SHA`; tanpa `--force`).

2. **Buat Branch Patch Bersih dari `origin/main` (`5108144`) & Cherry-Pick:**
   - Jalankan `git checkout -b fix/admin-p3-format-usd-wib-date origin/main`.
   - Jalankan `git cherry-pick <PATCH_SHA>` (wajib bersih 0 konflik; jika ada konflik: `git cherry-pick --abort`, kembali ke `feat/tailwind-shadcn-rebuild`, dan laporkan `BLOCKED`).
   - Jalankan `npm ci` agar `node_modules` sinkron dengan `package-lock.json` milik `origin/main` (`uqr@^0.1.3`).
   - Jalankan **Local Release Gate penuh** di atas `fix/admin-p3-format-usd-wib-date` (`origin/main@5108144` + cherry-pick):
     - `npm audit --omit=dev --audit-level=moderate`
     - `npm run lint`
     - `npm test`
     - `npm run build:app` (`0` Admin chunks)
     - `npm run build:admin` (`0` Consumer chunks)

3. **Push Branch Patch & Buka GitHub PR Akurat (`fix/admin-p3-format-usd-wib-date` → `main`):**
   - `git push -u origin fix/admin-p3-format-usd-wib-date` (tanpa `--force`).
   - Cek `gh pr list --head fix/admin-p3-format-usd-wib-date` agar tidak duplikat.
   - Buat PR via `gh pr create --base main --head fix/admin-p3-format-usd-wib-date`:
     - **Title:** `fix(admin,test): close final Batch 2.2 P3 polish (formatUsd -0.00 guard & WIB timezone)`
     - **Body:**
       - Cakupan tepat: 2 perbaikan P3 (`formatUsd` guard `-0.00` di `financialCalculations.ts`, `timeZone: 'Asia/Jakarta'` pada `AdminUsersTable.tsx` `formatDate`), 2 tes regresi di `tests/batch22ZeroP2AndPolish.test.ts`, pembaruan `CHANGELOG.md`, dan addendum laporan QA Batch 2.2. **0 migrasi DB dan 0 perubahan Edge Function di PR ini.**
       - Bukti nyata *Local Release Gate* terbaru di atas `origin/main@5108144` (`npm audit`, `oxlint`, `vitest`, `build:app`, `build:admin`) + referensi sign-off `role-inspektur` `APPROVED`.
       - Catatan operasional terpisah (informasional): `main` (`5108144`) sudah memuat `c23f7da` & `ADR 005` Tahap 0/1/2 (migrasi `20240001000104`–`107`, `wrangler.jsonc`); ingatkan user untuk memastikan sinkronisasi live Supabase DEV (`gapctakvmorjafqxaqjk`) & PROD (`vxyyediuoyxbozbizswi`) (`093`–`107`, 7 Edge Functions dengan `--no-verify-jwt` pada `tripay-webhook` & `submit-contact`, template email OTP `{{ .Token }}`, Auth Redirect URLs, secret Turnstile/AI Vault) independen dari PR patch frontend ini.
       - **Rollback Plan:** 1 perintah `git revert <merge-sha>` di `main`.

4. **Laporan DevOps, Commit #2, Push & Kembalikan Worktree ke `feat/tailwind-shadcn-rebuild`:**
   - Tulis `docs/reports/2026-12-27-devops-release-gate-and-pr.md` (nol rahasia/IP mentah; cantumkan SHA di kedua branch, URL PR live, output gate penuh di atas `origin/main@5108144`, rollback plan, dan checklist operasional user).
   - Ubah handoff ini ke `Status: done` dan isi `Diselesaikan di:`.
   - Stage **HANYA** 2 file DevOps tersebut (`docs/reports/2026-12-27-devops-release-gate-and-pr.md` & `docs/handoff/2026-12-27-asisten-to-devops-batch22-commit-pr-release-prep.md`), commit `docs(devops): add release gate report and PR checklist for P3 polish`, lalu `git push origin fix/admin-p3-format-usd-wib-date`.
   - Kembalikan worktree dengan bersih: `git checkout feat/tailwind-shadcn-rebuild` dan pastikan `git status --short` hanya menampilkan `?? supabase/.branches/`.

## Di luar cakupan
- **DILARANG** push/merge langsung ke `main` atau `development`, atau `--force`.
- **DILARANG** mengedit manual `src/`, `tests/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`, atau `.env*`.
- **DILARANG** menyentuh worktree `/home/kangjessy/Documents/projects/skinscan/skincluv` atau `supabase/.branches/`.
- **DILARANG** menulis token, API key, isi `.env`, atau IP mentah di laporan/PR/commit.

## Kriteria selesai
- Commit `PATCH_SHA` ter-push ke `origin/feat/tailwind-shadcn-rebuild`.
- `git cherry-pick <PATCH_SHA>` bersih 0 konflik pada `fix/admin-p3-format-usd-wib-date` (`origin/main@5108144`).
- Seluruh *Local Release Gate* lulus pada `fix/admin-p3-format-usd-wib-date`.
- GitHub PR (`fix/admin-p3-format-usd-wib-date` → `main`) live & akurat + laporan DevOps & handoff `Status: done` ter-push.
- Worktree kembali ke `feat/tailwind-shadcn-rebuild` dengan `git status --short` akhir hanya `?? supabase/.branches/`.
