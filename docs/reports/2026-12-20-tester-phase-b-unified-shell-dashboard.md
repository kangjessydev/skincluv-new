# Laporan Pengujian Fase B — Unified ConsumerShell, Dashboard & Primitive Migrations

- **Peran:** `role-tester` (independen, *Clean-Room Trust Boundary*)
- **Tanggal:** 2026-12-20
- **Handoff:** [`2026-12-20-asisten-to-tester-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-phase-b-unified-shell-dashboard.md)
- **Acuan Pembangun:** [`2026-12-20-frontend-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md) · ADR 003 ([`docs/decisions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md))
- **Status Akhir:** `GREEN` — `npm test` (18/18 file, 161/161 tes) · `npm run lint` (0 warning, 0 error) · `npm run build` / `build:app` / `build:admin` (semua exit `0`)

---

## 1. Baseline Pra-Perubahan (RED Terkonfirmasi)
Sebelum memperbarui ekspektasi shell lama, `npm test` dijalankan pada state hasil kerja `role-frontend`:
- **Hasil:** `16 passed | 1 failed` (`140 passed | 2 failed` dari 142 tes).
- **2 kegagalan awal (semuanya di [`tests/skinsistantFirstAndCleanRoom.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts)):**
  1. Baris 182: mencari route block `<Outlet />` terpisah & `<AppLayout />` yang telah resmi disatukan ke `<ConsumerShell />`.
  2. Baris 468: `ENOENT` pada `src/components/chat/ChatWorkspaceSidebar.tsx` yang telah resmi dihapus.

Seluruh 16 berkas tes lain (termasuk [`tests/dashboardMcid.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/dashboardMcid.test.ts) dan [`tests/phaseAPrimitivesAndMotion.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseAPrimitivesAndMotion.test.ts)) sudah lulus sejak baseline.

---

## 2. Perubahan Berkas Tes (Diff Allowlist: Hanya `tests/`, `docs/reports/`, `docs/handoff/`)

### A. Pembaruan [`tests/skinsistantFirstAndCleanRoom.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts) (`+140/-79` baris)
Hanya memperbarui ekspektasi shell lama (`AppLayout`, `AppTopbar`, `ChatWorkspace*`, `chat-shell.css`) ke arsitektur **Unified `ConsumerShell`** (ADR 003), **tanpa melonggarkan** satu pun asersi keamanan, P1, a11y, atau Invarian:
- **Routing (`ConsumerSubRouter.tsx`):** mengunci seluruh 17 rute konsumen terautentikasi + alias param (`chatbot/:sessionId`, `checkout/:reference`) berada di dalam `<ConsumerShell />`; menolak `<AppLayout`, `<ChatWorkspaceLayout`, dan blok `<Outlet />` chat terpisah; menjaga cross-impact `PublicLayout.tsx` (`/chatbot`), redirect `/app`, dan `LoginPage.tsx`.
- **Hapus legacy:** memperluas daftar hapus ke 8 file shell legacy (`ChatHeaderBar`, `ChatHistoryModal`, `ChatbotMobileMenu`, `AppLayout`, `AppTopbar`, `ChatWorkspaceLayout`, `ChatWorkspaceSidebar`, `ChatWorkspaceTopbar`) dan memastikan 0 referensi di kode aktif `src/`.
- **Clean-room & a11y 10 komponen shell:** `ConsumerShell`, `ConsumerSidebar`, `consumerSidebarItems`, `ConsumerTopbar`, `ConsumerBottomNav`, `OfflineStatusBanner`, `consumerShellContext`, `useConsumerShellState`, `ChatConfirmSheet`, `ChatShellSlotElements` (`<= 300L`, 0 warna literal, 0 inline style, 0 `<div onClick>`, 0 `any`, 0 Invarian 19, 0 `dangerouslySetInnerHTML`, `<button type="button|submit">`).
- **Kontrak P1-01 & P1-02:** Escape guard (`.cluv-sheet-overlay`, `.cluv-modal-overlay`, `.cluv-menu-content`), focus return desktop (`rAF` + fallback `220ms`) dan mobile drawer, focus trap Tab + `inert`, backdrop `tabIndex={-1}`, Radix `<DropdownMenu side="top" />`, label kanonikal `Paket Akses`, ikon `<Crown>`/`<Lock>` terpisah, konfirmasi hapus sesi via `ChatConfirmSheet` + `deleteSessionCascadeDb`, serta reachability 11 rute tujuan dari sidebar/account menu.
- **CSS `consumer-shell.css` (menggantikan `chat-shell.css`):** 0 warna literal (komentar di-strip), 0 transisi `grid-template-columns`, `env(safe-area-inset-bottom`, `@import './app/consumer-shell.css'`, target hapus touch `36x36px` pada `<= 1024px`.
- Seluruh 10 tes *Adversarial Regression Probes (Batch A–D-2)*, `ChatFeedbackBar`, `ChatWelcomeHero`, `ChatComposer`, dan `chat.css` dipertahankan utuh.

