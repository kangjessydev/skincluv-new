# Handoff: role-asisten → role-frontend (Fase 6 Batch 6F-2: Admin Catalog, Missions, Market Intelligence, & Training Datasets)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6f2-admin-ops-catalog-intel-datasets.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6f2-admin-ops-catalog-intel-datasets.md)
- **Basis Commit:** `e0e2b3e` (*feat(admin-ui): phase 6 batch 6f-1 modular admin knowledge hub*)
- **Prioritas:** tinggi (P0/P1 Keamanan XSS URL, Schema Mirroring DB `CHECK`/`metadata.action`, Anti-Metrics Illusion, UU PDP Route/Export Gate)

## Masalah / kebutuhan
Menutup sisa temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) pada empat halaman operasional Admin tersisa serta proteksi rute terkait (`[ADM-09]`, `[ADM-18]`, `[ADM-19]`, dan cakupan Batch 6F-2 `[ADM-20]`–`[ADM-25]`):
1. **`[ADM-09]`, `[ADM-18]`, `[ADM-20]`–`[ADM-25]` Katalog Produk (`AdminProductsPage`):**
   - Cegah XSS `javascript:`/`data:` pada `marketplace_url` dan `image_url` lewat validator protokol eksplisit `https:`/`http:` (`getSafeHttpUrl`, `isSafeHttpUrl`).
   - Lengkapi Schema Mirroring tabel `products` termasuk kolom `image_url`, pemilih `skin_type_fit` berbasis `SKIN_TYPES` (`@/utils/skinProfileOptions`) + `'all'`, batas `sponsor_weight` `0..100`, pembaruan `updated_at`, serta toggle soft-active `is_active` (selaras `GRANT SELECT, INSERT, UPDATE` tanpa `DELETE` + `products_admin_select_all` pada Migration 097).
   - Tambahkan `.limit(200)`, filter status & tipe listing, guard sequence request, sanitasi error, Invarian 23 (*Skin Assessment dan Skinsistant AI*), nol inline styles, dan `<= 300` baris per modul.
2. **`[ADM-09]`, `[ADM-20]`–`[ADM-25]` Misi Glow (`AdminMissionsPage`):**
   - Lengkapi Schema Mirroring `metadata.action` selaras `record_mission_progress` (`Migration 093`) & routing UI (`face_scan`, `ingredient_scan`, `chatbot`, `login`, `complete_profile`, `referral`) serta field kondisional `metadata.streak_days` untuk misi `streak` (tanpa menimpa key metadata lain).
   - Patuhi constraint DB `coin_reward >= 1`, `target_count >= 1`, `cooldown_hours === null || cooldown_hours >= 1`; kunci `slug` immutable saat edit + regex slug saat tambah + error ramah `23505`; tambah `.limit(200)`, toggle `is_active`, filter tipe/status, serta ganti `"reward kredit koin"` menjadi `"reward AI Credits"` (Invarian 23).
3. **`[ADM-19]`, `[ADM-20]`–`[ADM-25]` Intelijen Pasar (`AdminMarketIntelligencePage`):**
   - Hilangkan `as any` dengan parser aman atas `get_market_intelligence_stats` (`Args: never`) & `get_market_correlations`, serta hentikan double-fetch ketika klik chip keluhan (pisahkan `loadStats` vs `loadCorrelations` beserta `statsSeqRef`/`corrSeqRef`) dan tampilkan error korelasi.
   - Tegakkan kejujuran telemetri saat denominator `0` (`'—'` bukan `'100%'`/`'0s'`), hapus fabrikasi skor keamanan `|| 85`, gabungkan chip keluhan dinamis dengan data DB nyata, pakai narasi insight berbasis data aktual, tampilkan `last_occurred_at` WIB, pakai kosakata Invarian 13/23, hapus selector global `.admin-table*` duplikat di `admin-market-intelligence.css`, dan pindahkan seluruh gaya warna/layout ke kelas `.ami-*` (hanya `width` dinamis untuk progress bar).
