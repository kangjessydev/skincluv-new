# Handoff: role-asisten → Fullstack (`role-database`, `role-backend`, `role-frontend`) (Batch 7A: Final Pre-Release Polish)

- **Dari:** role-asisten   **Untuk:** role-database, role-backend, role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase7a-pre-release-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase7a-pre-release-polish.md)
- **Basis Commit:** `b5aae71` (*docs(qa): phase 7 clean-room final qa review & deployment runbook*)
- **Prioritas:** tinggi (Penutupan seluruh temuan P1 `[QA-01]`–`[QA-02]`, kebersihan kode `[QA-03]`, dan penyegaran `[QA-04]`)

## Masalah / kebutuhan
Menutup temuan tersisa yang terverifikasi pada Laporan Fase 7 ([`2026-12-14-phase7-cleanroom-final-qa-readiness.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase7-cleanroom-final-qa-readiness.md)) sebelum *Deployment Runbook* ke Staging dijalankan:
1. **`[QA-01]` & `[QA-02]` Lockdown RLS & Penyelarasan Edge RBAC (`Migration 098` + `admin-system-health/index.ts`):**
   - Cabut akses transisional `SELECT` langsung pada `public.ai_request_logs` dan `public.ai_feedback` dari `has_business_role()`/`has_ai_hub_role()`, membatasinya ketat ke `public.is_super_admin()`.
   - Persempit `ai_training_admin_all` (`public.ai_training_datasets`) ke `public.is_super_admin()` agar konsisten dengan `roleGroup="governance"` di [`src/App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx#L201).
   - Selaraskan [`public.admin_get_health_telemetry_24h()`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql#L1832) serta [`supabase/functions/admin-system-health/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-system-health/index.ts#L53-L58) ke `is_super_admin()` agar 1:1 dengan `roleGroup="governance"`.
2. **`[QA-03]` Token CSS Cluv, Eliminasi `: any` / `as any`, & Hapus `'openrouter'`:**
   - Tambahkan `--cluv-info-soft` dan `--cluv-info-line` pada [`src/styles/cluv/tokens.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/tokens.css), ganti `5` literal `rgba(...)` pada [`admin-financials.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-financials.css) serta `1` literal `rgba(...)` pada [`admin-models.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-models.css).
   - Hapus `'openrouter'` pada union `AiProvider` di [`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts#L33).
   - Hilangkan seluruh sisa ekspresi TypeScript `any` (`19` kemunculan lintas `useChatStream.ts`, `useInvokeAI.ts`, `chatbotTypes.ts`, `InChatIngredientCard.tsx`, `faceScanBenchmarkValidator.ts`, `chatbotPersistence.ts`, `faceScanHelpers.ts`, `RegisterPage.tsx`, `LoginPage.tsx`, `ResetPasswordPage.tsx`).
3. **`[QA-04]` Pembaruan `docs/project-map.md` & Kontrak:**
   - Perbarui [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md), [`docs/contract/api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md), serta segarkan seluruh [`docs/project-map.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-map.md) agar selaras dengan kondisi produksi pasca-Fase 1–7A.

## Kriteria selesai
1. `Migration 098` lulus audit SQL statis (`mod 2 = 0` dollar quotes, `SET search_path`, `REVOKE`/`GRANT`).
2. `0` `#hex` dan `0` `rgba(` pada seluruh `src/styles/admin-*.css`, `0` kemunculan `any` di `src/` (di luar `DesignSystemPage.tsx`), `0` file produksi `> 300` baris.
3. `oxlint` (`Found 0 warnings and 0 errors.`) dan `tsc -b && vite build` lulus bersih tanpa `vite.config.d.ts`.

## Disetujui user
ya (persetujuan eksekusi Batch 7A Final Pre-Release Polish)
