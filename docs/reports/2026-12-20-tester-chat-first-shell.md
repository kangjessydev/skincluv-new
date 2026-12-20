# Laporan Pengujian Independen — Chat-First Shell & Dual-Intent Routine Artifact

- **Peran:** `role-tester`
- **Tanggal:** 2026-12-20
- **Handoff:** [2026-12-20-asisten-to-tester-chat-first-shell.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-chat-first-shell.md)
- **Lingkup Edit:** Hanya `tests/skinsistantFirstAndCleanRoom.test.ts`, `tests/skincareArtifacts.test.ts`, laporan ini, dan status handoff di atas. Tidak ada perubahan pada `src/` atau `supabase/`.

## 1. Ringkasan Eksekutif

Verifikasi independen selesai dengan hasil **GREEN** di seluruh test suite, linter, dan tiga build produksi:
- **`npm test` (`vitest run`):** **16/16 file tes lulus (115/115 tes lulus)** dalam 9.12s (termasuk `tests/repoInvariants.test.ts` 13/13).
- **`npm run lint` (`oxlint`):** **0 warning, 0 error** pada 402 file (115ms, 104 rules).
- **`npm run build`:** **Lulus (exit 0)** — 2206 modul, `dist/assets/index-WYWZDncb.js` (30.35 kB / gzip 10.59 kB), `dist/assets/index-Dp0pGXNh.css` (211.65 kB / gzip 33.36 kB), 2.15s.
- **`npm run build:app`:** **Lulus (exit 0)** — 2041 modul, `dist/assets/index-OlbLDf2l.js` (29.75 kB / gzip 10.47 kB), `dist/assets/index-Dp0pGXNh.css` (211.65 kB / gzip 33.36 kB), 2.82s.
- **`npm run build:admin`:** **Lulus (exit 0)** — 2049 modul, `dist/assets/index-8QZaQWTn.js` (28.04 kB / gzip 9.84 kB), `dist/assets/index-Dp0pGXNh.css` (211.65 kB / gzip 33.36 kB), 3.18s.

## 2. Bukti Baseline Sebelum Pembaruan Tes (RED Usang)

Eksekusi `npm test` sebelum penyuntingan tes:
- **Hasil:** exit 1 — `Test Files 1 failed | 15 passed (16)`, `Tests 2 failed | 107 passed (109)`.
- **Penyebab kegagalan:** Kedua kegagalan berasal dari assertion lama di `tests/skinsistantFirstAndCleanRoom.test.ts`:
  1. Baris 90: mengharapkan `const isChatbotRoute = pathname.startsWith('/chatbot')` di `src/components/layout/AppTopbar.tsx`.
  2. Baris 195: `ENOENT` saat membaca file yang memang sudah dihapus (`src/components/layout/ChatbotMobileMenu.tsx`).

*(Catatan: Saat pembaruan pertama `skinsistantFirstAndCleanRoom.test.ts`, sempat terjadi typo argumen `extractRouteBlock` tanpa `>` penutup `<Navigate ... />` sehingga 1 tes gagal di baris 196; segera diperbaiki dan seluruh 115/115 tes lulus.)*

## 3. Perubahan Berkas Tes

Statistik diff (`git diff --stat tests/`):
```text
 tests/skincareArtifacts.test.ts            | 251 +++++++++++++++++++++++++-
 tests/skinsistantFirstAndCleanRoom.test.ts | 280 +++++++++++++++++++++++++----
 2 files changed, 492 insertions(+), 39 deletions(-)
```

