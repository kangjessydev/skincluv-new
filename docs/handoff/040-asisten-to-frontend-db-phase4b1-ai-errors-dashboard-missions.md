# Handoff: role-asisten → role-frontend & role-database (Fase 4B Batch 4B-1: AI Error/Cancel Fix + Migration 095 + Modularisasi Dashboard & Missions)

- **Dari:** role-asisten   **Untuk:** role-frontend & role-database (moderator eksekusi terpadu Fase 4B Batch 4B-1)
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4b1-ai-errors-dashboard-missions.md`](../reports/2026-12-12-phase4b1-ai-errors-dashboard-missions.md)
- **Prioritas:** tinggi (P0 Blocker: AI billing/error hijacking, timezone WIB mission drift, Invarian 9/13/14/19/23, God-Files ≤ 300 baris)

## Masalah / kebutuhan
Menutup temuan prioritas P0–P2 pada lapisan AI error/cancel hook bersama (`[CORE-01]`), `DashboardPage.tsx` (`1,270` baris) + `useDashboardData.ts` + RPC `get_user_dashboard_summary` (`[CORE-07]`, `[CORE-08]`, `[CORE-09]`, `[CORE-13]`, `[CORE-17]`, `[CORE-18]`, `[CORE-21]`), serta `MissionsPage.tsx` (`695` baris) (`[CORE-10]`, `[CORE-11]`, `[CORE-17]`, `[CORE-22]`) berdasarkan audit Fase 4B (`docs/reports/2026-12-12-phase4b-core-app-pages-audit.md`).

## Bukti
- `supabase/functions/invoke-ai/billing.ts:148, 262, 268, 277`, `src/hooks/useInvokeAI.ts:127-167`, `src/hooks/useChatStream.ts:49-55, 180`, `src/hooks/invokeAiHelpers.ts:115-120`
- `src/pages/app/DashboardPage.tsx:41-143, 212, 223-240, 275-419, 434-615, 634-900, 941-1010, 1059, 1137`
- `src/hooks/useDashboardData.ts:41-121` & `supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql:1391-1400`
- `src/pages/app/MissionsPage.tsx:39-119, 131-356, 371-570, 610-678`

## Tindakan yang disarankan (Diff Allowlist Batch 4B-1)
1. **Perbaikan `[CORE-01]`:** `supabase/functions/invoke-ai/billing.ts`, `src/hooks/invokeAiHelpers.ts`, `src/hooks/useInvokeAI.ts`, `src/hooks/useChatStream.ts`, `src/pages/app/ChatbotPage.tsx`.
2. **Utilitas & Primitif Bersama:** `src/utils/wibTime.ts`, `src/components/ui/ScoreRing.tsx`, `src/components/ui/index.ts`, `src/styles/cluv/components/score-ring.css`, `src/styles/cluv/utilities.css`, `src/styles/cluv/components/cards.css`.
3. **Migration `095` & Kontrak DB:** `supabase/migrations/20240001000095_phase4b1_dashboard_missions_wib.sql`, `docs/contract/database-schema.md`.
4. **Hardening & Split `DashboardPage` (`≤ 300` baris/berkas):** `src/hooks/useDashboardData.ts`, `src/utils/dashboardHelpers.ts`, `src/components/dashboard/*`, `src/pages/app/DashboardPage.tsx`.
5. **Hardening & Split `MissionsPage` (`≤ 300` baris/berkas):** `src/hooks/useMissionsData.ts`, `src/utils/missionHelpers.ts`, `src/components/missions/*`, `src/pages/app/MissionsPage.tsx`.
6. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/reports/2026-12-12-phase4b1-ai-errors-dashboard-missions.md`.

## Di luar cakupan
- Dilarang menyentuh `FaceScanPage.tsx`, `IngredientScanPage.tsx`, `ScanHistoryPage.tsx`, `IngredientScanDetailModal.tsx`, `FaceScanDetailModal.tsx`, `faceCache.ts` (khusus Batch 4B-2 s/d 4B-4).

## Kriteria selesai
- Seluruh berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npx oxlint supabase/functions/invoke-ai` `0 errors, 0 warnings`.
- `npm run lint` `0 errors` dan warning berkurang dari `18`.
- `npm run build` (`tsc -b && vite build`) keluar kode `0` tanpa menghasilkan `vite.config.d.ts`.
- Tidak ada `/pricing`, warna hex hardcoded pada kode baru/ubah, inline style statis, maupun misi dummy di `DashboardPage` dan `MissionsPage`.

## Disetujui user
ya (User menjawab "setuju" pada pengajuan Batch 4B-1)