### B. Suite Baru [`tests/phaseBUnifiedShellAndDashboard.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseBUnifiedShellAndDashboard.test.ts) (19 tes baru)
1. **Behavioral truth table `shouldShowMobileBottomNav(pathname, isImmersive)` (5 tes):**
   - `true` (default & eksplisit `false`) pada `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile`, `/faq`.
   - `false` (default & eksplisit `false`) pada `/chatbot`, `/chatbot/abc-123`, UUID session, `/profile/skin`, `/profile/billing`, `/checkout`, `/checkout/ref`, `/checkout/INV-2026-001`, `/payment-success`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`.
   - `false` untuk seluruh 21 rute uji saat `isImmersive = true` (termasuk `/face-scan` & `/ingredient-scan` saat scanning).
   - Boundary prefix: `/chatbot/` (`false`) vs `/chatbot-info` (`true`), `/profile` (`true`) vs `/profile/skin` & `/profile/billing` (`false`).
   - Wiring `isImmersive` terverifikasi di `ConsumerBottomNav.tsx`, `ConsumerShell.tsx`, `ChatbotPage.tsx` (`true`), `FaceScanPage.tsx` & `IngredientScanPage.tsx` (`flow.stage === 'scanning'`).
2. **Unified ConsumerShell & cleanup 14 file legacy (3 tes):**
   - Semua 17 rute konsumen + 2 alias param terbungkus `<ConsumerShell />`, `<ChatbotPage />` tepat 2 deklarasi & keduanya di dalam `shellBlock`.
   - 14 file legacy (`AppLayout.tsx`, `AppTopbar.tsx`, `ChatWorkspaceLayout.tsx`, `ChatWorkspaceSidebar.tsx`, `ChatWorkspaceTopbar.tsx`, `DashboardDesktopHero.tsx`, `DashboardMobileHero.tsx`, `DailyMissionsCard.tsx`, `CircadianCoachCard.tsx`, `ServiceMenuSheet.tsx`, `SkinTrendCard.tsx`, `SkinComparisonCard.tsx`, `DashboardBanners.tsx`, `chat-shell.css`) terbukti tidak ada di disk dan 0 referensi aktif di `src/`; `shell.css` tetap ada.
   - Single `<h1>` hanya di `/chatbot` (`<span>` di rute lain), split context + perbandingan properti di `setSlot`, dan 0 transisi `visibility` pada `consumer-shell.css`.
3. **Kontrak `/dashboard` ramping & paritas `useDashboardData.ts` (3 tes):**
   - 0 banner APK (`Unduh APK`/`Capacitor`/`readDismissedAppBanner`/`writeDismissedAppBanner`), 0 bubble cuaca palsu (`getEnvironmentalWeather`/`cuaca`/`UV Index`), 0 `ServiceMenuSheet`, 0 `"Formula Aman"` (Invarian 13). `getEnvironmentalWeather` di `dashboardHelpers.ts` tetap `@deprecated` untuk kompatibilitas tes.
   - Kontrak 1:1 `useDashboardData.ts` (`AGENTS.md §5.2`) utuh (`skin_assessment`, `scan_counts`, `recent_scans`, `missions`, `product_summary`, `face_trend`, `type: 'face' | 'ingredient'`, tanpa `scan_type:`).
   - `DashboardAnalyticsCard` memakai `<Tabs variant="segmented" fullWidth />`, `uniquePointCount >= 3` + copy non-mutating `[...(data?.face_trend ?? [])].reverse()` (Invarian 9), `evaluateComparisonSummary` + `faceTrend.length >= 2` + disclaimer non-diagnostik (Invarian 14); `DashboardProductCard` memakai `"Formula Sesuai"`; `DashboardRoutineStrip` membatasi `missions.slice(0, 3)`.
4. **Pengunci Fix P1/P2 & migrasi primitif Fase A (4 tes):**
   - `ChatbotPage.tsx` membungkus satu-satunya `scrollIntoView` di dalam `if (chat.messages.length > 0 || isSending || Boolean(stream.streamingText))`.
   - `FaceUploadStage.tsx` bebas `"tanpa menyimpan foto mentah di server"` dan menjelaskan penyimpanan terenkripsi + penghapusan di Pusat Privasi; `FaceUploadStage.tsx` & `IngredientUploadStage.tsx` bebas `"Analisa Sekarang"` dan memakai `"Analisis Sekarang"`.
   - `NotificationsPage.tsx` & `CoinConfirmModal.tsx` bebas `<div role="button">` / `<div onClick>` dan memakai native `<button type="button">`.
   - `ChatMemoryModal.tsx` (`<Modal size="lg">`), `CoinConfirmModal.tsx` (`<Modal size="sm">`), `PrivacyConfirmSheets.tsx` (3 `<ConfirmDialog>`, `variant="danger"|"warning"`, `cleanInput.length > 0 && cleanInput === target.expected`, `disabled={!isConfirmationValid}` pada `Pemusnahan Akun Permanen`), `ScanHistoryFilterBar.tsx` (`<Tabs variant="segmented" fullWidth>`), dan `ChatConfirmSheet.tsx` (`<BottomSheet expandable={false} footer={...}>`).
5. **Anti-regression (4 tes):**
   - 13 file baru Fase B `<= 300L`, `0` `any`, `0` `#hex`/`rgba()`, `0` `dangerouslySetInnerHTML`, `0` inline style statis (hanya tepat 1 dynamic bar height `style={{ height: \`${scoreVal}%\` }}` di `DashboardAnalyticsCard.tsx`), dan Invarian 19 bersih pada 17 file cakupan (`PHASE_B_INV19_SCOPE`).
   - `consumer-shell.css` & `dashboard.css`: `0` `#hex`/`rgba()` dan memiliki `@media (prefers-reduced-motion: reduce)`.
   - `0` `transition: all` di seluruh `src/styles/cluv/`, `src/styles/scan-modals.css`, dan `src/index.css`.
   - `0` raw `import { motion }` dan `0` `layoutId=` di seluruh `src/**/*.{ts,tsx}`.

