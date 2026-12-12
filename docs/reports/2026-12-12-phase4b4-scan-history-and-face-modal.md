# Laporan Eksekusi Fase 4B Batch 4B-4 (Penutup Fase 4B): Hardening & Modularisasi `ScanHistoryPage` & `FaceScanDetailModal`

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` (eksekusi terpadu Hooks, Helper, Cluv CSS & Modular UI React)
- **Handoff Terkait:**
  - Batch 4B-4: [`docs/handoff/043-asisten-to-frontend-phase4b4-scan-history-and-face-modal.md`](../handoff/043-asisten-to-frontend-phase4b4-scan-history-and-face-modal.md)
  - Payung Audit Fase 4B: [`docs/handoff/039-asisten-to-frontend-backend-security-phase4b-core-app-audit.md`](../handoff/039-asisten-to-frontend-backend-security-phase4b-core-app-audit.md)
- **Commit Batch 4B-3:** `6a68d83` (`feat(ingredient-scan): phase 4b batch 4b-3 db ground-truth sync, modal contract & modular split`)

---

## 1. Ringkasan Perbaikan Terverifikasi (Batch 4B-4)

1. **Cluv CSS Aman Tanpa Bentrok (`[CORE-17]`):**
   - [`cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css) & [`utilities.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/utilities.css): menambahkan `.cluv-btn.cluv-filter-icon-btn` + `.cluv-filter-active-dot` serta `.cluv-chip-dismiss-btn` memakai token `var(--cluv-*)` tanpa menimpa `.cluv-filter-trigger-btn` eksisting yang dipakai oleh `TransactionHistoryPage`, `AppFaqPage`, dan `CoinHistoryPage`.
2. **Hardening [`FaceScanDetailModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/FaceScanDetailModal.tsx) (`262` baris; `[CORE-13]`, `[CORE-16]`, `[CORE-17]`):**
   - Mengganti cincin SVG manual (`scan.overall_score || 80`) dengan `<ScoreRing size="lg" />` dan menjaga angka `0` serta `null` pada skor utama maupun `area.score` (`area.score || 80` dihapus).
   - Membaca format tips `tips_do`/`tips_reduce`/`tips_avoid` modern dengan fallback `personal_tips.*`, menampilkan badge `Pemindaian Ulang` bila `is_repeat === true` (Invarian 9), mengganti kelas mati (`cluv-min-w-xs`, `cluv-border-teal/gold/rose`, `cluv-rounded-sm`, `cluv-pl-4`, `cluv-font-medium`) ke primitif Cluv resmi (`.cluv-summary-box`, `.cluv-card-note`, `.cluv-list-bullet`, `.cluv-report-meta-col`), dan menghapus diksi terlarang `"Non-Klinis"`, `"diagnosis medis"`, serta `"terapi dermatologi"` (Invarian 19).
