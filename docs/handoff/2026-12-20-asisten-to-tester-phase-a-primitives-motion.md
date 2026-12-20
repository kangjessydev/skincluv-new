# Handoff: role-asisten → role-tester (phase-a-primitives-motion)

- **Dari:** role-asisten   **Untuk:** role-tester
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** `docs/reports/2026-12-20-tester-phase-a-primitives-motion.md`
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah `role-frontend` menyelesaikan implementasi **Fase A** (fondasi motion hybrid, 4 paket Radix + `motion@15.0.3`, `overlayBackStack.ts`, upgrade `BottomSheet`/`Toast`/`Card`/`Button`, 7 primitif reusable baru di `@/components/ui`, perbaikan font & specificity bug `buttons.css`, purge `transition: all`), diperlukan pengujian independen adversarial untuk mengunci seluruh invarian kontrak sebelum audit visual live.

## Bukti
- Handoff pembangun: `docs/handoff/2026-12-20-asisten-to-frontend-phase-a-primitives-motion.md`
- Laporan pembangun: `docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md` (menunggu selesai)
- Suite eksisting: `tests/*.test.ts` (115/115 PASS sebelum Fase A).

## Tindakan yang disarankan
1. Buat `tests/phaseAPrimitivesAndMotion.test.ts` dengan uji perilaku & statis yang kuat (anti-tautologis):
   - **Behavioral unit tests `src/utils/overlayBackStack.ts`:**
     - Push single overlay + simulasi `popstate` menutup overlay tepat 1×.
     - Nested LIFO stack (Modal di atas Drawer): `popstate` pertama hanya menutup Modal; `popstate` kedua baru menutup Drawer.
     - Manual close memanggil `history.back()` tepat 1× bila `history.state?.cluvOverlayId` cocok dengan overlay teratas.
     - Close akibat navigasi rute (`pathname`/`search` berubah) **tidak** memanggil `history.back()`.
     - Double-close bersifat idempoten (tidak double-pop).
   - **Motion & Bundle Invariant Guards:**
     - `src/main.tsx` memuat `<MotionConfig reducedMotion="user">` dan `<LazyMotion features={domAnimation} strict>`.
     - `0` raw `import { motion }` / `from 'motion/react'` di `src/` yang menarik `domMax` atau full `motion` (kecuali `domAnimation` di `src/lib/motionFeatures.ts`).
     - `0` `layoutId` di `src/`.
     - `0` `transition: all` di `src/styles/cluv/` & `src/index.css`.
     - `src/styles/cluv/animations.css` memuat guard global `prefers-reduced-motion` (`*, *::before, *::after`).
     - `src/styles/cluv/components/modals.css` tidak menganimasikan `height`/`max-height` dan memuat `overscroll-behavior: contain`.
   - **Primitives & Anti-Slop Guards:**
     - Seluruh primitif baru (`Modal`, `ConfirmDialog`, `Tabs`, `DropdownMenu`, `PageHeader`, `Field`, `Input`, `Select`, `Textarea`, `DataTable`) + `CoinConfirmModal`, `LoadingScreen`, `PageLoader`, `ErrorBoundary` diekspor di `src/components/ui/index.ts`.
     - Seluruh file primitif baru + `overlayBackStack.ts` + `useOverlayBackClose.ts` + `motionFeatures.ts` + `PrimitivesShowcaseSection.tsx` `<= 300L`, `0` `any`, `0` `#hex`/`rgba()` di TSX primitif & `primitives.css`.
     - `buttons.css` memakai `:where(:not(.is-sm):not(.sm):not(.is-lg):not(.lg))` dan `:active` `scale(0.97)`.
     - `index.html` memakai `theme-color` `#1f9d97` dan tidak lagi memuat `Fraunces` atau `Plus Jakarta Sans`.
     - `ConsumerSubRouter.tsx` tetap mengisolasi `DesignSystemPage` di `import.meta.env.DEV` dan `npm run build:app` / `build:admin` tidak membundel `PrimitivesShowcaseSection`.
     - `BottomSheet.tsx` tetap mempertahankan `.cluv-sheet-overlay` saat terbuka (kompatibilitas guard `ChatWorkspaceSidebar` & `useChatbotSession`).
2. Jalankan penuh: `npm test`, `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin`. Catat exact output & ukuran gzip chunk di laporan `docs/reports/2026-12-20-tester-phase-a-primitives-motion.md`.
3. Tutup handoff ini menjadi `Status: done` dan isi `Diselesaikan di:`.

## Di luar cakupan
- DILARANG mengubah kode produksi (`src/`, `supabase/`, `package.json`, `index.html`). Hanya boleh menulis file tes di `tests/` dan laporan di `docs/reports/`.
- DILARANG melemahkan assertion pada tes eksisting.
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- `tests/phaseAPrimitivesAndMotion.test.ts` aktif & seluruh tes (`npm test`), `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin` exit `0`.
- Laporan `docs/reports/2026-12-20-tester-phase-a-primitives-motion.md` tersedia & handoff ini `Status: done`.

## Disetujui user
ya (Clean-Room Trust Boundary wajib untuk Fase A)