4. **`[ADM-09]`, `[ADM-18]`, `[ADM-20]`–`[ADM-25]` Dataset Training & Route Gate (`AdminTrainingDatasetsPage` + `src/App.tsx`):**
   - Pindahkan rute `/admin/training/datasets` di [`src/App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx#L183) dari `roleGroup="config"` ke `roleGroup="governance"` (`super_admin` / `admin` saja).
   - Terapkan gerbang ekspor JSONL UU PDP (`DatasetExportModal`): blokir baris `'candidate'` (hanya `'gold'`/`'silver'`), scrub pola PII (`email`, telepon, NIK, signed URL ber-token), wajibkan konfirmasi checklist admin, ekspor Safari-safe (`URL.revokeObjectURL` tertunda), dan catat best-effort `record_admin_audit_log`.
   - Lengkapi Schema Mirroring `ai_training_datasets` (`quality_score`, `domain_tags`, `system_prompt`, `source_log_id`, `created_at` WIB), tambah hapus entri (`DatasetDeleteModal`), bersihkan `rgba(31, 157, 151, 0.15)` (`admin-training-datasets.css`), `text-slate-400`, `animate-spin` standalone, `key={idx}`, dan `28` inline `style={{}}`.

## Bukti
- [`src/pages/admin/AdminProductsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductsPage.tsx) (`536` baris, `50` inline `style={{}}`, `<a href={p.marketplace_url}>` tanpa validasi protokol, kehilangan `image_url`, tanpa `.limit()`).
- [`src/pages/admin/AdminMissionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminMissionsPage.tsx) (`440` baris, `41` inline `style={{}}`, tanpa `metadata.action`/`streak_days`, membolehkan `coin_reward = 0` & `cooldown_hours = 0`, label `"kredit koin"`).
- [`src/pages/admin/AdminMarketIntelligencePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminMarketIntelligencePage.tsx) (`524` baris, `22` inline `style={{}}`, `as any`, double-fetch saat filter concern, `'100%'`/`'0s'` saat nol, `|| 85`).
- [`src/pages/admin/AdminTrainingDatasetsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTrainingDatasetsPage.tsx) (`529` baris, `28` inline `style={{}}`, ekspor `'candidate'` + PII mentah tanpa scrubbing/konfirmasi/audit log, `text-slate-400`, tanpa edit metadata/hapus).
- [`src/App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx#L183) (rute `/admin/training/datasets` masih di `roleGroup="config"`).
- [`src/styles/admin-training-datasets.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-training-datasets.css#L34) (`rgba(31, 157, 151, 0.15)` literal & `font-family: monospace`).

## Tindakan yang disarankan
1. Hardening & modularisasi `AdminProductsPage` (`6` `.ts`/`.tsx` `<= 300` baris + `admin-products.css`).
2. Hardening & modularisasi `AdminMissionsPage` (`6` `.ts`/`.tsx` `<= 300` baris + `admin-missions.css`).
3. Hardening & modularisasi `AdminMarketIntelligencePage` (`6` `.ts`/`.tsx` `<= 300` baris + `admin-market-intelligence.css`).
4. Hardening rute `/admin/training/datasets` (`src/App.tsx`) & modularisasi `AdminTrainingDatasetsPage` (`8` `.ts`/`.tsx` `<= 300` baris + `admin-training-datasets.css`).
5. Perbarui `CHANGELOG.md` (catat commit `e0e2b3e` pada Batch 6F-1 + tambah Batch 6F-2), tulis laporan akhir, tutup Handoff `059`, dan jalankan verifikasi final Batch 6F-2.

## Di luar cakupan
- Tidak mengubah migrasi SQL, Edge Functions, `AdminLayout.tsx`, `AdminRoute.tsx`, `database.types.ts`, maupun `.gitignore`.

## Kriteria selesai
1. Seluruh `26` berkas `.ts`/`.tsx` Batch 6F-2 berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` `alert()`, `0` `<style>`, `0` standalone `animate-spin`, `0` `key={idx}`/`i`, `0` `text-slate-400`, `0` `font-mono`, `0` inline `style={{}}` di luar `width` dinamis progress bar di `market-intelligence`, serta `0` `#hex`/`rgba(` pada CSS & TSX.
2. `npm run lint` mengembalikan `Found 0 warnings and 0 errors.` dan `npm run build` (`tsc -b && vite build`) selesai dengan kode `0` tanpa `vite.config.d.ts`.
3. `git status --short` hanya berisi allowlist Batch 6F-2 dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan commit Batch 6F-1 & eksekusi Batch 6F-2)
