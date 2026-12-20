# Handoff: role-asisten → role-frontend (phase-b-unified-shell-dashboard)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [2026-12-20-frontend-phase-b-unified-shell-dashboard.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah **Fase A** (primitif `@/components/ui`, motion hybrid GPU-only, `overlayBackStack`, font `Nunito`/`Inter`, dan purge `transition: all`) dikunci di commit `e7986d0` dan **ADR 003** (`docs/decisions.md`), diperlukan eksekusi **Fase B**: menyatukan seluruh 17 rute konsumen terautentikasi ke **1 Mobile-First Unified Consumer Shell (`ConsumerShell`)**, merampingkan `/dashboard` menjadi *Ringkasan Kulit* tenang & fokus, menutup bug P1/P2 konsumen hasil audit live (`scrollIntoView` mobile `/chatbot`, kontradiksi klaim UU PDP `FaceUploadStage.tsx`, ejaan *"Analisis Sekarang"*, `<div role="button">` di `NotificationsPage`/`CoinConfirmModal`), dan memigrasikan modal/sheet/tab/header konsumen ke primitif Fase A.

## Bukti
- `docs/decisions.md` (ADR 003 — Mobile-First Bottom Nav dipertahankan di layar jelajah/alat utama, disembunyikan hanya di `/chatbot`, subpages, dan HUD scanning imersif).
- `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md` (Pilar 1 & Pilar 2).
- `docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md` (`ChatbotPage.tsx:66-68` hero clipping mobile, `FaceUploadStage.tsx:202` klaim UU PDP kontradiktif, `"Analisa Sekarang"` di `FaceUploadStage.tsx:155` & `IngredientUploadStage.tsx:158`).
- `src/routes/ConsumerSubRouter.tsx`: `/chatbot` terpisah dari `<AppLayout />`.
- `src/pages/app/DashboardPage.tsx` & `src/components/dashboard/*`: banner APK beku, bubble cuaca palsu, 8-ikon grid super-app.

## Tindakan yang disarankan
Kerjakan berurutan dalam 4 batch (jalankan `npm run lint` & `npx tsc -b` di akhir setiap batch):
1. **Batch B1 — 1 Unified Mobile-First Consumer Shell (`ConsumerShell`):**
   - Buat `src/components/layout/consumerShellContext.tsx` (`<= 160L`), `OfflineStatusBanner.tsx` (`<= 45L`), `ConsumerBottomNav.tsx` (`<= 70L`), `ConsumerSidebar.tsx` (`<= 275L`), `ConsumerTopbar.tsx` (`<= 150L`), `ConsumerShell.tsx` (`<= 210L`), dan `src/styles/cluv/app/consumer-shell.css` (impor di `src/styles/cluv/index.css`; pure `var(--cluv-*)`, `0` `#hex`/`rgba()`, `0` `transition: all`).
   - **Desktop (`> 1024px`):** sidebar kiri persisten collapsible **`264px`** (riwayat chat + `+ Chat Baru` + Alat Kulit + footer akun `<DropdownMenu side="top" />` memuat `Profil Saya`, `Notifikasi` + unread badge, `Riwayat Tagihan`, `Pusat Privasi UU PDP`, `Bantuan & FAQ`, `<AdminPortalLink>` bila staf, separator, `Keluar Akun`) + topbar tunggal **`56px`**. Perbaiki timing focus handoff saat expand sidebar agar `collapseButtonRef.current?.focus()` selalu berhasil (mis. `visibility` langsung saat open atau fallback `setTimeout(220)`).
   - **Mobile (`<= 1024px`):** topbar tunggal **`56px`** + off-canvas drawer (`role="dialog"`, `aria-modal="true"`, `inert`, focus trap, `useOverlayBackClose`, Escape guarded `.cluv-sheet-overlay`) + **`ConsumerBottomNav` 5-tab ramah jempol** (`mobileBottomNavItems`) yang **TAMPIL** di layar jelajah/alat utama (`/dashboard`, `/face-scan` non-scanning, `/ingredient-scan` non-scanning, `/scan-history`, `/missions`, `/paket`, `/profile`, `/faq`) dan **otomatis tersembunyi HANYA di** `/chatbot` & `/chatbot/:sessionId`, `isSubpagePath(pathname)`, dan `topbarSlot.isImmersive === true`.
   - Satukan **seluruh 17 rute konsumen terautentikasi** di `src/routes/ConsumerSubRouter.tsx` ke dalam `<ConsumerShell />`.
   - Sambungkan `useChatbotSession.ts` & `ChatbotPage.tsx` ke `useConsumerShell()` (single-source session list, tanpa double-fetch) & `useConsumerShellSlot` (`title`, `rightActions`, `banner`, `isImmersive: true`).
   - Pastikan helper `shouldShowMobileBottomNav(pathname: string, isImmersive?: boolean): boolean` diekspor agar mudah diuji unit secara langsung oleh `role-tester`!
