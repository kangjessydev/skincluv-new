# Handoff: role-asisten → role-frontend (phase-a-primitives-motion)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah user menyetujui blueprint UI/UX terpadu dan dikunci di **ADR 003** (`docs/decisions.md`), diperlukan eksekusi **Fase A (Design System Foundations, Motion Engine, Reusable UI Primitives, CSS/Font Hygiene, & Dev Preview-First Showcase)** agar seluruh halaman User (Fase B) dan Admin (Fase C) dapat memanggil ulang 1 set primitif terpusat dengan animasi masuk/keluar GPU-only yang konsisten dan mulus di mobile web 4G.

## Bukti
- `docs/decisions.md` (ADR 003)
- `docs/reports/2026-12-20-research-uiux-motion-admin-benchmark.md`
- `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md`
- `docs/reports/2026-12-20-inspektur-live-visual-ux-audit-all-pages.md`
- Konflik font aktual: `index.html:37`, `src/index.css:12-13,140-142`, `src/styles/cluv/tokens.css:61-63`.
- Specificity bug `/scan-history`: `src/styles/cluv/components/buttons.css:53` (`.cluv-btn:not(.is-sm):not(.sm):not(.is-lg):not(.lg)`) mengalahkan `.cluv-btn.cluv-filter-icon-btn` di `cards.css:3927`.
- `transition: all` tersebar di `src/styles/cluv/` & `src/index.css`; `modals.css:135` menganimasikan `height`/`max-height`; `animations.css:73` durasi `.cluv-animate-fade` `0.65s`.

## Tindakan yang disarankan
Kerjakan secara bertahap (verifikasi `npm run lint` & `npx tsc -b` antar batch):
1. **Batch A0 — Install 5 Paket & Root Motion Provider:**
   - Jalankan `npm install --no-audit --no-fund motion @radix-ui/react-dialog @radix-ui/react-alert-dialog @radix-ui/react-tabs @radix-ui/react-dropdown-menu` (JANGAN pakai `--force`; bila ada konflik peerDep React 19, hentikan & laporkan!).
   - Buat `src/lib/motionFeatures.ts` (`<= 80L`): ekspor `domAnimation` dari `'motion/react'` + konstanta easing & preset transisi GPU (`CLUV_EASE_OUT`, `CLUV_EASE_IN`, `MODAL_MOTION`, `SHEET_MOTION`, `OVERLAY_MOTION`, `TOAST_MOTION`, `DROPDOWN_MOTION`). DILARANG mengimpor `domMax` atau `motion` penuh.
   - Bungkus `<App />` di `src/main.tsx` dengan `<MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>...</LazyMotion></MotionConfig>`.
