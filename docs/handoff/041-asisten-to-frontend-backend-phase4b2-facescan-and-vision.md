# Handoff: role-asisten → role-frontend & role-backend (Fase 4B Batch 4B-2: Hardening & Modularisasi `FaceScanPage`, `invoke-ai`, & Modul Vision)

- **Dari:** role-asisten   **Untuk:** role-frontend & role-backend (moderator eksekusi terpadu Fase 4B Batch 4B-2)
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4b2-facescan-and-vision.md`](../reports/2026-12-12-phase4b2-facescan-and-vision.md)
- **Prioritas:** tinggi (P0 Blocker: Fail-open gatekeeper Invarian 2, injeksi fallback klinis fiktif + bug `{}` `faceCache`, rollback `is_valid_face: false`, Invarian 9 `is_repeat`, Invarian 19, UU PDP `localStorage`)

## Masalah / kebutuhan
Menutup temuan prioritas P0–P2 pada `FaceScanPage.tsx` (`1,446` baris), `faceCache.ts`, `execution.ts` / `index.ts`, `authStore.ts`, `faceScanBenchmarkValidator.ts`, dan `SkinRegionCropper.tsx` (`[CORE-02]`, `[CORE-03]`, `[CORE-07]`, `[CORE-12]`–`[CORE-22]`).

## Bukti
- `src/pages/app/FaceScanPage.tsx:96, 146, 152-263, 363-604, 437, 470, 484-491, 509, 526-588, 613-662, 770, 798-852, 867, 893, 981, 1104-1441`
- `supabase/functions/invoke-ai/faceCache.ts:70-80`, `execution.ts:195-213`, `index.ts:214-229`
- `src/store/authStore.ts:113-118`, `src/lib/faceScanBenchmarkValidator.ts:13, 25, 35, 71-167`, `src/components/ui/SkinRegionCropper.tsx:55-100, 149`

## Tindakan yang disarankan (Diff Allowlist Batch 4B-2)
1. **Backend `invoke-ai`:** `supabase/functions/invoke-ai/faceCache.ts`, `validation.ts`, `execution.ts`, `index.ts`, & `docs/contract/api-specs.md`.
2. **Modul Pendamping:** `src/store/authStore.ts`, `src/lib/faceScanBenchmarkValidator.ts`, `src/components/ui/SkinRegionCropper.tsx`.
3. **CSS Cluv Minimal:** `src/styles/cluv/utilities.css`, `src/styles/cluv/components/cards.css`.
4. **Hardening & Split `FaceScanPage` (`≤ 300` baris/berkas):** `src/utils/faceScanHelpers.ts`, `src/lib/faceScanPersistence.ts`, `src/hooks/useFaceImageUpload.ts`, `src/hooks/useFaceScanFlow.ts`, `src/components/face-scan/*`, `src/pages/app/FaceScanPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/reports/2026-12-12-phase4b2-facescan-and-vision.md`.

## Di luar cakupan
- Dilarang menyentuh `IngredientScanPage.tsx`, `ScanHistoryPage.tsx`, `IngredientScanDetailModal.tsx`, `FaceScanDetailModal.tsx` (khusus Batch 4B-3 dan 4B-4).

## Kriteria selesai
- Semua berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npx oxlint supabase/functions/invoke-ai` `0 errors, 0 warnings`.
- `npm run lint` `0 errors` dan warning berkurang dari `17` menjadi `15` (hapus unused `Sun`, `Scan`).
- `npm run build` (`tsc -b && vite build`) keluar kode `0` tanpa `vite.config.d.ts`.
- Bebas `enrichAnalysisResult`, injeksi `Salicylic Acid 2%`, `/pricing`, raw `🔒`, nested dropzone button, atau `#[hex]` hardcoded pada berkas baru/diubah.

## Disetujui user
ya (User menjawab "setju" pada pengajuan commit Batch 4B-1 + lanjut Batch 4B-2)