### 3.1 [skinsistantFirstAndCleanRoom.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts) (14/14 lulus)
- Mengganti assertion usang (`ChatbotMobileMenu`, `isChatbotRoute`, `cluv:chatbot-*`) dengan kontrak **Chat-First Shell**:
  - Parsing blok `<Route>` di `src/routes/ConsumerSubRouter.tsx` memastikan `chatbot` dan `chatbot/:sessionId` berada di luar `<AppLayout />`, sedangkan `dashboard`, `face-scan`, `ingredient-scan`, `profile`, dan redirect `app -> /chatbot` tetap di dalam `<AppLayout />`.
  - Memastikan `src/components/layout/AppTopbar.tsx` bersih dari `ChatbotMobileMenu` dan `isChatbotRoute`, serta tetap menyembunyikan bell desktop di mobile (`cluv-topbar-notif-wrap cluv-hide-mobile`).
  - Memastikan `src/components/chat/ChatHeaderBar.tsx`, `src/components/chat/ChatHistoryModal.tsx`, dan `src/components/layout/ChatbotMobileMenu.tsx` tidak ada di disk dan tidak dirujuk di seluruh `src/` (`.ts`/`.tsx`/`.css`), termasuk simbol `cluv:chatbot-`.
  - Memvalidasi 4 komponen baru (`ChatWorkspaceSidebar.tsx`, `ChatWorkspaceTopbar.tsx`, `ChatWorkspaceLayout.tsx`, `ChatConfirmSheet.tsx`): eksistensi file, batas `<= 300` baris (aktual: 232, 154, 162, 48 baris), `0` `#hex`/`rgba?()`, `0` `style={{`, `0` `<div onClick=...>`, `0` `any` eksplisit (baik pola anotasi maupun identifier `\bany\b` setelah strip komentar), `0` istilah terlarang Invarian 19, `0` `dangerouslySetInnerHTML`, dan seluruh tag `<button>` (menggunakan parser brace-aware `extractOpeningTags`) memiliki `type="button"` atau `type="submit"`.
  - Memverifikasi handler `Escape` dan focus return di mobile drawer (`ChatWorkspaceLayout.tsx`) serta account popover (`ChatWorkspaceSidebar.tsx`), atribut dialog (`role="dialog"`, `aria-modal="true"`, `id="cluv-chat-sidebar"`, `aria-controls`, `aria-expanded`), dan keterjangkauan seluruh 9 tautan sekunder (`/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile`, `/transactions`, `/privacy-center`).
  - Memverifikasi `src/components/chat/ChatFeedbackBar.tsx` memuat `data-feedback-rating={rating}`.
  - Memverifikasi `src/styles/cluv/app/chat-shell.css` bebas `#hex`/`rgba?()` dan diimpor dari `src/styles/cluv/index.css`.
  - Memverifikasi `src/styles/cluv/components/chat.css`: `.cluv-chat-feedback` memiliki `gap: 10px` (`>= 8px`) dan `.cluv-chat-feedback-btn::after` memiliki `inset: -4px`, sehingga `gap - 2 * |inset| = 2 >= 0` (bebas overlap hitbox horizontal). Juga memverifikasi blok `@media (max-width: 768px)` memiliki rule `.cluv-chat-disclaimer` yang tidak memakai `display: none`.
  - Mempertahankan seluruh 10 tes *Adversarial Regression Probes (Batch A–D-2)* secara utuh tanpa pelonggaran.

### 3.2 [skincareArtifacts.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skincareArtifacts.test.ts) (10/10 lulus)
Menambahkan 6 blok unit test baru di atas 4 tes eksisting:
1. JSON mentah `[ARTIFACT:ROUTINE_PLAN]...[/ARTIFACT]` termasuk `skin_type`, langkah string & objek, penomoran urut, 3-value BVA batas langkah (`7` dipangkas ke `6`), dan 3-value BVA panjang inner content (`4000` diterima, `4001` ditolak).
2. JSON berpagar markdown code fence (```` ```json ````, ```` ``` ````, ```` ```JSON ````) dan penyapuan bersih lintas chunk di `ControlTagStreamFilter`.
3. Fallback key Bahasa Indonesia (`pagi`/`malam` -> `am`/`pm`) serta prioritas `am`/`pm` atas `pagi`/`malam` (termasuk `am: []` tetap mengalahkan `pagi: [...]` via nullish coalescing `??`, dan campuran `am: []` + `malam`).
4. Sanitasi seluruh 9 istilah Invarian 19 (`diagnosis`, `diagnosa`, `terapi`, `resep`, `mengobati`, `menyembuhkan`, `dermatologis`, `klinis`, `medis`) pada `title`, `step`, `product_type`, `note` langkah, dan `note` utama.
5. Koeksistensi multi-intent pada `resolveChatbotAttachments`: `routine_plan` + `conflict_matrix` + `product_comparison` + `[ACTION:FACE_SCAN]` hadir bersamaan dalam 1 respons, `face_scan_summary` tetap terblokir saat `master_consented: false`, dan `cleanFinalContent` bebas tag/fence.
6. Guard `SKINCARE_ARTIFACTS_PROMPT`: memuat instruksi koeksistensi (`BOLEH hadir bersamaan`, `jangan menghilangkan salah satu penanda`), larangan markdown code fence (```` TANPA markdown code fence ````, menyebut ```` ```json ````), ketiga penanda artifact/intent, serta contoh JSON di dalam prompt valid saat diparse oleh `parseRoutinePlanArtifact`.