2. **Batch A1 — Tokens Motion, Konflik Font, Specificity Bug & Purge `transition: all`:**
   - `index.html`: `<meta name="theme-color" content="#1f9d97" />` + Google Fonts `<link>` hanya memuat `Nunito` & `Inter` (hapus `Fraunces` dan `Plus Jakarta Sans`).
   - `src/index.css`: alias `--font-display` & `--font-body` ke `var(--cluv-current-font, var(--cluv-font-app))`; hapus aturan blanket `p, span, div, input, button, select, textarea, .font-body { font-family: var(--font-body); }`; ganti ke `h1..h6 { font-family: inherit; ... }` dan `button, input, select, textarea { font-family: inherit; }` agar `.cluv-surface-app` = `Nunito` dan `.cluv-surface-admin` = `Inter`. Ganti `a { transition: all 0.15s ease; }` ke properti eksplisit berbasis token.
   - `src/styles/cluv/tokens.css`: tambah `--cluv-duration-instant: 100ms`, `--cluv-duration-exit: 150ms`, `--cluv-duration-fast: 160ms`, `--cluv-duration-normal: 220ms`, `--cluv-duration-page: 260ms`, `--cluv-ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--cluv-ease-in: cubic-bezier(0.7, 0, 0.84, 0)`, `--cluv-ease-spring-soft: cubic-bezier(0.22, 1, 0.36, 1)`.
   - `src/styles/cluv/animations.css`: `.cluv-animate-fade` → `var(--cluv-duration-normal, 220ms)` dengan `translateY(8px)`; `.cluv-stagger-1..6` → `30ms..180ms`; guard global `@media (prefers-reduced-motion: reduce)` untuk `*, *::before, *::after`.
   - `src/styles/cluv/components/buttons.css`: ubah `.cluv-btn:not(.is-sm):not(.sm):not(.is-lg):not(.lg)` menjadi `.cluv-btn:where(:not(.is-sm):not(.sm):not(.is-lg):not(.lg))` (memperbaiki bug `/scan-history`), tambah `:active` `scale(0.97)` + `:focus-visible` outline `2px solid var(--cluv-teal); outline-offset: 2px`, hapus `transition: all`.
   - `src/styles/cluv/components/modals.css`: hapus animasi `height`/`max-height` di `.cluv-sheet-panel` (`will-change: transform`), tambah `overscroll-behavior: contain` pada `.cluv-sheet-body` & `.cluv-modal-body`, ukuran tombol tutup `.cluv-modal-close` & `.cluv-sheet-close` minimal `44×44px`, batasi `backdrop-filter: blur(8px)` hanya pada `@media (min-width: 769px)`, hapus `transition: all`.
   - Buat `src/styles/cluv/components/primitives.css` (impor di `src/styles/cluv/index.css`) dengan **100% pure `var(--cluv-*)` tokens (`0` `#hex`, `0` `rgba()`, `0` `transition: all`)** untuk `PageHeader`, `Tabs` (indikator `.cluv-tabs-indicator` GPU `transform`), `DropdownMenu`, `DataTable`, `ConfirmDialog`.
   - Hapus SELURUH sisa `transition: all` di `src/styles/cluv/` (termasuk `alerts.css`, `tabs.css`, `forms.css`, `tiles.css`, `checklist.css`, `chat.css`, `layout.css`, `docs.css`, `cards.css` [surgical replace saja!], `app/shell.css`, `app/dashboard.css`) & `src/index.css` hingga `grep -rn "transition: all" src/styles/cluv/ src/index.css` = **0 hasil**.
3. **Batch A2 — Overlay Back-Stack & Upgrade Atom Eksisting:**
   - `src/utils/overlayBackStack.ts` (`<= 120L`, pure & testable Node): LIFO stack controller menerima adapter history/event (default `window`), `history.pushState({ ...currentState, cluvOverlayId: id }, '', href)`, tutup hanya lapisan paling atas saat `popstate`, `history.back()` tepat 1× saat tutup manual bila top state cocok, **tidak** memanggil `history.back()` bila tutup akibat perubahan rute (`pathname`/`search`).
   - `src/hooks/useOverlayBackClose.ts` (`<= 60L`): thin React hook pembungkus `overlayBackStack.ts` memakai `useLocation()`.
   - `src/components/ui/Button.tsx` (`<= 180L`): tambah `'danger-outline'` ke `ButtonVariant`.
   - `src/components/ui/Card.tsx` (`<= 65L`): migrasikan ke `.cluv-card` (`.is-tinted`, `.is-flat`, `.is-sm`/`.is-md`/`.is-lg`, `.is-interactive`), hapus ketergantungan `.skincluv-card`.
   - `src/components/ui/BottomSheet.tsx` (`<= 240L`): basis `@radix-ui/react-dialog` (`Dialog.Root` + `Dialog.Portal forceMount` + `Dialog.Overlay` + `Dialog.Content`) + `import * as m from 'motion/react-m'` (`AnimatePresence` + `m.div` GPU enter/exit) + `useOverlayBackClose`. **WAJIB** mempertahankan backward-compatibility `BottomSheetProps` + class `.cluv-sheet-overlay` & `.cluv-sheet-panel` saat terbuka (dipakai `ChatWorkspaceSidebar` & `useChatbotSession`), plus 3-zona (header drag + title/subtitle + tombol `×` `44×44px`, body `overscroll-behavior: contain`, footer CTA sticky `safe-area-inset-bottom`).
   - `src/components/ui/Toast.tsx` (`<= 140L`): `AnimatePresence` + `m.div` GPU enter/exit mempertahankan 100% `ToastProps`.
