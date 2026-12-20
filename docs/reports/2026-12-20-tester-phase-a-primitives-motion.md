# Laporan `role-tester`: Verifikasi Independen Fase A — Primitif UI, Motion Engine & Overlay Back-Stack

- **Tanggal:** 2026-12-20
- **Peran:** `role-tester` (Clean-Room Independent Verification)
- **Handoff Ditutup:** [`docs/handoff/2026-12-20-asisten-to-tester-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-phase-a-primitives-motion.md)
- **Laporan Pembangun Diuji:** [`docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md)
- **Berkas Tes Baru:** [`tests/phaseAPrimitivesAndMotion.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/phaseAPrimitivesAndMotion.test.ts) (`27` test cases; `21` awal + `6` regresi Batch A.1)
- **Mode:** Mode B — Adversarial & Falsifiability Audit (post-implementation independent verification)
- **Atribusi Standar Eksternal:**
  - ISTQB Test Design Techniques (Equivalence Partitioning, Boundary Value, State Transition).
  - Independent Oracle & Falsifiability Audit (Kent Beck TDD / `obra/superpowers@test-driven-development`).
  - *Vercel Web Interface Guidelines v1.0.0* & W3C WCAG 2.1 (reduced-motion, GPU-only transforms, touch target, specificity).

---

## 1. Ringkasan Hasil Eksekusi

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| **Lint (`oxlint`)** | `npm run lint` | **EXIT 0** — `0 warnings, 0 errors` (415 file, 107ms) |
| **Test Suite (`vitest run`)** | `npm test` | **EXIT 0** — **17/17 test files passed, 136/136 tests passed** (`6.10s`, termasuk `21/21` tes baru Fase A) |
| **Build Default (Dual Surface)** | `npm run build` | **EXIT 0** — `2750 modules`, `built in 2.11s`, `NO_CHUNK_LEAK`, `NO_SYMBOL_LEAK` |
| **Build App (Consumer Surface)** | `npm run build:app` | **EXIT 0** — `2585 modules`, `built in 2.50s`, `NO_CHUNK_LEAK`, `NO_SYMBOL_LEAK` |
| **Build Admin (Admin Surface)** | `npm run build:admin` | **EXIT 0** — `2595 modules`, `built in 2.72s`, `NO_CHUNK_LEAK`, `NO_SYMBOL_LEAK` |
| **Vitest + `dist/assets/` Guard** | `npx vitest run tests/phaseAPrimitivesAndMotion.test.ts` | **EXIT 0** — **21/21 passed** (`486ms`) pasca `build:admin` |

> **Catatan:** Pada lint pertama ditemukan 1 warning `eslint(no-useless-escape)` di `tests/phaseAPrimitivesAndMotion.test.ts:565` (`[^\{]` → `[^{]`). Sudah diperbaiki pada berkas tes sendiri, lalu `npm run lint` dan `npm test` dijalankan ulang hingga `0 warnings, 0 errors`. Tidak ada satu baris pun kode produksi diubah.

---

## 2. Cakupan Pengujian di `tests/phaseAPrimitivesAndMotion.test.ts`

### A. Behavioral Unit Tests — `src/utils/overlayBackStack.ts` (`9` tests)
Mengimpor langsung `createOverlayBackStack` dari `@/utils/overlayBackStack` dengan harness `History` + `EventTarget` Web API asli (tanpa mock logika yang sedang diuji):
1. **Single push & `popstate`**: menutup overlay tepat `1×`, mempertahankan state history awal (`{ userKey: 'keep-me', cluvOverlayId }`), `backCalls === 0`, listener `popstate` terlepas (`0`), Back kedua & unmount cleanup tidak memicu re-close.
2. **Nested LIFO stack (Modal di atas Drawer)**: `popstate` di state yang sama (`cluvOverlayId === top.id`) diabaikan; Back pertama hanya menutup Modal (`depth === 1`, `topId === drawerId`); Back kedua baru menutup Drawer (`depth === 0`, `activeListeners === 0`).
3. **Manual close (`async` & `sync` mode)**: memanggil `history.back()` tepat `1×` bila `history.state.cluvOverlayId` cocok dengan top; `popstate` programatik tersaring sehingga `onClose` tidak ikut terpanggil (`0×`) dan state kembali ke state awal.
4. **Nested manual close**: menutup Modal teratas secara manual saat Drawer terbuka di bawahnya memanggil `history.back()` tepat `1×` dan `popstate` programatik **tidak** menutup Drawer; Back berikutnya tetap menutup Drawer tepat `1×`.
5. **Route change (`pathname` & `search`)**: perubahan `/chatbot` → `/dashboard` maupun `/scan-history` → `/scan-history?tab=produk` **tidak** memanggil `history.back()` (`0×`), stack bersih (`0`), listener terlepas (`0`).
6. **Double-close & idempotent cleanup**: `unregister()` dipanggil `3×` berturut-turut hanya memanggil `history.back()` `1×`.
7. **Non-top overlay close**: menutup Drawer (bukan top) saat Modal masih terbuka tidak memanggil `history.back()`; Back berikutnya tetap menutup Modal tepat `1×` tanpa memanggil handler Drawer; Back tambahan di atas orphan entry tidak memicu efek samping.
8. **Non-object initial state & third-party `replaceState`**: state awal `null`, `'raw-string'`, `['arr']`, `42` tetap menghasilkan `{ cluvOverlayId }`; jika state ditimpa pihak ketiga, manual close melepas entry tanpa memanggil `history.back()`.
9. **Repeated manual open/close cycles (`10×`)**: tidak terjadi duplikasi/akumulasi listener (`activeListeners <= 1`).

### B. Motion & Bundle Invariant Guards (`5` tests)
- `src/main.tsx` memuat `<MotionConfig reducedMotion="user">`, `<LazyMotion features={domAnimation} strict>`, dan impor `domAnimation` dari `@/lib/motionFeatures`.
- Seluruh `src/**/*.{ts,tsx}` (dengan string-aware comment stripper): `0` `framer-motion`, `0` `domMax`, `0` `layoutId`, `0` raw `import { motion } from 'motion/react'`, dan `0` impor `domAnimation` di luar `src/lib/motionFeatures.ts`.
- Seluruh `src/styles/cluv/**/*.css` dan `src/index.css`: `0` `transition: all` / `transition-property: all`.
- `src/styles/cluv/animations.css`: guard global `@media (prefers-reduced-motion: reduce)` menargetkan `*, *::before, *::after` dengan `animation-duration: 0.01ms !important` dan `transition-duration: 0.01ms !important`.
- `src/styles/cluv/components/modals.css`: `0` transisi maupun `@keyframes` pada `height`/`max-height`; `overscroll-behavior: contain` aktif pada `.cluv-modal-body` dan `.cluv-sheet-body`.

### C. Primitives, Font Hygiene, Specificity & Dev-Only Isolation (`7` tests)
- `src/components/ui/index.ts` mengekspor penuh: `Modal`, `ConfirmDialog`, `Tabs`, `TabsPanel`, `DropdownMenu`, `PageHeader`, `Field`, `Input`, `Select`, `Textarea`, `DataTable`, `Card`, `Badge`, `Button`, `Alert`, `BottomSheet`, `Toast`, `CoinConfirmModal`, `LoadingScreen`, `PageLoader`, `ErrorBoundary`.
- Seluruh `18` file baru/edit (`Modal.tsx`, `ConfirmDialog.tsx`, `Tabs.tsx`, `DropdownMenu.tsx`, `PageHeader.tsx`, `Field.tsx`, `FormInputs.tsx`, `DataTable.tsx`, `BottomSheet.tsx`, `Button.tsx`, `Card.tsx`, `Toast.tsx`, `index.ts`, `PrimitivesShowcaseSection.tsx`, `overlayBackStack.ts`, `useOverlayBackClose.ts`, `motionFeatures.ts`, `main.tsx`) lolos `<= 300L`, `0` explicit `any`, dan `0` `#hex`/`rgb()`/`rgba()` di seluruh TSX primitif + `src/styles/cluv/components/primitives.css`.
- `src/styles/cluv/components/buttons.css`: memakai `.cluv-btn:where(:not(.is-sm):not(.sm):not(.is-lg):not(.lg))` (tanpa selector `.cluv-btn:not(...)` berspecificity tinggi) dan `:active` `transform: scale(0.97)`.
- `index.html`: `<meta name="theme-color" content="#1f9d97" />`, `0` `Fraunces`, `0` `Plus Jakarta Sans`.
- `src/index.css`: tidak lagi memiliki blanket `p, span, div, input, button, select, textarea, .font-body { font-family: var(--font-body)`.
- `src/components/ui/BottomSheet.tsx`: mempertahankan `className="cluv-sheet-overlay"`, `cluv-sheet-panel`, dan wiring `useOverlayBackClose(isOpen, onClose)`.
- `src/routes/ConsumerSubRouter.tsx`: mengisolasi `DesignSystemPage` di `import.meta.env.DEV`; `PrimitivesShowcaseSection` hanya diimpor dari `src/pages/DesignSystemPage.tsx`; `dist/assets/` (bila tersedia) bersih dari nama chunk maupun identifier `PrimitivesShowcaseSection` / `DesignSystemPage`.

---

## 3. Exact Gzip Bundle Sizes & Bundle Leak Verification

### A. `npm run build` (Default Dual Surface)
- `dist/index.html`: `3.09 kB │ gzip: 1.09 kB`
- `dist/assets/index-sncPZifP.js`: `116.08 kB │ gzip: 42.20 kB`
- `dist/assets/vendor-DVq931Vr.js`: `231.40 kB │ gzip: 74.62 kB`
- `dist/assets/ui-4NZDVNhT.js`: `67.29 kB │ gzip: 22.17 kB`
- `dist/assets/ui-DpS186Nb.css`: `3.96 kB │ gzip: 1.27 kB`
- `dist/assets/ConsumerSubRouter-BhUwOZb3.js`: `112.26 kB │ gzip: 28.36 kB`
- `dist/assets/AdminSubRouter-Dp4IrKq3.js`: `8.26 kB │ gzip: 2.41 kB`
- `dist/assets/supabase-D7_sHWvh.js`: `208.39 kB │ gzip: 53.88 kB`
- `dist/assets/vision-ai-Cugp9QH1.js`: `153.10 kB │ gzip: 45.19 kB`
- `dist/assets/icons-WB6S_DCs.js`: `40.48 kB │ gzip: 13.68 kB`
- PWA Precache: `112 entries (2322.87 KiB)`
- Leak check `dist/assets/`: `NO_CHUNK_LEAK` / `NO_SYMBOL_LEAK`

### B. `npm run build:app` (Consumer Surface)
- `dist/index.html`: `3.09 kB │ gzip: 1.09 kB`
- `dist/assets/index-Dkl9Y9wE.js`: `115.50 kB │ gzip: 42.08 kB`
- `dist/assets/vendor-C2l3X0Cv.js`: `231.40 kB │ gzip: 74.61 kB`
- `dist/assets/ui-LlTQX9BV.js`: `67.29 kB │ gzip: 22.18 kB`
- `dist/assets/ui-DpS186Nb.css`: `3.96 kB │ gzip: 1.27 kB`
- `dist/assets/ConsumerSubRouter-B2LkACsl.js`: `115.55 kB │ gzip: 29.80 kB`
- `dist/assets/ConsumerSubRouter-lp_MTbUf.css`: `38.36 kB │ gzip: 7.22 kB`
- `dist/assets/index-DFsquJcJ.css`: `246.79 kB │ gzip: 36.41 kB`
- `dist/assets/supabase-D7_sHWvh.js`: `208.39 kB │ gzip: 53.88 kB`
- `dist/assets/vision-ai-Cugp9QH1.js`: `153.10 kB │ gzip: 45.19 kB`
- `dist/assets/icons-BVLWadLa.js`: `32.41 kB │ gzip: 11.38 kB`
- **Total initial JS (`index` + `vendor`):** `116.69 kB` gzip
- PWA Precache: `66 entries (1703.98 KiB)`
- Leak check `dist/assets/`: `NO_CHUNK_LEAK` / `NO_SYMBOL_LEAK`

### C. `npm run build:admin` (Admin Surface)
- `dist/index.html`: `2.97 kB │ gzip: 1.05 kB`
- `dist/assets/index-3H-W0X3b.js`: `113.50 kB │ gzip: 41.34 kB`
- `dist/assets/vendor-CLIQRtGO.js`: `220.98 kB │ gzip: 70.92 kB`
- `dist/assets/ui-B4W6lwtH.js`: `3.63 kB │ gzip: 1.31 kB`
- `dist/assets/ui-DpS186Nb.css`: `3.96 kB │ gzip: 1.27 kB`
- `dist/assets/AdminSubRouter-B4hvzUbo.js`: `8.26 kB │ gzip: 2.41 kB`
- `dist/assets/index-DFsquJcJ.css`: `246.79 kB │ gzip: 36.41 kB`
- `dist/assets/supabase-CBaM8AZj.js`: `207.96 kB │ gzip: 53.74 kB`
- `dist/assets/icons-CXrOYuvN.js`: `28.26 kB │ gzip: 10.05 kB`
- Leak check `dist/assets/`: `NO_CHUNK_LEAK` / `NO_SYMBOL_LEAK`
- Inspeksi cepat `dist/assets/index-3H-W0X3b.js`: `{ hasDomMax: false, hasLayoutId: true, hasRadix: false, hasMotionReduced: true, hasFramerDrag: true, hasProjection: true }` — prop/helper internal dari bundle statis `motion@15.0.3` (bukan kode `src/` yang sudah terkonfirmasi 0 `domMax` & 0 `layoutId`).

---

## 4. Observasi Adversarial Non-Blocking (Rekomendasi Iterasi Berikutnya)

1. ~~**Minor listener hygiene (`src/utils/overlayBackStack.ts:42-46`)**~~ — **SELESAI di Batch A.1** (`teardownIfIdle()` ditambahkan; kini teruji `activeListeners === 0`).
   - Pada `handlePopState`, saat `pendingProgrammaticBacks > 0`, kode melakukan `pendingProgrammaticBacks--; return` tanpa memanggil `teardownIfIdle()`.
   - Akibatnya, setelah overlay tunggal ditutup manual + `popstate` programatik selesai, 1 singleton listener `popstate` tetap menempel sampai overlay berikutnya ditutup via `popstate`/route-change. Tidak bertumbuh (terbukti `activeListeners <= 1` pada 10 siklus berulang), dan tidak memiliki efek samping karena `if (stack.length === 0) return`.
   - *Rekomendasi:* tambahkan `teardownIfIdle()` sebelum `return` di cabang `pendingProgrammaticBacks > 0`.
2. **Orphan history entry pada non-top close (`src/utils/overlayBackStack.ts:95-106`):**
   - Ketika overlay bawah (Drawer) ditutup saat Modal masih di atas, `history.back()` sengaja tidak dipanggil (sudah benar agar tidak merusak stack Modal). Dampaknya, setelah Modal ditutup via Back, masih tersisa 1 entri `cluv-ov-1` di history browser yang tidak memicu callback apa pun (user harus Back 1× ekstra untuk kembali ke halaman sebelumnya). Dapat dicatat sebagai *known trade-off* LIFO tanpa History Navigation API.
3. ~~**Aksesibilitas `aria-describedby` pada `Field` (`src/components/ui/Field.tsx:26-27, 46-57`)**~~ — **SELESAI di Batch A.1** (`cloneElement` otomatis memasang `aria-describedby` dan `aria-invalid`; catatan minor tersisa: `<label htmlFor={id}>` memakai `id` langsung sementara `helpId`/`errorId` memakai `baseId`).
   - `Field` sudah menghitung `helpId`/`errorId` dan menaruh `id` tersebut pada `<p>`, namun belum mengaitkan `aria-describedby` ke elemen input anak secara otomatis (consumer harus mengaitkannya manual bila memakai `Field`).
4. **Optimasi initial bundle FCP (`src/main.tsx` + `src/lib/motionFeatures.ts`):**
   - Impor statis `domAnimation` membawa internal helper `projection` / `panSession` dari `motion@15.0.3` ke `index-*.js` (`42.08 kB` gzip consumer / `41.34 kB` gzip admin). Memuat `domAnimation` secara async (`features={() => import('@/lib/motionFeatures').then((m) => m.domAnimation)}`) dapat memangkas critical path FCP di Fase B.
5. **Komentar usang di `src/index.css:3`:**
   - Baris komentar masih menyebut `Plus Jakarta Sans` meski HTML dan CSS variables sudah bersih beralih ke `Nunito` / `Inter`.

---

## 6. Pembaruan Verifikasi Regresi — Batch A.1

Setelah `role-frontend` menerapkan 6 perbaikan Batch A.1, `tests/phaseAPrimitivesAndMotion.test.ts` diperketat dan ditambah **6 test cases regresi falsifiable** (`21 → 27` tests):

| Poin Batch A.1 | Asersi yang Dikunci | Status |
|---|---|---|
| `overlayBackStack.ts` `teardownIfIdle()` | Manual close (`async` & `sync`), double-close, dan `10×` siklus open/close kini di-assert **`activeListeners === 0`** (plus `attachCalls === 10 && detachCalls === 10`); nested manual close Modal→Drawer tetap `1` saat Drawer masih terbuka lalu `0` setelah Drawer ditutup manual. | **PASS** *(observasi #1 tertutup)* |
| `ConfirmDialog.tsx` `confirmTextMatch` | Prop `confirmTextMatch?: string`, validasi `inputValue.trim() === expectedText`, `disabled={isConfirmDisabled}`, early-return `if (isConfirmDisabled) return` di `onClick`, serta reset `useEffect` saat `[open, confirmTextMatch]` berubah. | **PASS** |
| `Field.tsx` `aria-describedby` | Wiring otomatis `cloneElement(children, patch)` untuk `aria-describedby` (`errorId ?? helpId`) dan `aria-invalid` saat belum diset di `children.props`. | **PASS** *(observasi #3 tertutup)* |
| `.cluv-showcase-*` dipindah ke `docs.css` | `0` `cluv-showcase-` di `src/styles/cluv/components/primitives.css`; `.cluv-showcase-stack` & `.cluv-showcase-grid` ada di `src/styles/cluv/docs.css`; `dist/assets/index-F4tfNGsl.css` terkonfirmasi bebas `cluv-showcase-`. | **PASS** |
| `Toast.tsx` `role` dinamis | `const liveRole = variant === 'error' || variant === 'warning' ? 'alert' : 'status'` dengan `role={liveRole}` (bukan hardcoded `role="alert"`). | **PASS** |
| `.cluv-modal-header` alignment | Blok `.cluv-modal-header` memakai `align-items: flex-start` dan bukan `align-items: center`. | **PASS** |

**Hasil Eksekusi Ulang Batch A.1** (`dist/` tidak di-overwrite):
- `npm run lint` (`oxlint`): **EXIT 0** — `0 warnings, 0 errors` (415 file, 156ms).
- `npm test` (`vitest run`): **EXIT 0** — **17/17 test files passed, 142/142 tests passed** (`8.23s`), termasuk **27/27** di `tests/phaseAPrimitivesAndMotion.test.ts` (`163ms`).
- Cek `dist/assets/index-F4tfNGsl.css`: `NO_SHOWCASE_IN_DIST_CSS`.

---

## 5. Keterbatasan Verifikasi & Diff Allowlist

- **Belum terverifikasi runtime DOM/browser:** karena `vitest.config.ts` memakai `environment: 'node'`, interaksi portal Radix, focus trap, animasi `AnimatePresence`, pengukuran `ResizeObserver` pada `Tabs`, gesture drag `BottomSheet`, dan perilaku `popstate` Safari iOS/Android perlu dilanjutkan lewat audit visual/browser oleh `role-inspektur`.
- **File yang disentuh sesi `role-tester` ini (allowlist ketat):**
  - Ditambahkan: `tests/phaseAPrimitivesAndMotion.test.ts`
  - Ditambahkan: `docs/reports/2026-12-20-tester-phase-a-primitives-motion.md`
  - Diperbarui: `docs/handoff/2026-12-20-asisten-to-tester-phase-a-primitives-motion.md` (`Status: done`, `Diselesaikan di:`)
- **0 perubahan** pada `src/`, `supabase/`, `package.json`, `index.html`, atau `.agents/`.
