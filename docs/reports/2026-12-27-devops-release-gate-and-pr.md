# Laporan `role-devops` — Batch 2.2 Release Gate, Clean Cherry-Pick Patch & GitHub PR

- **Tanggal:** 2026-12-27
- **Peran:** `role-devops` (Mode B — Serverless / PaaS: Cloudflare Workers + Supabase)
- **Handoff Masuk:** [`docs/handoff/2026-12-27-asisten-to-devops-batch22-commit-pr-release-prep.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-27-asisten-to-devops-batch22-commit-pr-release-prep.md)
- **Strategi Eksekusi:** **Opsi A** — preserve & push Batch 2.2 di `feat/tailwind-shadcn-rebuild`, lalu clean cherry-pick ke branch patch `fix/admin-p3-format-usd-wib-date` dari `origin/main@5108144` → PR ke `main`.
- **GitHub Pull Request Live:** **https://github.com/kangjessydev/skincluv-new/pull/1** (`fix/admin-p3-format-usd-wib-date` → `main`)
- **Acuan Audit Independen:** [`docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md) (`APPROVED` — `0 P0`, `0 P1`, `0 P2`, 2 catatan P3 ditutup).
- **Keamanan & Batas Wewenang:** `0` rahasia/`.env`/API key/IP mentah ditulis; `0` push/merge langsung ke `main` atau `development`; `0` `git push --force`; `0` perubahan manual pada `src/`, `tests/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`; worktree `/home/kangjessy/Documents/projects/skinscan/skincluv` dan `supabase/.branches/` tidak disentuh.

---

## 1. Ringkasan Git & Commit SHA (Kedua Branch)

### 1.1 Temuan Fail-Safe Awal (Alasan Memilih Opsi A)
Pemeriksaan pre-flight menemukan bahwa `main` dan `origin/main` sudah maju ke **`5108144`** (`fix(ops): remove stale project ref and support publishable key in keepalive`), yaitu **`8` commit di depan `c23f7da`** (`c9d2fe8`..`5108144` — memuat `ADR 005` Pivot Skincluv Sintesis Tahap 0/1/2, migrasi `20240001000104`–`107`, `check-script-compliance`, `wrangler.jsonc`, dan `uqr@^0.1.3`).
- `git merge-base --is-ancestor c23f7da origin/main` → **`true`** (`59` commit `362159a..c23f7da` beserta migrasi `093`–`103` sudah masuk ke `main`).
- Namun **2 perbaikan P3 Batch 2.2** (`formatUsd` `-0.00` guard & `AdminUsersTable.tsx` `timeZone: 'Asia/Jakarta'`) terverifikasi **belum ada** di `origin/main@5108144`.
- Karena itu eksekusi beralih ke **Opsi A** agar PR ke `main` ringkas, akurat, dan tanpa regresi atau duplikasi riwayat.

### 1.2 Tabel Branch & Commit SHA
| Branch | Base / Parent | Commit SHA | Deskripsi | Push Remote |
| :--- | :--- | :--- | :--- | :---: |
| `feat/tailwind-shadcn-rebuild` | `c23f7da` (`origin` lama `268f07b`) | **`be48f69`** | `fix(admin,test): close final P3 polish (formatUsd -0.00 guard & WIB timezone in AdminUsersTable)` (tepat `7` file allowlist, `98 insertions(+), 3 deletions(-)`) | Ter-push (`268f07b..be48f69`, tanpa `--force`) |
| `fix/admin-p3-format-usd-wib-date` | `origin/main` (`5108144`) | **`b6b2b0f`** | Clean `git cherry-pick be48f69` (`0` konflik, tepat `7` file, `98 insertions(+), 3 deletions(-)`) | Ter-push (`origin/fix/admin-p3-format-usd-wib-date`, tanpa `--force`) |
| `fix/admin-p3-format-usd-wib-date` | `b6b2b0f` | *(commit DevOps ini)* | `docs(devops): add release gate report and PR checklist for P3 polish` (`2` file DevOps) | Ter-push ke `origin/fix/admin-p3-format-usd-wib-date` |

### 1.3 Allowlist 7 File Commit Patch (`be48f69` / `b6b2b0f`)
1. `CHANGELOG.md`
2. `docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`
3. `docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md`
4. `docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md`
5. `src/components/admin/financials/financialCalculations.ts`
6. `src/components/admin/users/AdminUsersTable.tsx`
7. `tests/batch22ZeroP2AndPolish.test.ts`

Cakupan PR #1: **`0` migrasi DB baru**, **`0` perubahan Edge Function**, **`0` perubahan konfigurasi/lockfile**.

---

## 2. Bukti *Local Release Gate* Penuh

### 2.1 Pada `fix/admin-p3-format-usd-wib-date` (`b6b2b0f` di atas `origin/main@5108144`, pasca `npm ci`)
| Gate | Perintah | Status | Bukti Output Nyata |
| :--- | :--- | :---: | :--- |
| Dependency Sync | `npm ci` | **LULUS** | `exit 0` — `added 590 packages, and audited 597 packages in 16s` (menyelaraskan `uqr@^0.1.3` dari `origin/main`; `5 moderate` berada di dependensi dev, cek produksi di baris berikut) |
| Prod Audit | `npm audit --omit=dev --audit-level=moderate` | **LULUS** | `exit 0` — **`found 0 vulnerabilities`** |
| Linter | `npm run lint` (`oxlint`) | **LULUS** | `exit 0` — **`Found 2 warnings and 0 errors.`** (`621ms`, `411` files, `104` rules); hanya `react(only-export-components)` di `src/components/ui/Button.tsx:213` (`buttonVariants`) & `src/components/ui/Badge.tsx:76` (`badgeVariants`) |
| Test Suite | `npm test` (`vitest run`) | **LULUS** | `exit 0` — **`Test Files 26 passed (26)`**, **`Tests 237 passed (237)`** (`32.42s`) |
| Build Consumer | `npm run build:app` (`VITE_APP_SURFACE=app`) | **LULUS** | `exit 0` (`5.14s`) — `47` JS chunks, **`0` Admin chunks (`NONE (0)`)**, CSS **`103.78 kB` (`103,785 B`, gzip `15.93 kB`)**, PWA `56 entries (1682.92 KiB)` |
| Build Admin | `npm run build:admin` (`VITE_APP_SURFACE=admin`) | **LULUS** | `exit 0` (`4.21s`) — `24` JS chunks, **`0` Consumer chunks (`NONE (0)`)**, CSS **`103.78 kB` (`103,785 B`, gzip `15.93 kB`)** |

