# Handoff: role-asisten → role-tester (phase-b-unified-shell-dashboard)

- **Dari:** role-asisten   **Untuk:** role-tester
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** `docs/reports/2026-12-20-tester-phase-b-unified-shell-dashboard.md`
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah `role-frontend` menyelesaikan **Fase B** (Mobile-First Unified `ConsumerShell`, rombakan `/dashboard`, perbaikan bug P1/P2 konsumen, dan adopsi primitif Fase A), diperlukan pembaruan kontrak tes lama + pembuatan suite uji perilaku/kontrak baru yang falsifiable sebelum audit live browser.

## Bukti
- Handoff pembangun: `docs/handoff/2026-12-20-asisten-to-frontend-phase-b-unified-shell-dashboard.md`
- Laporan pembangun: `docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md` (menunggu selesai)
- Tes eksisting yang merujuk shell lama: `tests/skinsistantFirstAndCleanRoom.test.ts` (merujuk `AppLayout`, `AppTopbar`, `ChatWorkspaceLayout`, `ChatWorkspaceSidebar`, `ChatWorkspaceTopbar`).
- `tests/dashboardMcid.test.ts` (mengimpor `getEnvironmentalWeather` — wajib tetap hijau).

## Tindakan yang disarankan
1. Perbarui `tests/skinsistantFirstAndCleanRoom.test.ts` agar mengunci kontrak **Mobile-First Unified `ConsumerShell`**:
   - Seluruh 17 rute konsumen terautentikasi (termasuk `chatbot` & `chatbot/:sessionId`) dibungkus `<ConsumerShell />`.
   - Berkas legacy terhapus & 0 stale refs di `src/`.
   - Komponen shell baru (`ConsumerShell`, `ConsumerSidebar`, `ConsumerTopbar`, `ConsumerBottomNav`, `OfflineStatusBanner`, `consumerShellContext`) memenuhi `<= 300L`, `0` `any`, `0` `#hex`/`rgba()`, `0` `<div onClick>`, Invarian 19.
2. Buat `tests/phaseBUnifiedShellAndDashboard.test.ts` mencakup:
   - **Behavioral unit tests `shouldShowMobileBottomNav`:** `true` untuk `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile`, `/faq`; `false` untuk `/chatbot`, `/chatbot/abc-123`, `/profile/skin`, `/profile/billing`, `/checkout`, `/payment-success`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, dan saat `isImmersive = true`.
   - **Kontrak `/dashboard` ramping:** 0 banner APK (`Unduh APK`/`Capacitor`), 0 bubble cuaca palsu, 0 `ServiceMenuSheet`, kontrak `useDashboardData.ts` 1:1 utuh, `DashboardAnalyticsCard` memakai `<Tabs>` + Invarian 9 (`is_repeat` / `>= 3`) & Invarian 14 (MCID).
   - **Pengunci Fix P1/P2 Konsumen:** `ChatbotPage.tsx` membatasi `scrollIntoView` saat pesan kosong; `FaceUploadStage.tsx` bebas `"tanpa menyimpan foto mentah di server"`; `0` `"Analisa Sekarang"` di upload stages; `0` `<div role="button">` di `NotificationsPage.tsx` & `CoinConfirmModal.tsx`; `ChatMemoryModal.tsx` memakai `<Modal>`; `PrivacyConfirmSheets.tsx` memakai `<ConfirmDialog>`; `ScanHistoryFilterBar.tsx` memakai `<Tabs>`.
   - **Anti-regression CSS/motion:** `0` `transition: all` di `src/styles/cluv/` & `src/index.css`, `0` `#hex`/`rgba()` di `consumer-shell.css` & `dashboard.css` baru (atau minimal 0 di blok yang ditulis), `0` raw `import { motion }` / `layoutId` di `src/`.
3. Jalankan `npm test`, `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` (semua exit `0`). Tulis laporan `docs/reports/2026-12-20-tester-phase-b-unified-shell-dashboard.md` dan tutup handoff ini (`Status: done`).

## Di luar cakupan
- DILARANG mengubah kode produksi (`src/`, `supabase/`, `package.json`, `index.html`, `.agents/`).
- DILARANG melemahkan assertion pada tes eksisting (kecuali memperbarui ekspektasi shell lama yang memang resmi diganti di ADR 003).
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- `npm test`, `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` semua exit `0`.
- Laporan `docs/reports/2026-12-20-tester-phase-b-unified-shell-dashboard.md` tersedia & handoff ini `Status: done`.

## Disetujui user
ya (Clean-Room Trust Boundary wajib untuk Fase B)
