# Laporan Audit Read-Only Fase 4B: Halaman Inti Aplikasi (`Dashboard`, `FaceScan`, `IngredientScan`, `ScanHistory`, `Missions`)

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` dengan 3 auditor paralel (`role-frontend`, `role-backend`, `role-security`, Mode **Audit-Only / Read-Only**)
- **Handoff Acuan:** [`docs/handoff/039-asisten-to-frontend-backend-security-phase4b-core-app-audit.md`](../handoff/039-asisten-to-frontend-backend-security-phase4b-core-app-audit.md)
- **Baseline Commit:** `c3aafdc` (`feat(chatbot): phase 4a batch 4a-2 live sse stage progress, token streaming & pro tier check`)
- **Status Lock Read-Only:** `.agents/.readonly-session` aktif sejak sebelum penulisan artefak (`0` perubahan kode pada `src/` dan `supabase/`).
- **Profil Risiko Modul:** **Ketat / Kritis** (mengelola pemotongan & klaim AI Credits, profil kulit & observasi visual **UU PDP No. 27/2022**, aturan bahan aktif deterministik **Invarian 6**, gatekeeper **Invarian 2**, serta batas klaim **PerBPOM No. 3/2022 & Invarian 9/13/14/19/23**).

---

## 1. Ringkasan Eksekutif & Inventaris Ukuran Berkas

Audit statis *line-by-line* dan pemeriksaan silang (*cross-check* ke kontrak DB `Migration 093`, `invoke-ai/`, hook AI bersama, serta modal scan) meninjau **`5.726` baris kode** pada 6 berkas target utama dan menemukan **22 kelompok temuan terverifikasi (`13 P0 Blocker`, `6 P1 High`, `3 P2 Medium/Hygiene`)**.

Lima dari enam berkas merupakan **God-Files ekstrem berukuran `695` hingga `1.446` baris** yang menyatukan orkestrasi API/billing, mutasi Supabase, perhitungan waktu, konten regulasi, serta dua duplikasi tata letak (desktop + mobile drawer) ke dalam satu komponen monolitik.

### Inventaris Berkas Target (Target Modular `≤ 300` Baris)

| Berkas Target | Baris Aktual | Status Ukuran | Keparahan Tertinggi |
| :--- | :---: | :---: | :---: |
| [`src/pages/app/FaceScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx) | **1,446** | **`4.8×` Melebihi batas** | P0 (Fail-open Gatekeeper, Dummy Clinical Inject, Billing Leak) |
| [`src/pages/app/IngredientScanPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx) | **1,419** | **`4.7×` Melebihi batas** | P0 (Bypass DB Ground Truth, `is_safe` Korupsi, Klaim PerBPOM) |
| [`src/pages/app/DashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx) | **1,270** | **`4.2×` Melebihi batas** | P0 (Invarian 9 & 14, UUID Misi Rusak, Dummy Fallback) |
| [`src/pages/app/ScanHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx) | **767** | **`2.6×` Melebihi batas** | P0 (`is_repeat` Duplikat, `"Formula terverifikasi aman"`, Null/Zero Bug) |
| [`src/pages/app/MissionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/MissionsPage.tsx) | **695** | **`2.3×` Melebihi batas** | P0 (Timezone Drift WIB, Double-Click Race, Hadiah 7-Hari Fiktif) |
| [`src/hooks/useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts) | **129** | Lulus (`≤ 300`) | P0 (Tanpa Sequence Guard & Retensi Data Logout) |

### Pemeriksaan Bersih (*Clean Passes* Terverifikasi)
- **Tidak ada kebocoran kamera `MediaStream`:** Baik `FaceScanPage.tsx` maupun `IngredientScanPage.tsx` memakai `<input type="file">`, tidak memanggil `navigator.mediaDevices.getUserMedia`.
- **Tidak ada unggahan foto biometrik yatim (*orphan*):** `FaceScanPage.tsx` tidak mengunggah foto mentah ke bucket `face-images`.
- **0 blok `<style>` island** dan **0 string user-facing `"Koin"`** pada kelima halaman target (Invarian 23 nama internal simbol tetap dipertahankan).
- **Aksesibilitas kartu `ScanHistoryPage`:** Kedua kartu riwayat (`ScanHistoryPage.tsx:604-615, 701-712`) sudah memiliki `role="button"`, `tabIndex={0}`, dan handler `onKeyDown`.

---

## 2. Daftar Lengkap Temuan Terverifikasi (`[CORE-01]` – `[CORE-22]`)

### 🔴 P0 — Blocker (Billing/Kredit, Gatekeeper, Keamanan Klinis & Kontrak Data)

1. **`[CORE-01]` Gangguan Server AI (`503`/`429`/`504`) & Klik `"Batal"` Dibajak Menjadi `INSUFFICIENT_CREDITS`**
   - **Lokasi:** [`supabase/functions/invoke-ai/billing.ts:148, 262, 268, 277`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/billing.ts#L262), [`src/hooks/useInvokeAI.ts:127-132, 150-155, 163-167`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useInvokeAI.ts#L150-L167), [`src/hooks/useChatStream.ts:49-55`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatStream.ts#L49-L55), [`src/hooks/invokeAiHelpers.ts:116-117`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/invokeAiHelpers.ts#L116-L117).
   - **Dampak:** `mapAiErrorToDto` menyematkan frasa `"Credit kamu..."` di seluruh pesan error 503/429/504, sedangkan `useInvokeAI`, `useChatStream`, dan `invokeAiHelpers` mendeteksi `rawMsg.toLowerCase().includes('credit')`. Akibatnya, gangguan Gemini/DB 503 atau saat user menekan tombol **"Batal"** pada `CoinConfirmModal` (`useInvokeAI.ts:130`, `useChatStream` cancel path) secara keliru menampilkan error `"Credits kamu tidak mencukupi..."` (bahkan pada `face_validation` 0-kredit `FaceScanPage.tsx:431-432` memunculkan kode mentah `"INSUFFICIENT_CREDITS"` di layar!).
   - **Perbaikan:** Hapus deteksi substring `.includes('credit')`; gunakan `errCode === 'INSUFFICIENT_CREDITS'` murni dan kembalikan kode khusus `'USER_CANCELLED'` saat user menekan *Batal* di `CoinConfirmModal`.

2. **`[CORE-02]` Bypass Fail-Open Gatekeeper 0-Kredit `face_validation` (Invarian 2)**
   - **Lokasi:** [`src/pages/app/FaceScanPage.tsx:437, 484`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L437) vs [`src/hooks/invokeAiHelpers.ts:143-175`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/invokeAiHelpers.ts#L143-L175).
   - **Dampak:** Jika `face_validation` menghasilkan JSON terpotong/teks biasa, `parseAiContentOrPassThrough` mengembalikan envelope `{ success: true, content: "..." }` dengan `valRes.is_valid_face === undefined`. Karena baris 437 memeriksa `=== false` bukan `!== true`, kegagalan validasi **lolos diam-diam** dan langsung memotong **5 Credits** ke `face_analysis` (pola yang sama juga terjadi di `FaceScanPage.tsx:484`).

3. **`[CORE-03]` Fallback Klinis Fiktif `enrichAnalysisResult` Menginjeksi Ulang `Salicylic Acid 2%` + Bug Cache `{}` Kosong**
   - **Lokasi:** [`src/pages/app/FaceScanPage.tsx:152-263, 509, 514-568`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L152-L263), [`supabase/functions/invoke-ai/facePostProcess.ts:33-60`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/facePostProcess.ts#L33-L60), [`supabase/functions/invoke-ai/faceCache.ts:70-80`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/faceCache.ts#L70-L80).
   - **Dampak:** Ketika `recommended_ingredients` sengaja dikosongkan oleh `facePostProcess.ts` karena alergi/barrier sensitif — atau saat JSONB default `'{}'` di `faceCache.ts:70` dianggap truthy — `enrichAnalysisResult` memalsukan skor `80` (termasuk menimpa skor `0`), mengarang 3 area evaluasi, dan **menyuntikkan ulang `Salicylic Acid 2% (BHA)`** ke UI serta menyimpannya ke DB!

4. **`[CORE-04]` Override Prefix `ALWAYS_SAFE_NEUTRALS` di Klien Melanggar Ground Truth DB (Invarian 6 & `[BE-E13]`)**
   - **Lokasi:** [`src/pages/app/IngredientScanPage.tsx:451-475`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx#L451-L475) vs [`supabase/functions/invoke-ai/ingredientPostProcess.ts:86-93`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/ingredientPostProcess.ts#L86-L93).
   - **Dampak:** Pencocokan `startsWith(s + ' ')` di klien memaksa item menjadi `'aman'` tanpa menghormati `verified_by_skincluv: true` maupun `is_drug_or_banned: true` yang sudah dikunci oleh backend.

5. **`[CORE-05]` Korupsi Kolom `is_safe`, `key_ingredients: []` Hilang, & Insert `ingredient_scans` Fire-and-Forget**
   - **Lokasi:** [`src/pages/app/IngredientScanPage.tsx:391-415`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx#L391-L415).
   - **Dampak:** (a) Backend `ingredientPostProcess.ts` memperbarui `ingredients_breakdown` & `safety_score` tetapi tidak memperbarui `avoid_count`, sehingga produk berisi bahan `'hindari'` dengan skor `>= 65` tetap tersimpan sebagai **`is_safe: true`**; (b) `result.key_ingredients` tidak ada di skema prompt AI, membuat DB selalu menyimpan `[]` dan melumpuhkan Hero Actives di detail modal & kartu chat; (c) insert tidak di-`await`, menelan error ke `console.warn`, dan hanya bergantung pada `profile?.id`.

6. **`[CORE-06]` Kontrak Rusak di `IngredientScanDetailModal` (`dc.pair`, `personal_contraindications`, `clinical_summary`)**
   - **Lokasi:** [`src/components/scans/IngredientScanDetailModal.tsx:50-58, 136, 165-185`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx#L136) vs [`invoke-ai/types.ts:141-167`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/types.ts#L141-L167).
   - **Dampak:** Baris `177` memeriksa `Array.isArray(dc.pair)`, padahal `dc.pair` adalah `string` — menghapus nama pasangan bahan berbahaya! Modal juga menghilangkan seluruh `personal_contraindications`, `dc.severity`, `dc.clinical_action`, `best_combos`, `bpom_alert`, serta membaca `raw_ai_response.summary` alih-alih `clinical_summary`/`overall_recommendation`.

7. **`[CORE-07]` Pelanggaran Invarian 9 (`is_repeat`): Duplikat Membajak Tren & Statistik Riwayat**
   - **Lokasi:** [`FaceScanPage.tsx:526`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L526), [`DashboardPage.tsx:100, 104-106, 634-636`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L100-L106), [`ScanHistoryPage.tsx:111-118, 174-176, 184-207`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx#L111-L118).
   - **Dampak:** `FaceScanPage.tsx:526` selalu menulis `is_repeat: false` meski pada `force_reanalysis: true`; `DashboardPage` menghitung `recentScans.length` (mencampur scan produk & foto duplikat) pada UI tren wajah; dan `ScanHistoryPage` menghitung baris `is_repeat = true` ke metrik Total Scan, Optimal, dan Perlu Perhatian.

8. **`[CORE-08]` Pelanggaran Invarian 14 (`MCID < 5` & Guardrail `< 7 Hari`) di Perbandingan Kulit Dashboard**
   - **Lokasi:** [`src/pages/app/DashboardPage.tsx:108-112, 821-900`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L821-L900).
   - **Dampak:** Mengabaikan 28-day median baseline dari RPC (`skinAssessment.delta_score` / `can_show_delta`), tidak mengecek jendela `< 7 hari`, menampilkan warna/ikon kontradiktif pada noise `< 5 poin` (serta mengklaim *"Tidak ditemukan anomali iritasi"* hanya karena dua scan sama-sama bernilai rendah `delta === 0`), dan meng-hardcode kelas `.is-optimal` pada kedua ring perbandingan.

9. **`[CORE-09]` Routing Misi Dashboard Rusak (UUID vs Kata `'face'`/`'ing'`), Misi Dummy Hardcoded & Retensi State Logout**
   - **Lokasi:** [`DashboardPage.tsx:86, 115-142, 741-773`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L741-L773), [`useDashboardData.ts:93-121`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts#L93-L121), [`Migration 093:1391-1400`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L1391-L1400).
   - **Dampak:** `DashboardPage` mengecek `mission.id.includes('face')` pada UUID Postgres (membuat klik misi DB tersasar ke `/chatbot`), membuang `error`/`refetch` dari `useDashboardData()`, menampilkan 3 misi dummy (`+5/+5/+3`) saat gagal, sedangkan `useDashboardData` tidak mereset `data` saat `!userId` dan tidak punya sequence guard. Di sisi DB, `v_active_missions` belum menyertakan `slug`/`action` serta belum mereset `user_missions` harian WIB yang lewat hari.

10. **`[CORE-10]` `MissionsPage.tsx`: Drift Timezone Lokal vs Server WIB, Double-Click Race + Rollback Destruktif & Loop Re-Fetch**
    - **Lokasi:** [`src/pages/app/MissionsPage.tsx:125, 131-253, 256-314`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/MissionsPage.tsx#L253-L299).
    - **Dampak:** Reset harian/mingguan memakai jam lokal browser (bukan `Asia/Jakarta` + `cooldown_hours`); `useEffect` bergantung pada `coinBalance?.balance` sehingga setiap klaim memicu spinner flash & 3 query ulang; double-click sebelum re-render membuat `ALREADY_CLAIMED` memicu rollback state ke `is_claimed: false`; serta `setCoinBalance` menulis `id: user.id`.

11. **`[CORE-11]` `MissionsPage.tsx`: Hadiah 7-Hari Eskalasi Fiktif vs Flat DB `+2`, Streak Cap 6 Hari & Dummy `DEFAULT_MISSIONS`**
    - **Lokasi:** [`src/pages/app/MissionsPage.tsx:39-112, 162-194, 336-356`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/MissionsPage.tsx#L336-L356).
    - **Dampak:** Label 7-hari mengklaim `['+1','+2','+2','+3','+3','+4','+10']` dan *Bonus*, bertentangan dengan `claim_mission('daily_login')` yang selalu memberi flat `+2`; streak bergantung substring `'login'` di `notes`, terkunci permanen di Hari ke-7 lewat `i <= 6`, query `coin_transactions` tanpa `.limit()` / `{ error }`, dan inisialisasi awal memakai array dummy `DEFAULT_MISSIONS`.

12. **`[CORE-12]` Pemotongan Credit Tanpa Persistensi / Rollback saat Unmount atau `is_valid_face: false` di `face_analysis`**
    - **Lokasi:** [`FaceScanPage.tsx:470, 484-491, 529-533`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L470-L533), [`invoke-ai/execution.ts:199`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/execution.ts#L199).
    - **Dampak:** Jika pengguna menutup halaman saat AI sedang memproses `face_analysis` atau jika model mengembalikan `{ is_valid_face: false }` dengan HTTP 200, 5 Credits/kuota telah terpotong permanen di server tanpa row scan tersimpan di DB.

13. **`[CORE-13]` Pelanggaran Regulasi Invarian 13 (PerBPOM No. 3/2022) & Invarian 19 (Kosakata Medis) Lintas Halaman**
    - **Lokasi:** [`ScanHistoryPage.tsx:743`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ScanHistoryPage.tsx#L743) (`"Formula terverifikasi aman & minim resiko iritasi"`), [`IngredientScanPage.tsx:169, 329, 747, 792, 898, 942, 1073, 1389`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx#L898) (`"Sangat Cocok & Aman"`, `"Aman & Efektif"`, `"Pedoman dermatologi"`, klaim *"BPOM RI"* pada `bpom_alert` unverified LLM, plus tanpa micro-disclaimer Stage 3), [`FaceScanPage.tsx:96, 146, 420, 670, 1104, 1184`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L96) (`"zona wajah klinis"`, `"layak dianalisis secara klinis"`, `"diagnosis medis"`), [`DashboardPage.tsx:381, 392, 402, 568, 701, 897, 951, 1059`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/DashboardPage.tsx#L392) (`"Aman"`, `"iritan berbahaya"`, `"pemulihan mikrolesi"`, `"Scan Komposisi Lab"`, `"Tidak ditemukan anomali iritasi"`, tanpa micro-disclaimer).

---

### 🟠 P1 — High Severity (Memory Leaks, Race, Silent DB Failures, Cluv CSS & A11y)

14. **`[CORE-14]` Kebocoran Memori `URL.createObjectURL` & MediaPipe WASM:** [`FaceScanPage.tsx:619`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L619) dan [`IngredientScanPage.tsx:222`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx#L222) tidak pernah memanggil `URL.revokeObjectURL(...)`; `IngredientScanPage.tsx:34, 233` juga tidak memanggil `disposeFaceLandmarker()` saat unmount.
15. **`[CORE-15]` Upload/Kompresi Race, Input Reset, `StrictMode` Pipeline & Quick-Correction Destructive Reset:** Tidak ada pembatasan `5MB` / MIME allowlist maupun sequence guard pada `processFile`; `fileInputRef.value` tidak dikosongkan setelah pilih/hapus; `FaceScanPage.tsx:363-604` mengeksekusi pipeline berbayar lewat `useEffect([stage])` tanpa ref lock (`StrictMode` rentan); Quick-Correction `IngredientScanPage.tsx:350-419` menghapus hasil Stage 3 saat error tanpa info bahwa ulang analisis memotong 3 Credits; Free user cukup Credits tetap memunculkan `CoinConfirmModal` di atas animasi scanning HUD (`IngredientScanPage.tsx:106, 305-352`).
16. **`[CORE-16]` Silent DB Error Swallowing, Stale State, UU PDP `localStorage`, & Skor `0`/`null` Bug:**
    - `FaceScanPage.tsx:529-588`: menelan error `face_scans`/`skin_profiles`, menyimpan `id: effectiveUserId` ke `activeSkinProfile`, menimpa `skin_profiles` saat cache hit, tidak mereset `createdScanId`, serta menulis objek `raw_ai_response` penuh ke `localStorage` (`authStore.ts:113-118`).
    - `IngredientScanPage.tsx:108-133`: profil kulit fallback saling bertentangan (`'BERMINYAK (OILY)'` vs `'Kombinasi'`) dan tetap dikirim ke AI prompt.
    - `ScanHistoryPage.tsx:96-171`: query tanpa `Promise.all`/`.limit()`/`.select` kolom eksplisit, tanpa UI retry, serta bug skor `0`/`null` (`|| 80` di `FaceScanDetailModal.tsx:55, 147`; `|| 85` & `?? 80` di `ScanHistoryPage.tsx:133, 180, 212, 697`) + missing `'avoid'`/`'fatal'` di `IngredientBreakdownPanel.tsx:48-50, 135-137`.
17. **`[CORE-17]` Broken Cluv UI, SVG Ring Tak Terlihat, Dead Utility Classes & Inline Styles:**
    - `DashboardPage.tsx` status `'neutral'` membuat garis SVG `.cluv-score-fg-circle` tidak tergambar (`score-ring.css:41-61`); banner kadaluwarsa menyala pada langganan habis; Glow Club tampil `'is-free'`; check-in `MissionsPage` aktif saat misi tidak ada / belum siap dan tombol klaim saudara tidak ikut disabled.
    - Puluhan kelas `.cluv-*` mati (`0` definisi di CSS: `cluv-py-2`, `cluv-py-6`, `cluv-py-8`, `cluv-py-12`, `cluv-uppercase`, `cluv-block`, `cluv-empty`, `cluv-mr-1`, `cluv-ml-1`, `cluv-ml-auto`, `cluv-min-w-0`, `cluv-flex-2`, `cluv-text-sm`, `cluv-text-xs`, `cluv-title-item`, `cluv-list-disc`, `cluv-space-y-1`, dll.), pelanggaran *Cluv Doctrine #4* (`cluv-p-*` / `cluv-py-*` pada `.cluv-card`), 4 hardcoded hex (`#dce8f3`, `#f8fafc`, `#f59e0b`, `#ffffff`), dan 45+ `style={{ ... }}` statis.
18. **`[CORE-18]` Aksesibilitas WCAG & Keyboard Failures:** `<button>` bersarang di dalam `<div role="button">` ([`FaceScanPage.tsx:798-823`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/FaceScanPage.tsx#L798-L823), [`IngredientScanPage.tsx:605-630`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/IngredientScanPage.tsx#L605-L630)) tanpa `e.preventDefault()` pada Space; `DashboardPage` `<div onClick>` tanpa keyboard + 6 tombol tanpa `type="button"`; `ScanHistoryPage` tablist/dropdown tanpa `role="tab"`/`Escape`/`aria-label`.
19. **`[CORE-19]` Bug Modul Pendamping (`faceScanBenchmarkValidator.ts` & `SkinRegionCropper.tsx`):** `faceScanBenchmarkValidator.ts:13, 25, 35, 71-167` mendefinisikan `requiredConcerns` tetapi tidak pernah mengevaluasinya serta slug berbeda (`large_pores` vs `pores`); `SkinRegionCropper.tsx:55-100` mereload gambar tiap render untuk array inline dan mendistorsi crop non-persegi menjadi `120x120`.

---

### 🟡 P2 — Medium / Code Hygiene (`[CORE-20]` – `[CORE-22]`)

20. **`[CORE-20]` 5 God-Files `695–1,446` Baris (Duplikasi Desktop/BottomSheet ~60 baris di kedua halaman scan):** Peta pemecahan menjadi modul `≤ 300` baris dirinci di **Bagian 3**.
21. **`[CORE-21]` Tautan `/pricing` → `/paket`, Emoji `🔒`, & Drift Jam 17:00–17:59 + `localStorage` Banner APK:** 6 tautan `/pricing` usang (`DashboardPage.tsx:212, 442, 602, 1137`, `FaceScanPage.tsx:867`, `IngredientScanPage.tsx:674`); raw emoji `🔒`; `DashboardPage` kontradiksi jam 17:00–17:59 (`45–76` vs `89`), akses `localStorage` tanpa `try/catch` (`92, 234`), dan banner APK tetap muncul di WebView native Android (`223-240`).
22. **`[CORE-22]` Unused Imports & Dead Code (Menutup `11` dari `18` `oxlint` Warnings):** `Sun`/`Scan` (`FaceScanPage`), `Activity`/`Badge` (`IngredientScanPage`), `navigate`/`2× idx` (`ScanHistoryPage`), `getMissionVisual` + 3 ikon (`MissionsPage`), dead `cameraInputRef` di kedua halaman scan, serta `<Badge pulse>` tanpa `dot={true}` (`MissionsPage:385`).

---

## 3. Peta Pemecahan Modular (`≤ 300` Baris/Berkas) & Rencana 4 Batch *Phase-Gating*

Eksekusi dibagi dalam **4 batch terukur** agar setiap diff terfokus, bebas bentrokan lintas domain, dan terverifikasi penuh (`tsc -b`, `oxlint`, `vite build` tiap batch):

| Batch | Ruang Lingkup & Berkas Target | Estimasi Split `≤ 300` Baris |
| :--- | :--- | :--- |
| **Batch 4B-1** *(Shared AI Error + `Dashboard` + `Missions` + DB Sync `v_active_missions`)* | `useInvokeAI.ts`, `useChatStream.ts`, `invokeAiHelpers.ts`, `billing.ts` (`USER_CANCELLED`), `src/utils/wibTime.ts`, `src/components/ui/ScoreRing.tsx`, `useDashboardData.ts`, `DashboardPage.tsx`, `MissionsPage.tsx` (+ cek `Migration 095` untuk `v_active_missions` `slug`/`action`/reset WIB). | **`DashboardPage` (`1,270` → 10 modul `65–160` baris)** · **`MissionsPage` (`695` → 5 modul `75–195` baris)**. |
| **Batch 4B-2** *(`FaceScanPage` + `faceCache` + Companion Cleanups)* | `FaceScanPage.tsx`, `faceCache.ts` (`{}` truthy fix), `faceScanBenchmarkValidator.ts`, `SkinRegionCropper.tsx`, CSS `.cluv-biometric-frame`/utilities. | **`FaceScanPage` (`1,446` → 9 modul `90–220` baris)**. |
| **Batch 4B-3** *(`IngredientScanPage` + Contract `IngredientScanDetailModal`)* | `IngredientScanPage.tsx`, `IngredientScanDetailModal.tsx`, `IngredientBreakdownPanel.tsx`. | **`IngredientScanPage` (`1,419` → 8 modul `80–230` baris + shared panel)**. |
| **Batch 4B-4** *(`ScanHistoryPage` + `FaceScanDetailModal` Zero-Score Fix)* | `ScanHistoryPage.tsx`, `FaceScanDetailModal.tsx`, final Cluv CSS check (`src/styles/cluv/`). | **`ScanHistoryPage` (`767` → 5 modul `130–190` baris)**. |

---

## 4. Batas Verifikasi Jujur (*Epistemic Honesty*)

Seluruh temuan dalam laporan ini bersumber dari **audit statis 100%** terhadap kode TypeScript/TSX, CSS Cluv, konfigurasi Build, Edge Functions, dan file migrasi SQL Supabase pada commit `c3aafdc`. Pengujian interaksi pengguna di browser maupun eksekusi runtime RPC terhadap proyek Supabase live belum dapat dilakukan pada worktree ini karena tidak tersedianya `.env.local` dan CLI lokal `supabase`/`deno`.
