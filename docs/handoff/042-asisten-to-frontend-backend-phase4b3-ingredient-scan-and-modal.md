# Handoff: role-asisten → role-frontend & role-backend (Fase 4B Batch 4B-3: Hardening & Modularisasi `IngredientScanPage`, `ingredientPostProcess`, & `IngredientScanDetailModal`)

- **Dari:** role-asisten   **Untuk:** role-frontend & role-backend (moderator eksekusi terpadu Fase 4B Batch 4B-3)
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4b3-ingredient-scan-and-modal.md`](../reports/2026-12-12-phase4b3-ingredient-scan-and-modal.md)
- **Prioritas:** tinggi (P0/P1: Client neutral override melawan ground truth DB, `is_safe` & `key_ingredients` korup + silent insert, `dc.pair` string vs array, klaim PerBPOM/Invarian 19, memory leak `URL.revokeObjectURL` & `disposeFaceLandmarker()`, kehilangan hasil Stage 3 saat Quick-Correction gagal)

## Masalah / kebutuhan
Menutup temuan `[CORE-04]`, `[CORE-05]`, `[CORE-06]`, `[CORE-13]`, `[CORE-14]`, `[CORE-15]`, `[CORE-16]`, `[CORE-17]`, `[CORE-18]`, `[CORE-20]`, `[CORE-21]`, dan `[CORE-22]` pada:
- `supabase/functions/invoke-ai/types.ts` & `supabase/functions/invoke-ai/ingredientPostProcess.ts`
- `src/components/scans/IngredientScanDetailModal.tsx` & `src/components/scans/IngredientBreakdownPanel.tsx`
- `src/pages/app/IngredientScanPage.tsx` (`1,419` baris → modul `≤ 300` baris/berkas)

## Bukti
- `src/pages/app/IngredientScanPage.tsx:10, 35, 108-119, 169, 183, 216-282, 305-428, 451-501, 581-817, 898-1414`
- `supabase/functions/invoke-ai/ingredientPostProcess.ts:134-166`
- `src/components/scans/IngredientScanDetailModal.tsx:55-61, 136, 177, 195`
- `src/components/scans/IngredientBreakdownPanel.tsx:48-50, 64-66, 135-137`

## Tindakan yang disarankan (Diff Allowlist Batch 4B-3)
1. **Backend `invoke-ai`:** `supabase/functions/invoke-ai/types.ts`, `supabase/functions/invoke-ai/ingredientPostProcess.ts`.
2. **Modals Scan Komposisi:** `src/components/scans/IngredientBreakdownPanel.tsx`, `src/components/scans/IngredientScanDetailModal.tsx`.
3. **CSS Cluv Minimal:** `src/styles/cluv/utilities.css`, `src/styles/cluv/components/cards.css`.
4. **Hardening & Split `IngredientScanPage` (`≤ 300` baris/berkas):** `src/utils/ingredientScanHelpers.ts`, `src/lib/ingredientScanPersistence.ts`, `src/hooks/useIngredientImageUpload.ts`, `src/hooks/useIngredientScanFlow.ts`, `src/components/ingredient-scan/*`, `src/pages/app/IngredientScanPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/reports/2026-12-12-phase4b3-ingredient-scan-and-modal.md`.

## Di luar cakupan
- Dilarang menyentuh `ScanHistoryPage.tsx`, `FaceScanDetailModal.tsx`, atau berkas `FaceScanPage` (Batch 4B-4 terpisah).

## Kriteria selesai
- Semua berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npx oxlint supabase/functions/invoke-ai` `0 errors, 0 warnings`.
- `npm run lint` `0 errors` dan warning turun dari `15` menjadi `13` (hapus unused `Activity`, `Badge`).
- `npm run build` (`tsc -b && vite build`) keluar kode `0` tanpa `vite.config.d.ts`.
- Lolos grep statis: bebas `ALWAYS_SAFE_NEUTRALS` di `src/`, bebas `style={{`, bebas hardcoded hex, bebas `/pricing`, `🔒`, `cameraInputRef`, copy terlarang PerBPOM/Invarian 19, dan dead Tailwind/Cluv classes.

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 4B-2 dan lanjut Batch 4B-3)
