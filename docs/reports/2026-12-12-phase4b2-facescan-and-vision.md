# Laporan Eksekusi Fase 4B Batch 4B-2: Hardening & Modularisasi `FaceScanPage`, `invoke-ai`, & Modul Vision

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` (eksekusi terpadu Edge Function `invoke-ai`, State/Vision Utilities, & Cluv Frontend Modularization)
- **Handoff Terkait:** [`docs/handoff/041-asisten-to-frontend-backend-phase4b2-facescan-and-vision.md`](../handoff/041-asisten-to-frontend-backend-phase4b2-facescan-and-vision.md)
- **Commit Batch 4B-1:** `e3cfd0c` (`feat(app): phase 4b batch 4b-1 ai error guard, migration 095, modular dashboard & missions`)

---

## 1. Ringkasan Perbaikan Terverifikasi

1. **Backend `invoke-ai` (`[CORE-03]`, `[CORE-12]`):**
   - [`faceCache.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/faceCache.ts): menolak objek `{}` kosong pada `raw_ai_response` dan selalu menyertakan `is_valid_face: true` saat serialisasi hasil cache agar gatekeeper fail-closed tidak menolak cache hit sah.
   - [`validation.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/validation.ts), [`execution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/execution.ts), [`index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts), & [`api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md): menambahkan `isRejectedVisualScan()` untuk mendeteksi `is_valid_face: false` (`face_analysis`) maupun `is_valid_skincare: false` / `is_readable: false` (`ingredient_scan`); melewati `record_mission_progress` dan menjalankan `rollbackDeduction()` dengan flag `credit_refunded: true` bila AI menolak foto berbayar.
