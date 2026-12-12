# Laporan Eksekusi Fase 4B Batch 4B-3: Hardening & Modularisasi `IngredientScanPage`, `ingredientPostProcess`, & Modal Komposisi

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` (eksekusi terpadu Backend Edge Function `ingredientPostProcess`, Persistensi/Hooks, & Cluv Frontend Modularization)
- **Handoff Terkait:** [`docs/handoff/042-asisten-to-frontend-backend-phase4b3-ingredient-scan-and-modal.md`](../handoff/042-asisten-to-frontend-backend-phase4b3-ingredient-scan-and-modal.md)
- **Commit Batch 4B-2:** `0e1b668` (`feat(facescan): phase 4b batch 4b-2 fail-closed gate, rollback, vision fixes & modular split`)

---

## 1. Ringkasan Perbaikan Terverifikasi

1. **Backend `invoke-ai` (`[CORE-05]`):**
   - [`types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/types.ts) & [`ingredientPostProcess.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/ingredientPostProcess.ts): menormalkan alias badge (`aman`/`safe`, `hindari`/`avoid`/`danger`, `fatal`/`is_drug_or_banned`) di loop kalkulasi WPS dan mengisi ulang `parsed.total_ingredients`, `parsed.safe_count`, `parsed.caution_count`, serta `parsed.avoid_count` secara deterministik setelah override database `skincare_ingredients` dan kata kunci terlarang.
2. **Modal Detail Komposisi (`[CORE-06]`, `[CORE-13]`, `[CORE-17]`):**
   - [`IngredientBreakdownPanel.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientBreakdownPanel.tsx): menyatukan klasifikasi badge lewat `normalizeBadgeType()` pada mode *Detail* dan *Ringkas* sehingga status `'avoid'`, `'fatal'`, dan `is_drug_or_banned: true` selalu bertipe `is-rose` (`hindari`), menambahkan `.cluv-tabular-nums`, dan mengganti label BPOM mutlak menjadi `"Indikasi Zat Terbatas / Obat Keras (Estimasi AI)"`.
   - [`IngredientScanDetailModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx): mengganti cincin skor hardcoded (`score ?? 80`) dengan `<ScoreRing size="lg" />` yang menjaga nilai `0` dan `null`, membaca `clinical_summary || overall_recommendation || summary`, memperbaiki `formatLayeringPair(dc.pair)` agar menangani tipe string maupun array sekaligus menampilkan `severity` & `clinical_action`, menambahkan rendering `best_combos`, `personal_contraindications`, serta `bpom_alert` berlabel defensible, dan menghapus `"jaminan medis"` (Invarian 19).
3. **Hardening & Modularisasi `IngredientScanPage` (`1,419` → `140` baris; semua modul `65–292` baris; `[CORE-04]`, `[CORE-05]`, `[CORE-13]`–`[CORE-22]`):**
   - [`ingredientScanHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts): menghapus override klien `ALWAYS_SAFE_NEUTRALS` sehingga keputusan backend (`verified_by_skincluv`, `is_drug_or_banned`, `badge`) menjadi otoritas tunggal (Invarian 6), menyatukan fallback prompt profil kulit tanpa kontradiksi `'BERMINYAK (OILY)'` vs `'Kombinasi'` (`BELUM DIATUR (UMUM)`), menyediakan helper band defensible PerBPOM/Invarian 19 (`"Profil Formula: Sangat Sesuai"` / `"Sesuai dengan Catatan"` / `"Perlu Perhatian Khusus"`), sanitasi teks Quick-Correction, dan validator payload.
   - [`ingredientScanPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/ingredientScanPersistence.ts), [`useIngredientImageUpload.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useIngredientImageUpload.ts), & [`useIngredientScanFlow.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useIngredientScanFlow.ts): validasi MIME `JPG`/`PNG`/`WEBP` & batas `5 MB`, `fileSeqRef` race guard, `URL.revokeObjectURL` + reset `fileInputRef`, pemanggilan `disposeFaceLandmarker()` saat unmount (`[CORE-14]`), kunci ganda `isRunningRef`, preservasi hasil Stage 3 & pembukaan editor bila Quick-Correction gagal, refresh saldo Credits saat `is_valid_skincare === false || is_readable === false`, serta penyimpanan ter-`await` ke `ingredient_scans` dengan derivasi `key_ingredients` (dari Hero Actives) & `is_safe` dari breakdown ternormalisasi plus `saveWarning` bila gagal.
   - 6 komponen di [`src/components/ingredient-scan/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientUploadStage.tsx) & [`IngredientScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx): memisahkan tombol panduan mobile di `.cluv-dropzone-wrap` + `e.preventDefault()` Space, menghapus `cameraInputRef` mati & 2 unused import (`Activity`, `Badge`), mengganti duplikasi kartu panduan desktop/mobile dengan [`IngredientGuidelinesPanel.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientGuidelinesPanel.tsx), mengganti `/pricing` → `/paket`, memakai `<Lock />` (tanpa raw `🔒`), menampilkan biaya Credits pada tombol Quick-Correction, menyematkan micro-disclaimer Invarian 19 pada Stage 3, dan menggunakan primitif Cluv murni tanpa hex/inline styles.