## 4. Bukti Verifikasi Aktual

### `npm test` (pasca pembaruan)
```text
 ✓ tests/skinsistantFirstAndCleanRoom.test.ts (14 tests) 119ms
 ✓ tests/repoInvariants.test.ts (13 tests) 972ms
   ✓ mencegah undefined identifier di seluruh Edge Functions Deno (oxlint no-undef) 857ms
 ✓ tests/batchD2AnalyticsAndFeedback.test.ts (10 tests) 147ms
 ✓ tests/billingAndTripay.test.ts (9 tests) 115ms
 ✓ tests/skincareArtifacts.test.ts (10 tests) 40ms
 ✓ tests/wibAndMissions.test.ts (9 tests) 27ms
 ✓ tests/batchBUxPwaAndClaims.test.ts (4 tests) 30ms
 ✓ tests/scansAndBenchmark.test.ts (8 tests) 25ms
 ✓ tests/batchASecurityAndAi.test.ts (5 tests) 22ms
 ✓ tests/batchD1AssetsAndInbox.test.ts (4 tests) 16ms
 ✓ tests/appSurfaceAndAdminNav.test.ts (4 tests) 19ms
 ✓ tests/adminPermissions.test.ts (8 tests) 25ms
 ✓ tests/aiModelsAndPricing.test.ts (3 tests) 25ms
 ✓ tests/dashboardMcid.test.ts (6 tests) 17ms
 ✓ tests/skinsistantGrounding.test.ts (4 tests) 15ms
 ✓ tests/turnstileAuth.test.ts (4 tests) 34ms

 Test Files  16 passed (16)
      Tests  115 passed (115)
   Duration  9.12s
```
*(Log stderr pada `tests/batchD2AnalyticsAndFeedback.test.ts` berasal dari simulasi injeksi error DB yang memang diharapkan dalam tes tersebut.)*

### `npm run lint`
```text
Found 0 warnings and 0 errors.
Finished in 115ms on 402 files with 104 rules using 2 threads.
```

### `npm run build && npm run build:app && npm run build:admin`
```text
build       : ✓ 2206 modules transformed. | dist/assets/index-WYWZDncb.js 30.35 kB (gzip 10.59 kB) | ✓ built in 2.15s
build:app   : ✓ 2041 modules transformed. | dist/assets/index-OlbLDf2l.js 29.75 kB (gzip 10.47 kB) | ✓ built in 2.82s
build:admin : ✓ 2049 modules transformed. | dist/assets/index-8QZaQWTn.js 28.04 kB (gzip 9.84 kB)  | ✓ built in 3.18s
```
*(Exit code 0 untuk ketiganya; CSS bundle `dist/assets/index-Dp0pGXNh.css` 211.65 kB / gzip 33.36 kB.)*

## 5. Catatan Observasi Non-Blocking & Batas Verifikasi

1. **Observasi Aksesibilitas (sebelumnya `inert`):** ~~`ChatWorkspaceSidebar.tsx:88` belum memakai atribut `inert`~~ → **TERTUTUP** pada putaran perbaikan P1-02 (lihat Bagian 7 di bawah).
2. **Batas Verifikasi Runtime (belum terverifikasi):**
   - Render DOM interaktif, animasi drawer, focus trap/return aktual di browser nyata (desktop & viewport mobile 375px), serta pengujian tap hitbox fisik `ChatFeedbackBar`.
   - Streaming LLM live di runtime Deno Edge Function Supabase (yang diuji adalah unit test parser, stream filter, dan resolver di Vitest Node).

