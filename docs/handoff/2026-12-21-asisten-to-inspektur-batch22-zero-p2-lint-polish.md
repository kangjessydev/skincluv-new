# Brief: Batch 2.2 — Strict Audit-Only & Live Orca Browser Verification (`role-inspektur`)

- **Untuk:** `role-inspektur`   **Dari:** `role-asisten`   **Tanggal:** 2026-12-21
- **Status:** done
- **Disetujui user:** ya (syarat wajib user: `role-tester` & `role-inspektur` setelah pekerjaan selesai)
- **Diselesaikan di:** [`docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md) (`APPROVED`)

## Tujuan
Melakukan audit independen (*Clean-Room Trust Boundary*, **Audit-Only**) dan verifikasi live browser via `orca` CLI terhadap seluruh perubahan Batch 2.2 (`feat/tailwind-shadcn-rebuild`), guna menentukan apakah branch naik dari `APPROVED WITH MINOR NOTES` menjadi **`APPROVED`**.

## Konteks
- Branch aktif: `feat/tailwind-shadcn-rebuild` (`HEAD`: `268f07b` + working tree Batch 2.2).
- Acuan wajib: `AGENTS.md`, `docs/decisions.md` (`ADR 003`, `ADR 004`), `docs/conventions.md`, [`2026-12-21-inspektur-tahap2-full-tailwind.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-tahap2-full-tailwind.md) (§4 & §8), [`2026-12-21-frontend-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md), dan [`2026-12-21-tester-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-tester-batch22-zero-p2-lint-polish.md) (catatan: temuan RED `formatIdrCurrency(-0)` telah diperbaiki di `src/utils/ledgerFormatters.ts:46` dan perlu Anda verifikasi ulang secara independen).
- Profil risiko proyek: **Ketat (Strict)**.

## Yang diminta
### A. Verifikasi Statik, Allowlist & Build Gates
1. `git status --short` dan `git diff --stat`: pastikan **0 perubahan** di `supabase/` (selain untracked `supabase/.branches/` pra-eksis), `src/store/`, `src/types/`, `src/hooks/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`, atau `.env*`.
2. `npm run lint` (`oxlint`): pastikan `0 errors`, `<= 2 warnings` (hanya 2 warning CVA `Button.tsx` & `Badge.tsx`, **`0` `react-hooks(exhaustive-deps)`**).
3. `npm test` (`vitest run`): pastikan seluruh `22/22` file tes (`210/210` tes, termasuk `tests/batch22ZeroP2AndPolish.test.ts` yang sebelumnya RED di `-0`) **PASS**.
4. `npm run build:app` (`0` chunk Admin) dan `npm run build:admin` (`0` chunk Consumer).
5. Cek `dist/assets/index-*.css`:
   - Memuat `.font-display{font-family:var(--font-display)}` (bukan literal `Nunito`).
   - Ukuran `< 110 kB`, `0` `cluv-`, `0` `--cluv-`, `0` `@layer legacy`.
6. Cek `src/index.css` `< 130L`, seluruh file tersentuh `src/**/*.{ts,tsx}` `<= 300L`, `0 any`, `0 #hex/rgb()/rgba()`, `0 transition-all`, dan `0` API key/secret bocor.

### B. Verifikasi Live Orca Browser (`orca` CLI)
- Baca `.agents/skills/orca-cli/SKILL.md` jika perlu sintaks `orca browser`.
- Cek apakah dev server aktif di `http://localhost:5173`; jika belum, jalankan sementara `npm run dev -- --port 5173` di background dan **WAJIB** hentikan setelah seluruh tab ditutup (`tabs: []`).
- **Rute Publik (`1280×800`):**
  - `/` → cek `getComputedStyle(h1).fontFamily` tetap **`Nunito`**, `overflow: false`, `0` console error, `0` HTTP `>= 400`.
- **Rute Terautentikasi (jika sesi login aktif di browser Orca):**
  - `/admin`, `/admin/users`, `/admin/transactions?tab=biaya-ai`, `/admin/products?tab=bahan`, `/admin/settings` → pastikan `getComputedStyle(h1).fontFamily` menyelesaikan **`Inter`** di **seluruh 5 rute Admin**.
  - `/admin/products?tab=bahan` (`1280×800`) → ukur `wrapSw` vs `wrapCw` tabel; konfirmasi **`wrapSw <= wrapCw` (`noHScroll: true`)** dan tombol aksi (`Edit`, icon hapus) masuk penuh ke dalam wrapper & viewport.
  - Di `/admin/products?tab=bahan`, buka modal `Tambah Entri Bahan Baru` → cek label tombol submit **`Simpan Bahan`**, lalu tutup dengan `Escape`.
  - Di `/admin/users`, buka modal `Ringkasan Bantuan CS` → cek angka mutasi credits memakai pemisah ribuan (`+5.000`, `-10`) dan label tipe terbaca manusiawi (bukan raw `ai_usage`/`admin_adjustment`), lalu tutup dengan `Escape`.
  - Di `/admin/transactions?tab=biaya-ai` → cek nilai negatif IDR/USD (bila ada) tampil `-Rp ...` / `-$...` tanpa spasi aneh `Rp - ...`.
  - Di `/missions` (`390×844`) → pastikan tidak ada duplikasi badge `"Check-in Harian WIB"` dan tidak ada `• ⚡` ganda pada badge `"Siap Klaim"`.
  - Di `/chatbot` (`390×844` & `1280×800`) → pastikan `h1` tetap **`Nunito`** dan tidak ada regresi visual.
- **Jika sesi browser Orca sedang logout:** laporkan jujur rute terautentikasi sebagai `belum terverifikasi (sesi browser tidak login)` dan jangan pernah mem-bypass auth atau membaca `.env`.
- **Wajib penutup:** tutup seluruh tab Orca browser (`tabs: []`) dan matikan dev server sementara jika Anda yang memulainya.

### C. Laporan & Penutupan Handoff
- Tulis laporan ke `docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md` dengan putusan akhir jelas: **`APPROVED`**, **`APPROVED WITH MINOR NOTES`**, atau **`CHANGES REQUIRED`**.
- Ubah `Status: done` dan isi `Diselesaikan di:` pada handoff ini.

## Di luar cakupan (Batas Wewenang Audit-Only Mutlak)
- **DILARANG** mengubah satu baris pun di `src/`, `tests/`, `supabase/`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `CHANGELOG.md`, `docs/decisions.md`, atau `docs/project-brief.md`.
- **DILARANG** menjalankan `git commit`, `git push`, merge, atau deploy.
- **DILARANG** memanggil API Gemini berbayar atau membaca rahasia `.env*`.

## Kriteria selesai
- Seluruh pemeriksaan statik, build, allowlist, dan live browser (sesuai ketersediaan sesi login) tercatat dengan bukti empiris nyata (`file:baris` / angka / output).
- Tab browser ditutup (`tabs: []`) dan tidak ada proses dev server sementara yang tertinggal.
- Laporan `docs/reports/2026-12-21-inspektur-batch22-zero-p2-lint-polish.md` selesai dengan verdict tegas dan handoff ini berstatus `done`.