---

## 2. Pengukuran Ukuran Berkas (`wc -l`, Target Ketat `≤ 300` Baris)

| Berkas | Baris | Status |
| :--- | :---: | :---: |
| [`supabase/functions/invoke-ai/types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/types.ts) | 210 | Lulus |
| [`supabase/functions/invoke-ai/ingredientPostProcess.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/ingredientPostProcess.ts) | 183 | Lulus |
| [`src/components/scans/IngredientScanDetailModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx) | 290 | Lulus |
| [`src/components/scans/IngredientBreakdownPanel.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientBreakdownPanel.tsx) | 175 | Lulus |
| [`src/utils/ingredientScanHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts) | 292 | Lulus |
| [`src/lib/ingredientScanPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/ingredientScanPersistence.ts) | 150 | Lulus |
| [`src/hooks/useIngredientImageUpload.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useIngredientImageUpload.ts) | 169 | Lulus |
| [`src/hooks/useIngredientScanFlow.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useIngredientScanFlow.ts) | 249 | Lulus |
| [`src/components/ingredient-scan/IngredientFilterableList.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientFilterableList.tsx) | 291 | Lulus |
| [`src/components/ingredient-scan/IngredientGuidelinesPanel.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientGuidelinesPanel.tsx) | 79 | Lulus |
| [`src/components/ingredient-scan/IngredientHighlightsAndLayering.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientHighlightsAndLayering.tsx) | 238 | Lulus |
| [`src/components/ingredient-scan/IngredientResultHeader.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientResultHeader.tsx) | 149 | Lulus |
| [`src/components/ingredient-scan/IngredientScanningHud.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientScanningHud.tsx) | 65 | Lulus |
| [`src/components/ingredient-scan/IngredientUploadStage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ingredient-scan/IngredientUploadStage.tsx) | 231 | Lulus |
| [`src/pages/app/IngredientScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx) | 140 | Lulus |

---

## 3. Verifikasi & Batas Jujur (*Epistemic Honesty*)

- `npx oxlint supabase/functions/invoke-ai`: **0 warnings, 0 errors** (`18` file).
- `npm run lint` (`oxlint`): **0 errors, 13 pre-existing warnings** (turun dari `15` setelah menghapus `Activity` dan `Badge` di `IngredientScanPage`; `0` warning pada seluruh berkas Batch 4B-3; `181` file).
- `npm run build` (`tsc -b && vite build`): **Exit `0`** (terbangun dalam `2.58s`, PWA precache `94 entries`, `NO_DECLARATION_ARTIFACT_OK`).
- Regresi grep statis (`ALWAYS_SAFE_NEUTRALS`, `/pricing`, `🔒`, `cameraInputRef`, inline `style={{`, `#hex` di `.ts`/`.tsx` & diff CSS Batch 4B-3, diksi terlarang `dermatolog`/`jaminan medis`/`matriks keamanan BPOM`/`Sangat Cocok & Aman`/`Peringatan Regulasi BPOM RI`/`Formula Aman`/`Best Combos (Aman`, serta kelas Tailwind/Cluv mati): **0 kecocokan**.
- **Belum terverifikasi di runtime lokal:** Eksekusi Edge Function `invoke-ai` di Deno, penyimpanan live ke `ingredient_scans`, serta interaksi upload/OCR/modal nyata di browser belum dapat dijalankan di worktree ini karena ketiadaan `.env.local` dan CLI lokal `supabase`/`deno`.