## 6. Checklist Kepatuhan Peran & Keamanan
- [x] Tidak mengubah file di `src/` atau `supabase/`
- [x] Tidak melemahkan assertion apa pun; seluruh 10 *Adversarial Regression Probes* dipertahankan utuh
- [x] Tidak menjalankan `git commit` atau `git push`
- [x] Handoff [2026-12-20-asisten-to-tester-chat-first-shell.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-chat-first-shell.md) ditutup `Status: done`

## 7. Re-Verifikasi Pasca Perbaikan Audit `role-inspektur` (P1-01, P1-02, P2-01/03/04/06)

### 7.1 Kontrak Baru yang Dikunci di [skinsistantFirstAndCleanRoom.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts)
- **P1-01 (Konfirmasi Hapus Sesi & Touch Target):**
  - `src/pages/app/chatbotTypes.ts` memuat `'delete_session'` pada tipe `ChatConfirmAction`.
  - `src/components/chat/ChatConfirmSheet.tsx` memuat salinan `"Hapus Percakapan Ini?"` (`51` baris).
  - `src/hooks/useChatbotSession.ts` memuat `requestDeleteSession`, `pendingConfirm === 'delete_session'`, dan `cancelPendingConfirm` (`253` baris).
  - `src/pages/app/ChatbotPage.tsx` memakai `chat.requestDeleteSession` dan `chat.cancelPendingConfirm` (`279` baris).
  - `src/styles/cluv/app/chat-shell.css` menaikkan ukuran `.cluv-chat-nav-session-del` menjadi `36px × 36px` pada `@media (max-width: 1024px)`.
- **P1-02 (`inert`, Backdrop, Focus Trap & Handoff Fokus):**
  - `src/components/chat/ChatWorkspaceSidebar.tsx` (`274` baris): memakai `inert={isSidebarHidden || undefined}`, `tabIndex={-1}` pada tombol backdrop `cluv-chat-sidebar-backdrop`, initial focus `closeDrawerBtnRef.current?.focus()`, focus trap `Tab` (`FOCUSABLE_SELECTOR`, `event.key !== 'Tab'`, guard `.cluv-sheet-overlay`), dan `ref={collapseButtonRef}`.
  - `src/components/chat/ChatWorkspaceLayout.tsx` (`186` baris): guard `Escape` terhadap `.cluv-sheet-overlay`, serta focus handoff collapse/expand desktop (`pendingDesktopFocusRef`, `expandButtonRef.current?.focus()`, `collapseButtonRef.current?.focus()`).
  - `src/components/chat/ChatWorkspaceTopbar.tsx` (`156` baris): meneruskan `ref={expandButtonRef}`.
- **P2-01 / P2-03 / P2-04 / P2-06:**
  - `ChatWorkspaceSidebar.tsx`: label kanonikal `"Paket Akses"` (bebas `"Paket & Credits"` / `"Paket &amp; Credits"`), ikon distinct `<Crown>` (Paket) dan `<Lock>` (Privasi).
  - `src/styles/cluv/app/chat-shell.css`: bebas `transition: ... grid-template-columns`, menyertakan `env(safe-area-inset-bottom`, tetap 0 `#hex`/`rgba?()`.
  - `src/styles/cluv/components/chat.css`: `.cluv-chat-banner` memakai `flex-direction: column` pada `@media (max-width: 768px)`.
  - `src/components/chat/ChatFeedbackBar.tsx`: `aria-hidden="true"` pada `<ThumbsUp>` & `<ThumbsDown>`, serta guard `activeLogIdRef` (`!== requestLogId` / `=== requestLogId`).
  - `src/components/chat/ChatComposer.tsx`: `<ShieldAlert size={12} aria-hidden="true" />`.

Statistik diff kumulatif tes (`git diff --stat tests/`):
```text
 tests/skincareArtifacts.test.ts            | 251 ++++++++++++++++++++-
 tests/skinsistantFirstAndCleanRoom.test.ts | 339 ++++++++++++++++++++++++++---
 2 files changed, 553 insertions(+), 37 deletions(-)
```