### 2.2 Baseline Awal Sebelum Cherry-Pick (`feat/tailwind-shadcn-rebuild` @ `c23f7da` + working tree)
- `npm audit --omit=dev --audit-level=moderate`: **`found 0 vulnerabilities`** (`exit 0`).
- `npm run lint`: **`Found 2 warnings and 0 errors.`** (`395ms`, `366` files, `104` rules).
- `npm test`: **`Test Files 22 passed (22)`**, **`Tests 212 passed (212)`** (`12.22s`, `exit 0`).
- `npm run build:app`: `exit 0`, `43` JS chunks, `0` Admin chunks, CSS `105,012 B` (`105.01 kB`, gzip `16.10 kB`), PWA `53 entries (1614.55 KiB)`.
- `npm run build:admin`: `exit 0`, `23` JS chunks, `0` Consumer chunks, CSS `105,012 B` (`105.01 kB`, gzip `16.10 kB`).

---

## 3. Catatan Operasional Terpisah untuk User (Independen dari PR #1)

> **Penting:** PR #1 murni frontend + tes + dokumentasi (`0` migrasi DB, `0` Edge Function). Daftar di bawah hanya sebagai pengingat sinkronisasi lingkungan live untuk `main` (`5108144`) yang sudah memuat `c23f7da` + **ADR 005** (migrasi `093`–`107`, `8` Edge Functions di `supabase/config.toml`, dan `wrangler.jsonc`).

### 3.1 Checklist Supabase DEV (`gapctakvmorjafqxaqjk`) & PROD (`vxyyediuoyxbozbizswi`)
- [ ] **Backup database PROD** sebelum menjalankan migrasi apa pun (simpan terenkripsi di luar webroot / gunakan `scripts/backup-supabase-encrypted.sh`).
- [ ] **Migrasi (`20240001000093` s.d. `20240001000107`, total 15 file sejak `092`):** cek status terlebih dahulu dengan `supabase migration list` sebelum `db push`:
  ```bash
  # DEV
  supabase link --project-ref gapctakvmorjafqxaqjk
  supabase migration list
  supabase db push

  # PROD (hanya setelah backup & verifikasi DEV)
  supabase link --project-ref vxyyediuoyxbozbizswi
  supabase migration list
  supabase db push
  ```
- [ ] **Edge Functions (total `8` di `supabase/config.toml` pada `origin/main`):**
  ```bash
  # Dengan verify_jwt = true
  supabase functions deploy invoke-ai
  supabase functions deploy tripay-invoice
  supabase functions deploy tripay-check-status
  supabase functions deploy admin-set-api-key
  supabase functions deploy admin-system-health

  # Dengan verify_jwt = false (WAJIB --no-verify-jwt)
  supabase functions deploy tripay-webhook --no-verify-jwt
  supabase functions deploy submit-contact --no-verify-jwt
  supabase functions deploy check-script-compliance --no-verify-jwt
  ```
  *(Catatan: `check-script-compliance` ditambahkan oleh ADR 005 di `origin/main` dan terkonfigurasi `verify_jwt = false` di `supabase/config.toml`.)*
- [ ] **Template Email Auth OTP:** pastikan template email Supabase memuat placeholder `{{ .Token }}` agar kode OTP 6 digit muncul di email pengguna.
- [ ] **Auth Redirect URLs:** verifikasi `https://skincluv.com/auth/callback`, `https://app.skincluv.com/auth/callback`, dan `https://admin.skincluv.com/auth/callback`.
- [ ] **Secrets & Platform Deploy:** verifikasi secret Turnstile, Tripay, dan AI Vault di Supabase Dashboard, serta konfigurasi deploy Cloudflare Workers (`wrangler.jsonc`, `name: "skincluv-app"`, `assets.directory: "./dist"`, `not_found_handling: "single-page-application"`).

---

## 4. Rollback Plan
Karena **PR #1** hanya memuat 2 perbaikan frontend P3 + tes + dokumentasi (tanpa perubahan skema DB atau Edge Functions), rollback pasca-merge dapat dilakukan dalam satu langkah aman:

```bash
git checkout main && git pull origin main
git revert -m 1 <merge-commit-sha>
git push origin main
```

---

## 5. Pengingat Keamanan (*Security Lock Reminder*)
- Jangan pernah menempelkan nilai token/secret Supabase, Cloudflare, Tripay, Turnstile, maupun API key AI ke deskripsi PR, commit, atau laporan.
- Bila token deploy sementara dibuat khusus untuk sesi rilis produksi, cabut/rotasi kembali setelah deploy & smoke check selesai.
- Pastikan seluruh pengujian pasca-merge dilakukan juga pada permukaan publik (`/`, `/w/demo-glowlab`) dan Admin (`/admin/users`, `/admin/transactions?tab=biaya-ai`).
