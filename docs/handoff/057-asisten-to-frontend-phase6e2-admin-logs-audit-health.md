# Handoff: role-asisten → role-frontend (Fase 6 Batch 6E-2: Admin Logs, Audit Logs & System Health)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6e2-admin-logs-audit-health.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6e2-admin-logs-audit-health.md)
- **Prioritas:** tinggi (P0/P1 Admin Observability, UU PDP Telemetry & Health Probes)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) pada tiga halaman observabilitas & tata kelola portal Admin (`[ADM-06]`, `[ADM-08]`, `[ADM-16]`, sisa `[ADM-17]`, serta cakupan Batch 6E-2 `[ADM-20]`–`[ADM-25]`):
1. **`[ADM-06]` & `[ADM-16]` Privasi UU PDP & Kontrak RPC Telemetri (`AdminLogsPage`):**
   - Ganti kueri langsung ke tabel `ai_request_logs` (yang menarik `input_summary`, `output_summary`, `raw_output`) menjadi panggilan RPC ter-sanitasi `admin_get_ai_request_logs` (`Migration 097`).
   - Ganti kolom feedback usang `user_feedback` ke field `feedback` (hasil join server-side `ai_feedback`), ganti filter mati `'timeout'` menjadi status nyata (`'success'`, `'error'`, `'rejected_no_face'`, `'rejected_no_quota'`), tambahkan filter fitur (kecuali `universal_ai`), toggle tugas latar `[BG:]`, paginasi server-side, KPI agregat server, dan tanggal WIB.
2. **`[ADM-17]` Filter Nyata, Ringkasan Trigger 14 Tabel & WIB (`AdminAuditLogsPage`):**
   - Sinkronkan dropdown filter aksi ke aksi RPC/Edge aktual (`ASSIGN_ROLE`, `REVOKE_ROLE`, `ADJUST_CREDITS`, `MANUAL_SETTLE_INVOICE`, `MANUAL_CREATE_AND_SETTLE_PASS`, `SET_VAULT_SECRET`) serta prefix aksi trigger 14 tabel (`INSERT_`, `UPDATE_`, `DELETE_`) dan filter `target_type`.
   - Tampilkan label `"Formula Reviewer"` (bukan `"Clinical Reviewer"`, Invarian 19/23) untuk peran `clinical_reviewer`, rangkum `details` JSON trigger/RPC secara aman tanpa `as any`, dan pakai utilitas unduhan JSON Safari-safe (`src/utils/downloadJson.ts`).
3. **`[ADM-08]` Edge Function Probe Real & Hapus Ghost Card OpenRouter (`AdminSystemHealthPage`):**
   - Hapus seluruh probe langsung browser (`profiles`, `storage.from('face-images').list`, `ai_request_logs`, `model_configs`, `skincluv_knowledge_cache`, `tripay_invoices`) dan hapus kartu hantu `openrouter_qwen` / `OpenRouter`.
   - Sambungkan seluruh diagnosa & ping per-layanan ke Edge Function [`admin-system-health`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-system-health/index.ts) dengan status jujur termasuk `'unconfigured'`, telemetri 24 jam dari RPC `admin_get_health_telemetry_24h`, waktu periksa statis `checked_at`, dan unduhan laporan JSON Safari-safe.
4. **`[ADM-20]`–`[ADM-25]` Token Cluv, Zero Inline Style, WCAG, Anti-Pattern & Modularisasi `<= 300` Baris:**
   - Hilangkan seluruh inline `style={{}}`, `rgba(...)` / `#hex`, kelas mati (`animate-spin` standalone, `text-slate-400`, `font-mono`), `: any`/`as any`, dan `key={idx}`; pecah seluruh `.ts`/`.tsx` Batch 6E-2 menjadi modul `<= 300` baris.

## Bukti
- [`src/pages/admin/AdminLogsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminLogsPage.tsx) (`788` baris, menarik `input_summary`/`output_summary`/`raw_output`, membaca `user_feedback`, filter mati `timeout`, `animate-spin`, `: any`, `key={idx}`).
- [`src/pages/admin/AdminAuditLogsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminAuditLogsPage.tsx) (`570` baris, filter mati `UPDATE_PRICING`/`UPDATE_CONFIG`, `29` inline `style={{}}`, `text-slate-400`, `font-mono`, `animate-spin`, `as any`, unattached `<a>` export).
- [`src/pages/admin/AdminSystemHealthPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminSystemHealthPage.tsx) (`642` baris, probe palsu di browser termasuk `storage.from('face-images').list` & kartu hantu `openrouter_qwen`, `19` inline `style={{}}`, `animate-spin`, `: any`, `key={idx}`, clock `new Date()` di render).
- [`src/styles/admin-audit-logs.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-audit-logs.css#L34) (`rgba(31, 157, 151, 0.15)` literal pada baris 34 & 71).

## Tindakan yang disarankan
1. Buat helper bersama `src/utils/downloadJson.ts`.
2. Hardening & modularisasi `AdminLogsPage` (`8` `.ts`/`.tsx` + `src/styles/admin-logs.css`).
3. Hardening & modularisasi `AdminAuditLogsPage` (`7` `.ts`/`.tsx` + `src/styles/admin-audit-logs.css`).
4. Hardening & modularisasi `AdminSystemHealthPage` (`8` `.ts`/`.tsx` + `src/styles/admin-system-health.css`).
5. Perbarui `CHANGELOG.md`, tulis laporan akhir, tutup Handoff `057`, dan jalankan verifikasi penuh.

## Di luar cakupan
- Tidak mengubah migrasi SQL (`supabase/migrations/`), Edge Functions (`supabase/functions/`), `src/App.tsx`, `AdminLayout.tsx`, `AdminRoute.tsx`, `database.types.ts`, maupun halaman Batch 6F.

## Kriteria selesai
1. Seluruh `24` berkas `.ts`/`.tsx` Batch 6E-2 berukuran `<= 300` baris, `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` standalone `animate-spin`, `0` `key={idx}`, `0` `text-slate-400`, `0` `font-mono`, dan `0` `#hex`/`rgba(` di CSS & TS/TSX.
2. Nol regresi privasi/kartu hantu (`ai_request_logs`, `input_summary`, `output_summary`, `raw_output`, `openrouter_qwen`, `OpenRouter`, `storage.from('face-images')`).
3. `npm run lint` (`0 warnings, 0 errors`) dan `npm run build` (`tsc -b && vite build`) lulus bersih setelah suntingan dokumen terakhir, dengan `git status --short` hanya berisi allowlist Batch 6E-2 (uncommitted).

## Disetujui user
ya (persetujuan commit Batch 6E-1 & eksekusi Batch 6E-2)
