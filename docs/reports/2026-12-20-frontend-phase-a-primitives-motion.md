# Laporan `role-frontend`: Fase A — Design System Foundations, Motion Engine & Reusable UI Primitives

- **Tanggal:** 2026-12-20
- **Peran:** `role-frontend`
- **Handoff Diselesaikan:** [`docs/handoff/2026-12-20-asisten-to-frontend-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-frontend-phase-a-primitives-motion.md)
- **Acuan Keputusan:** `docs/decisions.md` (ADR 003)
- **Atribusi Standar Eksternal:**
  - *Vercel Web Interface Guidelines v1.0.0* & W3C WCAG 2.1 (semantik HTML, `:focus-visible`, `tabular-nums`, GPU-only motion, `prefers-reduced-motion`).
  - *Radix UI Primitives* (`@radix-ui/react-dialog@1.3.6`, `@radix-ui/react-alert-dialog@1.2.6`, `@radix-ui/react-tabs@1.2.6`, `@radix-ui/react-dropdown-menu@2.3.1`).
  - *Motion* (`motion@15.0.3`, mode `LazyMotion` + `domAnimation` + `strict` + `motion/react-m`).

---

## 1. Ringkasan Eksekusi (Batch A0 – A4)

### Batch A0 — Dependensi & Root Motion Provider
- Terpasang bersih tanpa `--force` dan tanpa konflik `peerDependencies` React 19 (`added 108 packages in 14s`):
  - `motion@^15.0.3`
  - `@radix-ui/react-dialog@^1.3.6`
  - `@radix-ui/react-alert-dialog@^1.2.6`
  - `@radix-ui/react-tabs@^1.2.6`
  - `@radix-ui/react-dropdown-menu@^2.3.1`
- Menambahkan [`src/lib/motionFeatures.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/motionFeatures.ts) (`46L`): ekspor `domAnimation`, `CLUV_EASE_OUT`, `CLUV_EASE_IN`, `CLUV_EASE_SPRING_SOFT`, `OVERLAY_MOTION`, `MODAL_MOTION`, `SHEET_MOTION`, `TOAST_MOTION`, `DROPDOWN_MOTION` (tanpa `domMax` atau `motion` penuh).
- Membungkus `<App />` di [`src/main.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/main.tsx) (`30L`) dengan `<MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>`.

### Batch A1 — Font Hygiene, Tokens Motion, Specificity Fix & Purge `transition: all`
- [`index.html`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/index.html): `<meta name="theme-color" content="#1f9d97" />`, Google Fonts kini hanya memuat `Nunito` & `Inter` (menghapus `Fraunces` dan `Plus Jakarta Sans`).
- [`src/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css): alias `--font-display` & `--font-body` ke `var(--cluv-current-font, var(--cluv-font-app))`, menghapus aturan blanket `p, span, div, input, button, select, textarea, .font-body`, mengganti heading & form controls ke `font-family: inherit`, dan mengganti `a { transition: all ... }` ke properti eksplisit berbasis token.
- [`src/styles/cluv/tokens.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/tokens.css): menambah token motion (`--cluv-duration-instant/exit/fast/normal/page`, `--cluv-ease-out/in/spring-soft`) dan token semantik pendukung (`--cluv-rose-dark`, `--cluv-overlay-scrim`, `--cluv-overlay-scrim-soft`, `--cluv-shadow-elevated`).
- [`src/styles/cluv/animations.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/animations.css): `cluvFadeInUp` → `translateY(8px)`, `.cluv-animate-fade` → `var(--cluv-duration-normal, 220ms)`, `.cluv-stagger-1..6` → `30ms..180ms`, serta guard global `@media (prefers-reduced-motion: reduce)` untuk `*, *::before, *::after`.
- [`src/styles/cluv/components/buttons.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/buttons.css): mengubah `.cluv-btn:not(...)` ke `.cluv-btn:where(:not(.is-sm):not(.sm):not(.is-lg):not(.lg))` (memperbaiki specificity bug `/scan-history` pada `.cluv-filter-icon-btn`), menambah `:active` `scale(0.97)` dan `:focus-visible` `2px solid var(--cluv-teal)`.
- [`src/styles/cluv/components/modals.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css): menghapus transisi `height`/`max-height` pada `.cluv-sheet-panel` (`will-change: transform`), menambah `overscroll-behavior: contain` di body modal/sheet, membesarkan `.cluv-modal-close` & `.cluv-sheet-close` ke `44×44px`, membatasi `backdrop-filter: blur(8px)` hanya `@media (min-width: 769px)`, dan meng-gate keyframe legacy ke `:not([data-motion="true"])`.
- [`src/styles/cluv/components/alerts.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/alerts.css): mengganti `transition: all` dan meng-gate animasi keyframe `.cluv-toast` ke `:not([data-motion="true"])`.
- Menambahkan [`src/styles/cluv/components/primitives.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/primitives.css) (diimpor di [`src/styles/cluv/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/index.css)): 100% pure `var(--cluv-*)` tokens (`0` `#hex`, `0` `rgba()`, `0` `transition: all`). Kelas `DropdownMenu` di-namespace sebagai `.cluv-menu-*` agar tidak bentrok dengan `.cluv-dropdown-item` legacy di `app/shell.css:717`.
- Surgical replace seluruh `transition: all` di `cards.css` (`17`), `chat.css` (`4`), `layout.css` (`4`), `docs.css` (`4`), `app/shell.css` (`10`), `app/dashboard.css` (`3`), `buttons.css` (`2`), `modals.css` (`2`), `alerts.css` (`2`), `checklist.css` (`2`), `tabs.css` (`1`), `forms.css` (`1`), `tiles.css` (`1`), dan `src/index.css` (`1`) — **0 hasil tersisa** (termasuk tidak memecah `cards.css`).

### Batch A2 — Overlay Back-Stack & Upgrade Atom Eksisting
- [`src/utils/overlayBackStack.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/overlayBackStack.ts) (`139L`, jauh di bawah batas keras `<= 300L`; +19L dari estimasi awal `<= 120L` untuk adapter browser & guard `pendingProgrammaticBacks`). Pure LIFO controller menerima adapter history/event, mendukung `popstate` menutup hanya lapisan teratas, memanggil `history.back()` tepat 1× saat tutup manual bila top state cocok, dan tidak memanggil `history.back()` bila tutup akibat perubahan rute (`pathname`/`search`).
- [`src/hooks/useOverlayBackClose.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useOverlayBackClose.ts) (`24L`).
- [`src/components/ui/Button.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Button.tsx) (`167L`): menambah `'danger-outline'` ke `ButtonVariant`.
- [`src/components/ui/Card.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Card.tsx) (`43L`): migrasi ke `.cluv-card` (`.is-tinted`, `.is-flat`, `.is-sm/.is-md/.is-lg`, `.is-interactive`), melepas `ui-components.css` & `.skincluv-card`.
- [`src/components/ui/BottomSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/BottomSheet.tsx) (`214L`): Radix Dialog + `AnimatePresence` + `m.div` GPU enter/exit + `useOverlayBackClose` + 3-zona (header tetap + close `44×44px`, body `overscroll-behavior: contain`, footer sticky `safe-area-inset-bottom`). Tetap mempertahankan backward-compatibility penuh `BottomSheetProps` serta class `.cluv-sheet-overlay` & `.cluv-sheet-panel`.
- [`src/components/ui/Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx) (`104L`): `AnimatePresence` + `m.div` (`data-motion="true"`) mempertahankan 100% `ToastProps`.

### Batch A3 — 7 Primitif Reusable Baru & Barrel Export
- [`src/components/ui/Modal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Modal.tsx) (`121L`)
- [`src/components/ui/ConfirmDialog.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ConfirmDialog.tsx) (`132L`)
- [`src/components/ui/Tabs.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Tabs.tsx) (`166L` — indikator geser GPU CSS `transform: translateX(...) scaleX(...)` via `useLayoutEffect` + `ResizeObserver`, `0` `layoutId`)
- [`src/components/ui/DropdownMenu.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/DropdownMenu.tsx) (`123L`)
- [`src/components/ui/PageHeader.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/PageHeader.tsx) (`60L`)
- [`src/components/ui/Field.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Field.tsx) (`61L`) & [`src/components/ui/FormInputs.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/FormInputs.tsx) (`115L`: `Input`, `Select`, `Textarea`)
- [`src/components/ui/DataTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/DataTable.tsx) (`223L` — generik `<T>`, `mobileCardRender`, `aria-sort`, keyboard row activation)
- [`src/components/ui/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/index.ts) (`38L` — ekspor seluruh atom & primitif + `CoinConfirmModal`, `LoadingScreen`, `PageLoader`, `ErrorBoundary`).

### Batch A4 — Dev Preview-First Showcase
- [`src/components/design-system/PrimitivesShowcaseSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/design-system/PrimitivesShowcaseSection.tsx) (`274L`, hanya diimpor dari `DesignSystemPage.tsx`).
- [`src/pages/DesignSystemPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/DesignSystemPage.tsx): menambah nav `{ id: 'primitives-v2', title: 'Primitif & Motion (Fase A)', group: 'Components' }` dan render `<PrimitivesShowcaseSection />`.

---

## 2. Bukti Verifikasi Build, Lint, Tes & Audit Statis

### A. Static Guards & Hygiene
- `grep -rn "transition: all" src/styles/cluv/ src/index.css` → **0 hasil** (`TRANSITION_ALL_ZERO`).
- `grep -rnE "#[0-9a-fA-F]{3,8}|rgba\(" src/styles/cluv/components/primitives.css` → **0 hasil** (`PRIMITIVES_ZERO_LITERAL_COLOR`).
- Seluruh file baru/edit `src/` (di luar `DesignSystemPage.tsx`): maks **`274L`** (`PrimitivesShowcaseSection.tsx`), seluruhnya `<= 300L`.
- `any`, `#hex`/`rgba(`, `domMax`, `layoutId`, raw `import { motion }` di seluruh file kode baru/edit: **0 kode** (hanya komentar larangan di `motionFeatures.ts:3` dan `Tabs.tsx:3`).
- `style={{` di `src/components/ui/` hanya untuk nilai runtime JS murni (`Tabs.tsx:111` `transform`, `Toast.tsx:94` `animationDuration`, `SkeletonLoader.tsx:31` eksisting).
- `npm run lint` (`oxlint`): **0 warnings, 0 errors** (414 file, 243ms).
- `npm test` (`vitest run`): **16/16 test files passed, 115/115 tests passed** (`6.91s`).

### B. Exact Gzip Bundle Sizes vs Baseline

#### `npm run build:app` (Surface Konsumen)
| Chunk / Metrik | Baseline | Setelah Fase A | Delta |
|---|---:|---:|---:|
| `index-*.js` | `29.75 kB` (`gzip: 10.47 kB`) | `115.50 kB` (`gzip: 42.08 kB`) | `+31.61 kB` gzip |
| `vendor-*.js` | `221.07 kB` (`gzip: 70.93 kB`) | `231.40 kB` (`gzip: 74.61 kB`) | `+3.68 kB` gzip |
| **Total initial (`index` + `vendor`)** | `81.40 kB` gzip | `116.69 kB` gzip | **`+35.29 kB` gzip** |
| `ui-*.js` | *(sebelumnya di dalam subrouter)* | `67.29 kB` (`gzip: 22.18 kB`) | chunk baru terpisah |
| `ConsumerSubRouter-*.js` | `124.05 kB` (`gzip: 32.15 kB`) | `115.55 kB` (`gzip: 29.80 kB`) | `-2.35 kB` gzip |
| `supabase-*.js` | — | `208.39 kB` (`gzip: 53.88 kB`) | — |
| `index-*.css` | — | `246.79 kB` (`gzip: 36.41 kB`) | — |
| PWA Precache | `65 entries (1521.55 KiB)` | `66 entries (1703.98 KiB)` | `+1 entry (+182.43 KiB)` |

#### `npm run build:admin` (Surface Admin)
| Chunk / Metrik | Baseline | Setelah Fase A | Delta |
|---|---:|---:|---:|
| `index-*.js` | `28.04 kB` (`gzip: 9.84 kB`) | `113.50 kB` (`gzip: 41.34 kB`) | `+31.50 kB` gzip |
| `vendor-*.js` | `220.98 kB` (`gzip: 70.92 kB`) | `220.98 kB` (`gzip: 70.92 kB`) | `0.00 kB` gzip |
| `ui-*.js` | `2.43 kB` (`gzip: 0.99 kB`) | `3.63 kB` (`gzip: 1.31 kB`) | `+0.32 kB` gzip |
| `AdminSubRouter-*.js` | — | `8.26 kB` (`gzip: 2.41 kB`) | `0` chunk konsumen |

#### `npm run build` (Default Dual Surface)
- `index-*.js`: `116.08 kB` (`gzip: 42.20 kB`)
- `vendor-*.js`: `231.40 kB` (`gzip: 74.62 kB`)
- `ui-*.js`: `67.29 kB` (`gzip: 22.17 kB`)
- `ConsumerSubRouter-*.js`: `112.26 kB` (`gzip: 28.36 kB`)
- `AdminSubRouter-*.js`: `8.26 kB` (`gzip: 2.41 kB`)
- `supabase-*.js`: `208.39 kB` (`gzip: 53.88 kB`)
- PWA Precache: `112 entries (2322.87 KiB)`

### Catatan Optimasi Bundle untuk Review Parent
- Inspeksi cepat `dist/assets/index-3H-W0X3b.js` menunjukkan `has radix: false`, `has framer: true`, `has projection: true`. Artinya kenaikan `+31.61 kB` gzip pada `index-*.js` murni berasal dari sinkronisasi statis `domAnimation` + `MotionConfig` + `LazyMotion` di `motion@15.0.3` (yang menarik beberapa helper `projection` dari `createDomVisualElement`).
- Delta initial entry (`index` + `vendor`) masih di bawah ambang `+45 kB` gzip (`+35.29 kB` gzip), dan `index-*.js` sendiri `42.08 kB` gzip.
- **Opsi lanjutan (opsional, belum diterapkan karena di luar scope):** memuat `domAnimation` secara asinkron (`features={() => import('@/lib/motionFeatures').then((m) => m.domAnimation)}`) dapat memindahkan `~31 kB` gzip keluar dari critical path FCP awal tanpa mengubah perilaku visual (cukup dibahas sebelum Fase B).

---

## 3. Batasan Verifikasi & Tindak Lanjut
- **Belum terverifikasi runtime visual di browser** (rendering aktual `Nunito` vs `Inter`, uji sentuh `BottomSheet`, `popstate` di Safari iOS/Android, animasi `Tabs` indicator & `DropdownMenu`): diteruskan ke verifikasi independen `role-tester` dan `role-inspektur` sesuai *Clean-Room Trust Boundary*.
- Tidak ada file terlarang (`AppLayout.tsx`, `ChatWorkspaceLayout.tsx`, `DashboardPage.tsx`, `ConsumerSubRouter.tsx`, `AdminSubRouter.tsx`, `adminNavConfig.ts`, `supabase/`, `tests/`, `vite.config.ts`) yang disentuh.

---

## 4. Batch A.1 Closure (Temuan Audit Clean-Room Fase A)

Menutup `1 P1` + `5 P2` + 1 polish komentar dari [`docs/reports/2026-12-20-inspektur-phase-a-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-inspektur-phase-a-audit.md) tanpa menyentuh file di luar allowlist Fase A:

- **`P1-01`** ([`ConfirmDialog.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ConfirmDialog.tsx), `169L`): menambah props `confirmTextMatch?: string` & `confirmInputLabel?: string`, merender `<Field>` + `<Input>` ber-`useId()`, mereset input saat `open`/`confirmTextMatch` berubah, serta mengunci tombol & guard `onClick` hingga `inputValue.trim() === confirmTextMatch.trim()`. Demo [`PrimitivesShowcaseSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/design-system/PrimitivesShowcaseSection.tsx) (`275L`) kini memakai `confirmTextMatch="HAPUS"`.
- **`P2-03`** ([`Field.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Field.tsx), `78L`): menyambungkan `aria-describedby` (`errorId ?? helpId`) & `aria-invalid` otomatis ke single React element child via `isValidElement` + `cloneElement` (tanpa `any`, tidak menimpa atribut eksplisit child).
- **`P2-01`** ([`overlayBackStack.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/overlayBackStack.ts), `140L`): memanggil `teardownIfIdle()` setelah `pendingProgrammaticBacks--` di `handlePopState` agar listener `popstate` langsung dilepas saat stack kosong.
- **`P2-06`** ([`primitives.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/primitives.css) → [`docs.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/docs.css)): memindahkan blok `.cluv-showcase-*` ke `docs.css` sehingga **0 byte** CSS dev-only masuk ke `dist/assets/index-*.css` produksi (`grep -l "cluv-showcase-" dist/assets/index-*.css` = `0` hasil).
- **`P2-09`** ([`modals.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/modals.css)): `.cluv-modal-header` diubah ke `align-items: flex-start; gap: 12px;` agar tombol tutup `×` tetap sejajar di atas untuk judul multi-baris.
- **`P2-10`** ([`Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx), `105L`): menggunakan `role="status"` untuk `'success'`/`'info'` dan `role="alert"` hanya untuk `'error'`/`'warning'`.
- **Polish Komentar** ([`src/index.css:3`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css)): diperbarui dari `Plus Jakarta Sans` ke `Nunito & Inter via Cluv Surface Cascade`.

### Bukti Verifikasi Batch A.1
- Static guards: `TRANSITION_ALL_ZERO`, `PRIMITIVES_NO_SHOWCASE`, `PRIMITIVES_ZERO_LITERAL_COLOR`, `ZERO_ANY`, `SHOWCASE_ZERO_IN_PROD_INDEX_CSS`, semua file `.ts`/`.tsx` `<= 275L`.
- `npm run lint` (`oxlint`): **0 warnings, 0 errors** (415 file).
- `npm test` (`vitest run`): **17/17 test files passed, 136/136 tests passed** (`6.31s`, termasuk `tests/phaseAPrimitivesAndMotion.test.ts`).
- `npm run build`, `npm run build:app`, `npm run build:admin`: **semua exit 0**.
- **Exact gzip `index-*.css` (pasca pindah `.cluv-showcase-*`):**
  - Sebelum Batch A.1: `246.79 kB` (`gzip: 36.41 kB`)
  - Sesudah Batch A.1: **`246.12 kB` (`gzip: 36.30 kB`)** (`-0.67 kB` raw / **`-0.11 kB` gzip**, di `build`, `build:app`, dan `build:admin`).
  - `build:app` PWA precache: `66 entries (1703.98 KiB → 1703.37 KiB)`.
  - `build:app` JS: `index-BQblmVm3.js` `115.50 kB (gzip: 42.08 kB)`, `vendor-C2l3X0Cv.js` `231.40 kB (gzip: 74.61 kB)`, `ui-BpsKi701.js` `67.34 kB (gzip: 22.20 kB)`, `ConsumerSubRouter-DYHioI23.js` `115.55 kB (gzip: 29.80 kB)`.
