# Handoff: role-asisten → role-frontend, role-backend & role-security (Fase 4B — Audit Read-Only Halaman Inti Aplikasi: Dashboard, FaceScan, IngredientScan, ScanHistory & Missions)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-backend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4b-core-app-pages-audit.md`](../reports/2026-12-12-phase4b-core-app-pages-audit.md)
- **Prioritas:** tinggi
- **Mode:** Audit-Only (Read-Only, `0` perubahan kode aplikasi)
- **Baseline Commit:** `c3aafdc` (`feat(chatbot): phase 4a batch 4a-2 live sse stage progress, token streaming & pro tier check`)

## Masalah / kebutuhan
Melakukan audit komprehensif berbasis baca-saja (Read-Only) terhadap 5 halaman utama aplikasi pengguna beserta hook/komponen terkait guna memetakan seluruh bug data & billing AI, pelanggaran invarian klinis/privasi/regulasi (UU PDP No. 27/2022, PerBPOM No. 3/2022, Invarian 2/6/9/13/14/19/23), pelanggaran sistem desain Cluv & Aksesibilitas WCAG, serta menyusun peta pemecahan file gemuk (`695–1,446` baris → `≤ 300` baris/berkas).

## Daftar Berkas Diperiksa (Read-Only)
- `src/pages/app/DashboardPage.tsx` (`1,270` baris) & `src/hooks/useDashboardData.ts` (`129` baris)
- `src/pages/app/FaceScanPage.tsx` (`1,446` baris)
- `src/pages/app/IngredientScanPage.tsx` (`1,419` baris)
- `src/pages/app/ScanHistoryPage.tsx` (`767` baris)
- `src/pages/app/MissionsPage.tsx` (`695` baris)
- **Pemeriksaan Silang (*Cross-Check*):** `src/hooks/{useInvokeAI,useChatStream,invokeAiHelpers}.ts`, `src/components/scans/{FaceScanDetailModal,IngredientScanDetailModal,IngredientBreakdownPanel}.tsx`, `src/components/ui/SkinRegionCropper.tsx`, `src/lib/faceScanBenchmarkValidator.ts`, `supabase/functions/invoke-ai/{billing,faceCache,facePostProcess,ingredientPostProcess,execution}.ts`, `supabase/migrations/20240001000093_*.sql`.

## Di luar cakupan
- Tidak mengubah satu baris pun kode di `src/` atau `supabase/` selama sesi audit Read-Only ini berlangsung (terkunci via `.agents/.readonly-session`).

## Kriteria selesai
- Laporan audit lengkap tersimpan di `docs/reports/2026-12-12-phase4b-core-app-pages-audit.md` dengan bukti eksak `file:baris`, pemisahan temuan P0/P1/P2, peta modularisasi `≤ 300` baris, serta rencana *Phase-Gating* 4 batch.
- Handoff 039 ditutup (`Status: done`) dengan verifikasi `ls -la .agents/.readonly-session`, `git diff --name-only`, dan `git status --short`.

## Disetujui user
ya