2. **Batch B2 — Rombakan `/dashboard` (*Ringkasan Kulit*):**
   - **JANGAN ubah** kontrak RPC `src/hooks/useDashboardData.ts` (`AGENTS.md §5.2`) & pertahankan export `getEnvironmentalWeather` (beri `@deprecated`) di `src/utils/dashboardHelpers.ts` agar `tests/dashboardMcid.test.ts` tetap hijau.
   - Hapus banner APK beku (`DashboardBanners.tsx`), bubble cuaca palsu, & 8-ikon grid super-app (`ServiceMenuSheet`).
   - Buat `DashboardSkinHero.tsx` (`<= 190L`), `DashboardAnalyticsCard.tsx` (`<= 220L`, `<Tabs variant="segmented" />`: `Grafik Tren` Invarian 9 & `Komparasi MCID` Invarian 14), `DashboardProductCard.tsx` (`<= 120L`), `DashboardRoutineStrip.tsx` (`<= 110L`), dan rampingkan `DashboardPage.tsx` (`<= 140L`) + `src/styles/cluv/app/dashboard.css` (pure `var(--cluv-*)`, `0` `#hex`/`rgba()`, `0` `transition: all`).
3. **Batch B3 — Fix Bug P1/P2 Konsumen & Adopsi Primitif Fase A:**
   - `ChatbotPage.tsx`: panggil `scrollIntoView` HANYA bila `chat.messages.length > 0 || isSending || Boolean(stream.streamingText)` + rampingkan padding `.cluv-chat-welcome`/`.cluv-chat-quick-grid` di `<= 640px` (`chat.css`) agar `"Halo, Pengguna!"` tidak terpotong topbar `56px`.
   - `FaceUploadStage.tsx`: perbaiki klaim UU PDP (`tanpa menyimpan foto mentah di server` → pernyataan akurat privat/terenkripsi & dapat dihapus di Pusat Privasi) + `"Analisa Sekarang"` → `"Analisis Sekarang"` di `FaceUploadStage.tsx` & `IngredientUploadStage.tsx`.
   - Migrasikan `CoinConfirmModal.tsx` → `<Modal />` + `<button type="button">`, `ChatMemoryModal.tsx` → `<Modal size="lg" />` (hapus manual Escape di `useChatbotSession.ts`), `ChatConfirmSheet.tsx` → `<BottomSheet footer={...} />`, `PrivacyConfirmSheets.tsx` → `<ConfirmDialog variant="danger" />` (baca `PrivacyCenterPage.tsx` dulu agar case-insensitive email match & controlled state `confirmationInput` tetap 100% aman!), `NotificationsPage.tsx` → `<button type="button">` + `<PageHeader />`, `ScanHistoryFilterBar.tsx` → `<Tabs variant="segmented" responsive />`.
   - Pasang `<PageHeader hideTitleOnMobile />` konsisten di halaman konsumen utama (`FaceScanPage`, `IngredientScanPage`, `ScanHistoryPage`, `MissionsPage`, `AppPricingPage`, `ProfilePage`, `ProfileSkinPage`, `ProfileBillingPage`, `PrivacyCenterPage`, `TransactionHistoryPage`, `CoinHistoryPage`, `CheckoutPage`, `AppFaqPage`) dan suntikkan `isImmersive: flow.stage === 'scanning'` di `FaceScanPage` & `IngredientScanPage`.
4. **Batch B4 — Cleanup Legacy & Sinkronisasi Docs:**
   - Hapus berkas legacy setelah 0 import terverifikasi (`AppLayout.tsx`, `AppTopbar.tsx`, `ChatWorkspaceLayout.tsx`, `ChatWorkspaceSidebar.tsx`, `ChatWorkspaceTopbar.tsx`, `DashboardDesktopHero.tsx`, `DashboardMobileHero.tsx`, `DailyMissionsCard.tsx`, `CircadianCoachCard.tsx`, `ServiceMenuSheet.tsx`, `SkinTrendCard.tsx`, `SkinComparisonCard.tsx`).
   - **JANGAN hapus `shell.css` mentah** bila `.cluv-credit-capsule`, `.cluv-notif-*`, atau `.cluv-mobile-bottom-bar*` masih dipakai; hapus `chat-shell.css` hanya jika 100% sudah dipindahkan ke `consumer-shell.css` & 0 referensi tersisa.
   - Update `CHANGELOG.md` (`[Unreleased]` wajib sub-bagian *Dihapus & Alasan*) & `docs/project-map.md`.
   - Jalankan `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` (semua exit `0`), tulis laporan `docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md` (termasuk exact gzip sizes & delta vs Fase A), dan tutup handoff ini (`Status: done`).

## Di luar cakupan
- DILARANG mengubah rute/halaman Admin (`src/pages/admin/`, `AdminSubRouter.tsx`, `adminNavConfig.ts` — itu Fase C).
- DILARANG menyentuh `supabase/`, `tests/`, kontrak RPC `useDashboardData.ts`, atau item komersial Hold Fase P2.
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- Seluruh 17 rute konsumen terautentikasi berada di bawah `<ConsumerShell />`, topbar `56px` & sidebar `264px` konsisten, `ConsumerBottomNav` hanya tampil sesuai aturan ADR 003.
- File baru/edit `.ts`/`.tsx` `<= 300L`, `0` `any`, `0` `#hex`/`rgba()` baru, `0` `transition: all` di `src/styles/cluv/`, `0` raw `import { motion }` / `layoutId`, Invarian 1–23 terjaga.
- `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` exit `0`.
- Laporan `docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md` selesai & handoff ini `Status: done`.

## Disetujui user
ya (perintah `/role-asisten lanjut fase B`)