3. **Hardening & Modularisasi `ScanHistoryPage` (`767` → `70` baris; semua berkas `70–282` baris; `[CORE-07]`, `[CORE-13]`, `[CORE-16]`–`[CORE-18]`, `[CORE-20]`, `[CORE-22]`):**
   - [`scanHistoryHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/scanHistoryHelpers.ts) (`171` baris): mengevaluasi skor dan status formula komposisi lewat [`getFormulaSafetyAssessment`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts) (tanpa `?? 80`), menghilangkan fallback `|| 85` fiktif di `buildFallbackFaceScanFromProfile`, dan mengganti `"Formula terverifikasi aman..."` dengan copy PerBPOM/Invarian 13 yang defensible.
   - [`useScanHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScanHistory.ts) (`177` baris): menyaring `.eq('is_repeat', false)` (Invarian 9), menjalankan `Promise.all` dengan daftar kolom eksplisit dan `.limit(100)`, memasang `fetchSeqRef` + `isMountedRef` guard + reset state saat logout, serta mengekspos `errorMsg` dan `refetch` agar kegagalan DB tidak tertelan diam-diam.
   - [`ScanHistoryFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/ScanHistoryFilterBar.tsx) (`282` baris) & [`ScanHistoryCardsGrid.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/ScanHistoryCardsGrid.tsx) (`239` baris): melengkapi `role="tablist"`/`role="tab"`/`aria-selected`, tombol popover `Escape` + `role="menu"`/`role="menuitemradio"`, `aria-label`, pemakaian `.cluv-filter-sheet-item` & `.cluv-scan-meta-date` tanpa `style={{}}` maupun hex hardcoded, serta menghilangkan kelas mati (`cluv-empty`, `cluv-py-12`, `cluv-card cluv-p-4`).
   - [`ScanHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx) (`70` baris): komposer tipis bebas unused `useNavigate`/`idx` (`oxlint` repo turun dari `13` → `10` warnings).

---

## 2. Pengukuran Ukuran Berkas Batch 4B-4 & Penutupan Fase 4B (`≤ 300` Baris/Berkas)

### Berkas Batch 4B-4 (`wc -l`)

| Berkas | Baris | Status |
| :--- | :---: | :---: |
| [`src/components/scans/FaceScanDetailModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/FaceScanDetailModal.tsx) | 262 | Lulus |
| [`src/utils/scanHistoryHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/scanHistoryHelpers.ts) | 171 | Lulus |
| [`src/hooks/useScanHistory.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScanHistory.ts) | 177 | Lulus |
| [`src/components/scans/ScanHistoryFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/ScanHistoryFilterBar.tsx) | 282 | Lulus |
| [`src/components/scans/ScanHistoryCardsGrid.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/ScanHistoryCardsGrid.tsx) | 239 | Lulus |
| [`src/pages/app/ScanHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx) | 70 | Lulus |

### Rekap Penutupan Penuh Fase 4B (`22/22` Temuan `[CORE-01]`–`[CORE-22]`)

| Halaman / Hook Inti | Sebelum (Audit `c3aafdc`) | Sesudah (Entry File `wc -l`) | Batch Penutup |
| :--- | :---: | :---: | :--- |
| [`DashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx) & [`useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts) | 1,270 + 129 | **149** + **148** | **4B-1** (`e3cfd0c`, + Migration 095) |
| [`MissionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/MissionsPage.tsx) | 695 | **119** | **4B-1** (`e3cfd0c`) |
| [`FaceScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx) | 1,446 | **139** | **4B-2** (`0e1b668`) |
| [`IngredientScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx) | 1,419 | **140** | **4B-3** (`6a68d83`) |
| [`ScanHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx) | 767 | **70** | **4B-4** (working tree siap commit) |

---

## 3. Verifikasi & Batas Jujur (*Epistemic Honesty*)

- `npm run lint` (`oxlint`): **0 errors, 10 pre-existing warnings** (`185` file — turun dari `13`; seluruh 10 sisa warning berada di berkas **Fase 5**: `ProfileSkinPage`, `CoinHistoryPage`, `ProfilePage`, `PrivacyCenterPage`, `AppFaqPage`, `TransactionHistoryPage`; `0` warning di seluruh berkas Fase 4B).
- `npm run build` (`tsc -b && vite build`): **Exit `0`** (`4.06s`, PWA precache `96 entries`, `2832.71 KiB`, `NO_DECLARATION_ARTIFACT_OK`).
- Regresi grep statis (`style={{`, hex `#...`, `safety_score ?? 80`, `overall_score || 80`, `overall_score || 85`, `area.score || 80`, `Formula terverifikasi aman`, `Non-Klinis`, `diagnosis medis`, `terapi dermatologi`, serta kelas CSS mati): **0 kecocokan** pada seluruh berkas Batch 4B-4 dan diff CSS terkait.
- **Belum terverifikasi di runtime lokal:** Query SQL nyata `face_scans`/`ingredient_scans`/`skin_profiles` ke live Supabase DB serta rendering/interaksi browser/Android WebView belum diuji langsung karena tidak tersedianya `.env.local` dan CLI lokal `supabase`/`deno`.