---

## 3. Bukti Eksekusi Verifikasi Penuh

| Perintah | Hasil | Exit Code |
|---|---|---|
| `npm test` (`vitest run`) | `Test Files 18 passed (18)` · `Tests 161 passed (161)` (`6.96s`) | `0` |
| `npm run lint` (`oxlint`) | `Found 0 warnings and 0 errors.` (`416 files with 104 rules`, `90ms`) | `0` |
| `npm run build` (`tsc -b && vite build`) | `2749 modules transformed` · `built in 2.42s` · `precache 111 entries (2342.82 KiB)` | `0` |
| `npm run build:app` | `2584 modules transformed` · `built in 1.80s` · `precache 65 entries (1723.58 KiB)` | `0` |
| `npm run build:admin` | `2595 modules transformed` · `built in 2.05s` | `0` |

*Catatan disiplin anti-gaming:* saat eksekusi pertama suite baru, 3 asersi gagal karena regex tes sendiri (bukan bug produksi): `ConsumerSubRouter.tsx` merender `<ChatbotPage />` 2× (untuk `chatbot` & `chatbot/:sessionId`), `style={{ height: \`${scoreVal}%\` }}` memiliki nested `}`, dan `useConsumerShellState.ts` memakai helper `focusEl()`. Ketiganya diperketat sesuai kontrak riil (bukan dilonggarkan) serta komentar header `consumer-shell.css` di-strip sebelum regex warna.

---

## 4. Temuan Minor & Batas Verifikasi
- **Komentar usang non-eksekusi (prioritas rendah, tidak memblokir):** 3 komentar masih menyebut nama shell lama (lolos uji kode aktif, dapat dirapikan pada sesi pemeliharaan berikutnya):
  - [`src/components/layout/appLayoutNav.ts:2`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts#L2) (`AppLayout`)
  - [`src/components/ui/BottomSheet.tsx:4`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/BottomSheet.tsx#L4) (`ChatWorkspaceSidebar`, `ChatWorkspaceLayout`)
  - [`src/index.css:124`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L124) (`AppLayout`)
- **Belum terverifikasi di lingkungan Node Vitest ini:** interaksi DOM/browser nyata (fokus trap Tab di mobile drawer, animasi buka/tutup drawer & Escape LIFO, scroll Welcome Hero pada viewport `390px`, tampilan desktop `1280px+`, serta E2E auth/API) — menjadi cakupan audit browser `role-inspektur` sesuai tiket handoff `2026-12-20-asisten-to-inspektur-phase-b-unified-shell-dashboard.md`.
- **Kepatuhan batas wewenang:** `src/`, `supabase/`, `package.json`, `index.html`, dan `.agents/` **tidak disentuh**. Tidak ada `git commit` / `git push` atau pembacaan `supabase/.env.local`.

---

## 5. Log Penyimpangan
- Tidak ada penyimpangan.