### 7.2 Bukti Eksekusi Ulang
- **`npm test` (`vitest run`):** **16/16 file tes lulus (115/115 tes lulus)** dalam `9.12s`
  - `tests/skinsistantFirstAndCleanRoom.test.ts`: `14/14` lulus (`127ms`)
  - `tests/repoInvariants.test.ts`: `13/13` lulus (`880ms`, `oxlint no-undef` Edge Functions `783ms`)
  - `tests/skincareArtifacts.test.ts`: `10/10` lulus (`81ms`)
- **`npm run lint` (`oxlint`):** `Found 0 warnings and 0 errors.` (`402` file, `104` rules, `214ms`)
- **`npm run build`:** exit `0` (`2206` modul, `dist/assets/index-Qy_GUhPw.js` `30.35 kB` / gzip `10.59 kB`, `3.32s`)
- **`npm run build:app`:** exit `0` (`2041` modul, `dist/assets/index-seGd1U4F.js` `29.75 kB` / gzip `10.47 kB`, `1.96s`)
- **`npm run build:admin`:** exit `0` (`2049` modul, `dist/assets/index-Df07S90V.js` `28.04 kB` / gzip `9.84 kB`, `2.00s`)
- CSS bundle pada ketiga build: `dist/assets/index-DVj0zxG2.css` (`211.86 kB` / gzip `33.41 kB`).

## 8. Re-Verifikasi Putaran Ketiga (3 Perbaikan Bedah Live Browser)

### 8.1 Kontrak yang Diperbarui di [skinsistantFirstAndCleanRoom.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts)
- **`src/styles/cluv/components/chat.css`:** memastikan **tidak ada** blok `.cluv-chat-feedback-btn::after`, `.cluv-chat-feedback` memiliki `gap: 8px` (`>= 8px`), `.cluv-chat-feedback-btn` memiliki ukuran box asli `width >= 32px` dan `height >= 32px` (aktual `32px × 32px`), serta `width: 36px; height: 36px` pada `@media (max-width: 768px), (hover: none)`.
- **`src/components/chat/ChatWorkspaceLayout.tsx`:** mengunci penggunaan helper `handleToggleDesktopSidebar` untuk `onToggleCollapse` dan `onExpandDesktopSidebar`.
- **`src/hooks/useChatbotSession.ts`:** mengunci guard `if (e.key === 'Escape' && !document.querySelector('.cluv-sheet-overlay'))` pada listener `Escape` `showMemoryModal`.

Statistik diff kumulatif tes (`git diff --stat tests/`):
```text
 tests/skincareArtifacts.test.ts            | 251 ++++++++++++++++++++-
 tests/skinsistantFirstAndCleanRoom.test.ts | 345 ++++++++++++++++++++++++++---
 2 files changed, 559 insertions(+), 37 deletions(-)
```

### 8.2 Bukti Eksekusi Ulang
- **`npm test` (`vitest run`):** **16/16 file tes lulus (115/115 tes lulus)** dalam `7.16s`
  - `tests/repoInvariants.test.ts`: `13/13` lulus (`926ms`, `oxlint no-undef` Edge Functions `810ms`)
  - `tests/skinsistantFirstAndCleanRoom.test.ts`: `14/14` lulus (`75ms`)
  - `tests/skincareArtifacts.test.ts`: `10/10` lulus (`34ms`)
- **`npm run lint` (`oxlint`):** `Found 0 warnings and 0 errors.` (`402` file, `104` rules, `173ms`)
- **`npm run build`:** exit `0` (`2206` modul, `dist/assets/index-BoLbFrj0.js` `30.35 kB` / gzip `10.59 kB`, `1.93s`)
- **`npm run build:app`:** exit `0` (`2041` modul, `dist/assets/index-aABpFPLv.js` `29.75 kB` / gzip `10.47 kB`, `1.68s`)
- **`npm run build:admin`:** exit `0` (`2049` modul, `dist/assets/index-DtlrbhXL.js` `28.04 kB` / gzip `9.84 kB`, `2.95s`)
- CSS bundle pada ketiga build: `dist/assets/index-BzkfQ69X.css` (`211.87 kB` / gzip `33.40 kB`).

## Log Penyimpangan
Tidak ada penyimpangan dari prosedur standar `role-tester`.
