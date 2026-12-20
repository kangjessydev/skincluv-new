# Handoff: role-asisten → role-inspektur (live-visual-ux-audit-all-pages)

- **Dari:** role-asisten   **Untuk:** role-inspektur
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [2026-12-20-inspektur-live-visual-ux-audit-all-pages.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Audit 51 halaman sebelumnya (`2026-12-20-master-audit-51-pages-6-edge-100-migrations.md`) baru berupa audit kode statis. Diperlukan **audit visual & fungsional live browser (Desktop `1280×800` & Mobile `390×844`)** terhadap seluruh halaman Konsumen + Admin inti, sekaligus audit kuantitatif kode Anti-Slop (`transition: all`, modal duplikat, `<button>` mentah) dan **audit dampak pemangkasan 12+ halaman Admin** terhadap `AdminSubRouter.tsx`, `adminNavConfig.ts`, Invarian 1–23 (`AGENTS.md`), dan `tests/`.

## Bukti
- Server lokal aktif: Vite `http://localhost:5173/` (`HTTP 200`), Supabase `http://127.0.0.1:54321` (`HTTP 200`).
- Akun uji lokal: `user@skincluv.local` / `SkincluvDev123!` (konsumen), `admin@skincluv.local` / `SkincluvAdmin123!` (super_admin).
- Konsumen `/chatbot` berada di luar `<AppLayout />`, sedangkan rute konsumen lain masih memakai `<AppLayout />` lama.
- `AdminDashboardPage.tsx` & `adminNavConfig.ts` masih membungkus 18 halaman Admin dengan istilah teknis/enterprise.

## Tindakan yang disarankan
1. Baca `/home/kangjessy/.gemini/config/skills/orca-cli/references/browser.md` dulu. Gunakan `$ORCA_CLI_COMMAND browser ... --headless` (selalu `--value-stdin` untuk password; tutup semua tab browser setelah selesai). **JANGAN memicu panggilan API Gemini berbayar** di `/face-scan` atau `/ingredient-scan` — cukup inspeksi render UI/layout/interaksi lokal.
2. **Inspeksi Live Browser Konsumen (`user@skincluv.local`)** di **Desktop (`1280×800`)** dan **Mobile (`390×844`, `--mobile`)**:
   `/chatbot`, `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile`, `/profile/skin`, `/profile/billing`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, `/faq`.
   Cek console errors, HTTP `>= 400`, overflow horizontal, konsistensi shell/navigasi, dan lihat screenshot nyata dengan `read_file` untuk halaman kunci (minimal `/chatbot`, `/dashboard`, `/face-scan`, `/ingredient-scan`, `/missions`, `/paket`, `/profile`).
3. **Inspeksi Live Browser Admin (`admin@skincluv.local`)** di **Desktop (`1280×800`)** dan **Mobile (`390×844`, `--mobile`)**:
   `/admin`, `/admin/users`, `/admin/transactions`, `/admin/products`, `/admin/models`, `/admin/inbox`, `/admin/financials`, `/admin/market-intelligence`.
   Cek console/network errors, jargon membingungkan, overflow tabel di mobile, serta screenshot nyata dengan `read_file`.
4. **Audit Kode Anti-Slop, Duplikasi & Dampak Pemangkasan Admin:**
   - Hitung lokasi nyata `transition: all` di `src/styles/cluv/`, modal/backdrop duplikat (`file:baris`), tombol `<button>` mentah vs `<Button>`, dan halaman non-reusable.
   - Telusuri dampak menghapus/memangkas 12+ halaman UI Admin (`financials`, `market-intelligence`, `training/datasets`, `knowledge/handbook`, `knowledge/ingredients`, `knowledge/formulas`, `logs`, `audit-logs`, `system-health`, `missions`, serta melebur `pricing` & `prompts` & `inbox` ke tab 5 menu inti) terhadap **Invarian 1–23** (`AGENTS.md`), `AdminSubRouter.tsx`, `adminNavConfig.ts`, `AdminLayout.tsx`, link lintas-halaman, dan seluruh berkas di `tests/`.
5. Simpan laporan berbobot (High Signal-to-Noise) di `docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md` (kelompokkan: **Harus Dirombak/Hapus (P0/P1)** vs **Poles Ringan (P2)** vs **Tahan Fase P2 Co-Founder**).

## Di luar cakupan
- DILARANG keras mengubah satu baris pun di `src/`, `supabase/`, `tests/`, `package.json`, atau `.agents/`.
- DILARANG membaca/mencetak `supabase/.env.local` atau memanggil `git commit`/`git push`.
- DILARANG men-trigger panggilan API AI berbayar saat inspeksi `/face-scan` dan `/ingredient-scan`.

## Kriteria selesai
- Laporan `docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md` selesai berisi scorecard live Desktop & Mobile (15 rute konsumen + 8 rute admin), bukti console/network & screenshot, hitungan `transition: all`/duplikasi UI nyata (`file:baris`), serta matriks dampak pemangkasan Admin terhadap Invarian 1–23 & `tests/`.
- Seluruh tab Orca headless browser sudah ditutup bersih.
- Status tiket handoff ini diubah menjadi `Status: done` dengan `Diselesaikan di:` mengarah ke laporan tersebut.

## Disetujui user
ya (perintah `/role-asisten selesaikan` untuk Langkah 1 read-only)