2. **Modul Pendamping (`[CORE-16]`, `[CORE-19]`):**
   - [`authStore.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts): membersihkan `activeSkinProfile.raw_ai_response` menjadi `null` saat persist ke `localStorage` demi minimisasi data UU PDP.
   - [`faceScanBenchmarkValidator.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/faceScanBenchmarkValidator.ts): mengaktifkan evaluasi `requiredConcerns` (`concernsPassed`) beserta `CONCERN_ALIASES`, serta mewajibkan `overall_score` numerik valid (`typeof === 'number' && Number.isFinite`).
   - [`SkinRegionCropper.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/SkinRegionCropper.tsx): mememoisasi elemen primitif `box` agar gambar tidak di-reload tiap render, menjaga aspect ratio crop natural canvas (`maxDim = 160`), dan mengganti kelas Tailwind mati (`inline mr-1`).
3. **Hardening & Modularisasi `FaceScanPage` (`1,446` → `139` baris; semua modul `60–291` baris; `[CORE-02]`, `[CORE-03]`, `[CORE-07]`, `[CORE-12]`–`[CORE-22]`):**
   - [`faceScanHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/faceScanHelpers.ts): mengganti `enrichAnalysisResult` dengan `normalizeFaceAnalysisResult()` yang mempertahankan skor `0`, tidak pernah mengarang 3 area palsu, serta mempertahankan `recommended_ingredients: []` hasil filter alergi/skin barrier backend (`facePostProcess.ts`) tanpa menyuntik ulang `Salicylic Acid 2%`.
   - [`useFaceImageUpload.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaceImageUpload.ts) & [`useFaceScanFlow.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaceScanFlow.ts): validasi MIME `JPG`/`PNG`/`WEBP` & ukuran `≤ 5 MB`, `fileSeqRef` race guard, `URL.revokeObjectURL`, reset `fileInputRef`, dispose MediaPipe saat unmount, pipeline berbasis event anti-*StrictMode*, gate fail-closed `valRes.is_valid_face !== true` (`face_validation`), penolakan diam `AI_ERROR_USER_CANCELLED`, refresh saldo Credits saat foto ditolak `face_analysis`, dan penyimpanan scan berbayar meski unmount.
   - [`faceScanPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/faceScanPersistence.ts): mengisi `is_repeat: forceReanalysis` (Invarian 9), memunculkan `saveWarning` saat DB error, mempertahankan `skin_profiles` existing pada cache hit, dan memakai `skin_profiles.id` asli di store.
   - 7 komponen di [`src/components/face-scan/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceUploadStage.tsx) & [`FaceScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx): memisahkan tombol panduan mobile di luar `<div role="button">` + `e.preventDefault()` Space, menghapus `cameraInputRef` mati & `Sun`/`Scan` unused warning, mengganti `/pricing` → `/paket`, memakai `<ScoreRing />` & `<Lock />` (tanpa emoji `🔒` / inline styles / hex), dan menyelaraskan seluruh copy Invarian 19.

---

## 2. Pengukuran Ukuran Berkas (`wc -l`, Target Ketat `≤ 300` Baris)

| Berkas | Baris | Status |
| :--- | :---: | :---: |
| [`supabase/functions/invoke-ai/faceCache.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/faceCache.ts) | 118 | Lulus |
| [`supabase/functions/invoke-ai/validation.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/validation.ts) | 195 | Lulus |
| [`supabase/functions/invoke-ai/execution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/execution.ts) | 297 | Lulus |
| [`supabase/functions/invoke-ai/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts) | 253 | Lulus |
| [`src/store/authStore.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts) | 123 | Lulus |
| [`src/lib/faceScanBenchmarkValidator.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/faceScanBenchmarkValidator.ts) | 202 | Lulus |
| [`src/lib/faceScanPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/faceScanPersistence.ts) | 121 | Lulus |
| [`src/components/ui/SkinRegionCropper.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/SkinRegionCropper.tsx) | 170 | Lulus |
| [`src/utils/faceScanHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/faceScanHelpers.ts) | 258 | Lulus |
| [`src/hooks/useFaceImageUpload.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaceImageUpload.ts) | 128 | Lulus |
| [`src/hooks/useFaceScanFlow.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaceScanFlow.ts) | 291 | Lulus |
| [`src/components/face-scan/FaceAreaEvaluationCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceAreaEvaluationCard.tsx) | 88 | Lulus |
| [`src/components/face-scan/FaceGuidelinesPanel.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceGuidelinesPanel.tsx) | 79 | Lulus |
| [`src/components/face-scan/FaceHabitsCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceHabitsCard.tsx) | 96 | Lulus |
| [`src/components/face-scan/FaceRecommendationsCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceRecommendationsCard.tsx) | 98 | Lulus |
| [`src/components/face-scan/FaceResultHero.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceResultHero.tsx) | 143 | Lulus |
| [`src/components/face-scan/FaceScanningHud.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceScanningHud.tsx) | 60 | Lulus |
| [`src/components/face-scan/FaceUploadStage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/face-scan/FaceUploadStage.tsx) | 227 | Lulus |
| [`src/pages/app/FaceScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx) | 139 | Lulus |

---

## 3. Verifikasi & Batas Jujur (*Epistemic Honesty*)

- `npx oxlint supabase/functions/invoke-ai`: **0 warnings, 0 errors** (`18` file).
- `npm run lint` (`oxlint`): **0 errors, 15 pre-existing warnings** (turun dari `17` setelah menghapus `Sun` dan `Scan` di `FaceScanPage`; `0` warning pada seluruh berkas Batch 4B-2; `171` file).
- `npm run build` (`tsc -b && vite build`): **Exit `0`** (terbangun dalam `3.25s`, PWA precache `93 entries`, `NO_DECLARATION_ARTIFACT_OK`).
- Regresi grep statis (`/pricing`, `enrichAnalysisResult`, `cameraInputRef`, `diagnosis medis`, `zona wajah klinis`, `secara klinis`, `🔒`, Tailwind dead classes `text-amber-600`/`text-sky-600`/`shrink-0`, `#hex`, inline `style={{` pada UI): **0 kecocokan runtime**.
- **Belum terverifikasi di runtime lokal:** Eksekusi Edge Function `invoke-ai`, koneksi live Supabase DB (`face_scans`/`skin_profiles`), serta interaksi kamera/MediaPipe/canvas nyata di browser belum dapat diuji pada worktree ini karena tidak tersedia `.env.local` dan CLI lokal `supabase`/`deno`.