4. **Batch A3 — 7 Primitif Reusable Baru (`src/components/ui/`) + Barrel Export:**
   - Semua file **WAJIB `<= 300L`**, **`0` `any`**, **`0` `#hex`/`rgba()`**, **`0` inline layout/theming `style={{}}`**, selalu `import * as m from 'motion/react-m'`, **0 `layoutId`**:
     1. `Modal.tsx` (`<= 170L`)
     2. `ConfirmDialog.tsx` (`<= 190L`)
     3. `Tabs.tsx` (`<= 170L`, indikator geser GPU CSS `transform: translateX(...) scaleX(...)` via `useLayoutEffect` + `ResizeObserver`)
     4. `DropdownMenu.tsx` (`<= 170L`)
     5. `PageHeader.tsx` (`<= 100L`)
     6. `Field.tsx` (`<= 110L`) + `FormInputs.tsx` (`<= 180L`: `Input`, `Select`, `Textarea`)
     7. `DataTable.tsx` (`<= 210L`, generik `<T>`, `mobileCardRender`)
     8. Update `src/components/ui/index.ts` (ekspor seluruh atom & primitif baru + `CoinConfirmModal`, `LoadingScreen`, `PageLoader`, `ErrorBoundary`).
5. **Batch A4 — Dev Preview-First Showcase & Docs:**
   - Buat `src/components/design-system/PrimitivesShowcaseSection.tsx` (`<= 260L`, hanya di-import dev-only dari `DesignSystemPage.tsx`).
   - Tambahkan `{ id: 'primitives-v2', title: 'Primitif & Motion (Fase A)', group: 'Components' }` di `src/pages/DesignSystemPage.tsx`.
   - Perbarui `CHANGELOG.md` (`[Unreleased]`) & `docs/project-map.md`.
   - Catat hasil exact gzip `npm run build`, `npm run build:app`, `npm run build:admin` di `docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md` dan tutup handoff ini (`Status: done`).

## Di luar cakupan
- DILARANG mengubah `AppLayout.tsx`, `ChatWorkspaceLayout.tsx`, `DashboardPage.tsx`, `ConsumerSubRouter.tsx`, `AdminSubRouter.tsx`, `adminNavConfig.ts`, atau halaman Admin/Konsumen selain penambahan entry showcase di `DesignSystemPage.tsx` (dev-only).
- DILARANG menyentuh `supabase/`, `tests/`, atau item komersial Hold Fase P2.
- DILARANG memecah `cards.css` (hanya surgical replace `transition: all`).
- DILARANG menjalankan `git commit` / `git push` atau membaca `supabase/.env.local`.

## Kriteria selesai
- 5 paket terpasang bersih tanpa `--force` dan tanpa konflik peerDep React 19.
- `grep -rn "transition: all" src/styles/cluv/ src/index.css` = `0` hasil.
- Seluruh file baru/edit `src/` (kecuali `DesignSystemPage.tsx`) `<= 300L`, `0` `any`, `0` `#hex`/`rgba()` baru, `0` raw `import { motion }`, `0` `layoutId`.
- `npm run lint`, `npm run build`, `npm run build:app`, `npm run build:admin`, dan `npm test` (existing suite) exit `0`.
- Laporan `docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md` terisi exact gzip sizes & handoff ini `Status: done`.

## Disetujui user
ya (jawaban user: #5 `boleh` + `Continue where you left off`)
