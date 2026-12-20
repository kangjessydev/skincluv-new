# Laporan `role-inspektur`: Audit Clean-Room & Uji Live Browser Fase A — Primitif UI, Motion Engine & Font Hygiene

- **Tanggal:** 2026-12-20
- **Peran:** `role-inspektur` (Clean-Room Audit-Only — `0` perubahan kode produksi/tes)
- **Handoff Ditutup:** [`docs/handoff/2026-12-20-asisten-to-inspektur-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-inspektur-phase-a-primitives-motion.md)
- **Objek Audit:**
  - [`docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-a-primitives-motion.md)
  - [`docs/reports/2026-12-20-tester-phase-a-primitives-motion.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-tester-phase-a-primitives-motion.md)
  - [`docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md)
  - [`docs/decisions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md) (ADR 003)
- **Atribusi Standar Eksternal:**
  - *Vercel Web Interface Guidelines v1.0.0* & W3C WCAG 2.1 (SC 1.3.1, 2.5.5, 4.1.2, `prefers-reduced-motion`).
  - *Radix UI Primitives* & *Motion v15* (`LazyMotion` + `domAnimation` + `strict`).
  - *OWASP / Clean-Room Audit & Anti-Gaming Protocol* (`.agents/skills/role-inspektur/SKILL.md`, `.agents/rules/team-protocol.md`).

---

## Verdict Final (Pasca Re-Audit Batch A.1)

### **`APPROVED`** *(0 `P0` · 0 `P1` — Siap Lanjut Fase B)*

- **Blocker (`P0`):** `0`
- **Sedang (`P1`):** `0` (`P1-01` **CLOSED** di Batch A.1!)
- **Rendah / Minor (`P2` tersisa — non-blocking):** `5` (`P2-02` trade-off LIFO, `P2-04` opsi async `domAnimation`, `P2-07` responsivitas dev-only `DesignSystemPage`, `P2-08` scroll-hint fade `.cluv-tabs-list`, serta catatan `primitives.css` `605L` & `BottomSheet.tsx:205` tap-toggle header). `P2-01`, `P2-03`, `P2-05`, `P2-06` (isolasi `.cluv-showcase-*`), `P2-09`, dan `P2-10` (`Toast` `role="status"`) **CLOSED** di Batch A.1!
- **Verdict Awal (sebelum Batch A.1):** `APPROVED WITH MINOR NOTES` (`P0: 0 · P1: 1 · P2: 10`).
- **Status Kesiapan:** Seluruh kontrak Fase A (termasuk `ConfirmDialog.confirmTextMatch` untuk `/privacy-center` UU PDP & `Field` `aria-describedby` otomatis) terverifikasi live di headless browser Orca (`0` console error/warning, `0` HTTP `>= 400`, `tabs: []`). **Fase A dinyatakan LULUS dan siap digunakan oleh Fase B.**

---

## 1. Ringkasan Audit Diff, Allowlist & Anti-Gaming

| Pemeriksaan | Metode / Bukti | Hasil |
| :--- | :--- | :--- |
| **Diff Allowlist Fase A** | `git status --short` & grep file terlarang (`AppLayout`, `ChatWorkspaceLayout`, `DashboardPage`, `ConsumerSubRouter`, `AdminSubRouter`, `adminNavConfig`, `vite.config`, `supabase/migrations`, `supabase/functions`) | **PASS** — `0_FORBIDDEN_FILES_TOUCHED` (`31` file tracked berubah, `1400 insertions / 278 deletions`, tidak menyentuh DB/Edge/Admin/Hold P2) |
| **`transition: all` di Cluv & Index** | `grep -rnE "transition(-property)?\s*:\s*all" src/styles/cluv/ src/index.css` | **PASS** — `0_TRANSITION_ALL` (sisa `transition: all` di luar `src/styles/cluv/` berada di CSS Admin/Public/Legacy untuk Fase B/C) |
| **Motion Imports Hygiene** | `grep -rnE "framer-motion\|domMax\|layoutId\|from ['\"]motion/react['\"]" src/` | **PASS** — `0` `framer-motion`, `0` `domMax`, `0` `layoutId` kode aktif (hanya komentar larangan di `src/lib/motionFeatures.ts:3` & `src/components/ui/Tabs.tsx:3`), `0` raw `import { motion }` |
| **Explicit `any`** | Grep `:\s*any\b\|as\s+any\b\|<any>` di 18 file TS/TSX Fase A | **PASS** — `0_EXPLICIT_ANY` |
| **Literal Colors (`#hex`/`rgb`/`rgba`)** | Grep di 18 file TS/TSX Fase A + `src/styles/cluv/components/primitives.css` | **PASS** — `0_LITERAL_COLORS` |
| **Batas `<= 300L`** | `wc -l` pada seluruh 18 file TS/TSX Fase A | **PASS (TS/TSX)** — maks `274L` (`PrimitivesShowcaseSection.tsx`). **Catatan `P2-06`:** `primitives.css` = `658L` |
| **`.cluv-btn.is-danger-outline`** | `src/components/ui/Button.tsx:8` ↔ `src/styles/cluv/components/buttons.css:267-282` | **PASS** — terpasang simetris |
| **Anti-Gaming Tes (`tests/phaseAPrimitivesAndMotion.test.ts`)** | Review 620 baris tes (`read_file`) | **PASS** — mengimpor & menguji langsung `createOverlayBackStack` dengan harness Web API (`EventTarget` + mock history), string-aware comment stripper, edge-case nyata (nested LIFO, async/sync programmatic back, route change, non-top close, weird state, `replaceState`, 10× cycles). Satu celah cakupan minor: cek `<= 300L` belum memasukkan `primitives.css` (`P2-06`). |
| **Sinkronisasi Docs** | `git diff CHANGELOG.md docs/project-map.md` | **PASS** — keduanya diperbarui dengan catatan Fase A & ADR 003 |
| **Invarian 1–23** | Audit diff & surface | **PASS** — `0` perubahan `supabase/`, `universal_ai`, `face_validation`, kredit, atau klaim medis; `BottomSheet` tetap memakai `.cluv-sheet-overlay`/`.cluv-sheet-panel` |

> **Catatan `src/` non-cluv (`transition: all` di luar scope Fase A):** masih ditemukan di `src/styles/public-layout.css`, `src/styles/landing.css`, `src/styles/scan-modals.css`, `src/styles/chat-attachments.css`, dan beberapa `src/styles/admin-*.css` — sesuai allowlist, ini bukan kegagalan Fase A dan dapat dibersihkan bertahap di Fase B/C.

---

## 2. Hasil Uji Live Headless Browser Orca (`--headless`)

- **Executable:** `/home/kangjessy/.config/orca/linux-orca-cli-shim/orca`
- **Target:** `http://localhost:5173` (akun uji sudah aktif terautentikasi di profile headless browser; **0 panggilan AI Gemini berbayar** dilakukan)
- **Screenshot Directory:** `/home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/`
- **Kesehatan Runtime Global:**
  - `CONSOLE_TOTAL: 9`, **`CONSOLE_ERR_WARN: []`** (`0` error/warning runtime; `LazyMotion strict` tidak melempar error)
  - `NET_TOTAL: 200`, **`NET_4XX_5XX: []`** (`0` HTTP `>= 400`)
  - **Kebersihan Tab:** `tab close --index 0` → `{"tabs": []}`

### A. `/design-system?page=primitives-v2` — Desktop (`1280×800`) & Mobile (`390×844`, `--mobile`)

| Komponen / Skenario | Bukti Pengukuran DOM / Interaksi | Screenshot | Status |
| :--- | :--- | :--- | :--- |
| **Overview & Font Desktop** | `loadedFonts: ["Nunito"]`, `bodyFont` & `h1Font` = `Nunito`, `overflowX: 0`, tab indicator width `100px` | [`01-desktop-primitives-overview.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/01-desktop-primitives-overview.png) | **PASS** |
| **`Modal` (Enter/Exit, `×`, Escape)** | `closeRect: { w: 44, h: 44 }`, `bodyOverscroll: "contain"`, `overlayMotionAttr: "true"`, `ariaHiddenSiblings: "true"`, `historyState` `{ cluvOverlayId: "cluv-ov-1", idx: 0 }` → Escape → `{ idx: 0 }`, `modalStillInDom: false` | [`02-desktop-modal.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/02-desktop-modal.png) | **PASS** (`P2-09` mikro align `×`) |
| **`ConfirmDialog` (`confirmTextMatch`)** | `hasAlertDialog: true`, Escape menutup bersih. Namun **`hasConfirmInput: false`** — prop `confirmTextMatch` belum ada di komponen maupun showcase | [`03-desktop-confirm-dialog.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/03-desktop-confirm-dialog.png) | **FAIL (`P1-01`)** |
| **`BottomSheet` 3-Zona (Desktop)** | `overlayExists: true`, `panelExists: true`, `closeRect: { w: 44, h: 44 }`, `bodyOverscroll: "contain"`, `footerExists: true` | [`04-desktop-bottomsheet.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/04-desktop-bottomsheet.png) | **PASS** |
| **`Toast`** | Render di pojok kanan bawah dengan progress track, ikon & tombol `×` jelas | [`05-desktop-toast.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/05-desktop-toast.png) | **PASS** (`P2-10` role) |
| **`DropdownMenu`** | Namespace `.cluv-menu-*` rapi, label `AKSI CEPAT`, separator, item merah `Hapus Item`, 0 bentrok CSS legacy, Escape menutup bersih | [`06-desktop-dropdown.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/06-desktop-dropdown.png) | **PASS** |
| **`Tabs` (GPU `transform` + `ArrowRight`)** | Tab 1: `matrix(1.64, 0, 0, 1, 4, 0)` → `ArrowRight` → Tab 2: `matrix(1.1, 0, 0, 1, 170, 0)` → `ArrowRight` → Tab 3: `matrix(1.27, 0, 0, 1, 283, 0)` | [`07-desktop-tabs-form.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/07-desktop-tabs-form.png) | **PASS** |
| **`Field` (`aria-describedby`)** | DOM `#sc-search`: `{"hintId":"sc-search-hint","searchAriaDescribedBy":null}` | [`07-desktop-tabs-form.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/07-desktop-tabs-form.png) | **NOTE (`P2-03`)** |
| **`DataTable` Desktop** | Header sortable `FITUR`, `AI CREDITS` rata kanan (`tabular-nums`), badge status rapi | [`08-desktop-tabs-datatable.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/08-desktop-tabs-datatable.png) | **PASS** |
| **`DataTable` Mobile Card View** | `desktopTableDisplay: "none"`, `mobileCardsDisplay: "flex"`, `mobileCardCount: 3`, `overflowX: 0` (namun `innerWidth: 585` karena header dev `DesignSystemPage` — `P2-07`; tab ke-3 `DataTab\|` terpotong tanpa scroll-hint — `P2-08`) | [`09-mobile-datatable-cards.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/09-mobile-datatable-cards.png) | **PASS** (`P2-07`, `P2-08`) |
| **`BottomSheet` 3-Zona (Mobile)** | `overlayBackdropFilter: "none"` (GPU 4G guard aktif!), `closeRect: { width: 44, height: 44 }`, `bodyOverscroll: "contain"`, `footerFlexShrink: "0"`, `hasHandle: true`, Escape menutup bersih | [`10-mobile-bottomsheet.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/10-mobile-bottomsheet.png) | **PASS** |

### B. Uji Regresi App Live (`0` panggilan AI Gemini berbayar)

| Rute & Pemeriksaan | Bukti Pengukuran DOM / Interaksi | Screenshot | Status |
| :--- | :--- | :--- | :--- |
| **`/chatbot` Desktop — Font Cascade** | `.cluv-surface-app`: `bodyFont`, `headingFont`, `paraFont`, `buttonFont` = `Nunito, ...`, `loadedFonts: ["Nunito"]`. Probe `.cluv-surface-admin`: `root`, `h2`, `p`, `btn` = `Inter, ...` | [`11-desktop-chatbot-fonts.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/11-desktop-chatbot-fonts.png) | **PASS** |
| **`/chatbot` Desktop — BottomSheet Hapus Sesi** | `overlayExists: true`, `panelExists: true`, `closeRect: { w: 44, h: 44 }`, `dataMotion: "true"`, `historyState` `{ cluvOverlayId: "cluv-ov-1", idx: 0, key: "8smk5t4n", usr: null }` → Escape → `sheetOpen: false`, `haloStillExists: true`, `historyState` utuh | [`12-desktop-chatbot-delete-sheet.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/12-desktop-chatbot-delete-sheet.png) | **PASS** |
| **`/chatbot` Mobile — Nested Drawer + Sheet Escape Guard** | `innerWidth: 390, overflowX: 0`. Buka drawer (`expanded="true"`) → buka BottomSheet hapus sesi → Escape #1: `sheetOpen: false, drawerBtnExpanded: "true"` → Escape #2: `sheetOpen: false, drawerBtnExpanded: "false"`, `haloStillExists: true` | *(verifikasi DOM & state)* | **PASS** |
| **`/scan-history` Desktop — `.cluv-filter-icon-btn`** | `btnRect: { w: 44, h: 46 }`, `padding: "0px"`, `contentBoxW: 44, contentBoxH: 46`, **`svgRect: { w: 18, h: 18 }`**, `color: "rgb(18, 122, 117)"` | [`13-desktop-scan-history-filter.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/13-desktop-scan-history-filter.png) | **PASS** |
| **`/scan-history` Mobile — `.cluv-filter-icon-btn`** | `innerWidth: 390, overflowX: 0`, `btnRect: { w: 44, h: 46 }`, **`svgRect: { w: 18, h: 18 }`** | [`14-mobile-scan-history-filter.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/14-mobile-scan-history-filter.png) | **PASS** |

---

## 3. Daftar Temuan (`P0` / `P1` / `P2`) & Evaluasi 5 Observasi Tester

### `P0` — Blocker
*(Tidak ada temuan `P0`.)*

### `P1` — Sedang (Wajib Sebelum Migrasi `/privacy-center` di Fase B)
- **`P1-01` — Spec Drift: `ConfirmDialog` belum mengimplementasikan `confirmTextMatch?: string`**
  - **Bukti:**
    - Kontrak blueprint: `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md:184,300` (`confirmTextMatch?: string // wajib ketik ulang (mis. email utk hapus akun UU PDP)`).
    - Handoff inspektur: `docs/handoff/2026-12-20-asisten-to-inspektur-phase-a-primitives-motion.md:24` meminta uji `confirmTextMatch` (tombol konfirmasi disabled sampai teks cocok).
    - Implementasi aktual: `src/components/ui/ConfirmDialog.tsx:15-27` hanya menyediakan `disabled?: boolean` & `children?: ReactNode`; `src/components/design-system/PrimitivesShowcaseSection.tsx:231-243` belum mendemonstrasikan input ketik ulang; DOM live `[role=alertdialog] input` = `false` ([`03-desktop-confirm-dialog.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/03-desktop-confirm-dialog.png)).
    - Penyebab: `docs/handoff/2026-12-20-asisten-to-frontend-phase-a-primitives-motion.md:49` tidak mencantumkan prop tersebut secara eksplisit (bukan kelalaian sengaja `role-frontend`).
  - **Rekomendasi:** Tambahkan prop opsional `confirmTextMatch?: string` (+ `confirmTextLabel?: string`, `confirmTextPlaceholder?: string`) di `ConfirmDialog.tsx` dengan reset input saat `open` berubah, tombol konfirmasi `disabled` sampai nilai input cocok persis, demo di `PrimitivesShowcaseSection.tsx`, dan unit/live check sebelum migrasi `/privacy-center`.

### `P2` — Rendah / Minor (Evaluasi Observasi Tester + Temuan Baru Inspektur)

| ID | Sumber | Lokasi (`file:baris`) | Evaluasi & Alasan Tingkat | Rekomendasi |
| :--- | :--- | :--- | :--- | :--- |
| **`P2-01`** | Observasi Tester #1 | `src/utils/overlayBackStack.ts:42-46` | **Cukup `P2` (bukan `P1`).** Saat `pendingProgrammaticBacks > 0`, `handlePopState` tidak memanggil `teardownIfIdle()`, sehingga 1 singleton listener `popstate` tertahan hingga interaksi berikutnya. Terbukti tidak bertambah (`activeListeners <= 1` di 10 siklus) dan no-op saat `stack.length === 0`. | Panggil `teardownIfIdle()` sebelum `return` di cabang `pendingProgrammaticBacks > 0`. |
| **`P2-02`** | Observasi Tester #2 | `src/utils/overlayBackStack.ts:95-106` | **Cukup `P2` (known trade-off).** Menutup overlay non-top sengaja tidak memanggil `history.back()` agar stack Modal atas tetap valid; sisa 1 orphan entry tidak memicu efek samping. | Dokumentasikan sebagai trade-off LIFO di komentar `overlayBackStack.ts`. |
| **`P2-03`** | Observasi Tester #3 | `src/components/ui/Field.tsx:26-27,46-57` | **Cukup `P2` untuk Fase A (karena 0 consumer produksi), disarankan naik prioritas sebelum adopsi Form Fase B/C.** Terbukti live di DOM `#sc-search`: `{"hintId":"sc-search-hint","searchAriaDescribedBy":null}`. Screen reader tidak otomatis mengaitkan hint/error ke input (WCAG 1.3.1 / 4.1.2). | Clone child tunggal (`isValidElement`) atau sediakan render prop agar `aria-describedby` terpasang otomatis saat `errorId`/`helpId` ada (merge dengan `aria-describedby` bawaan bila ada). |
| **`P2-04`** | Observasi Tester #4 | `src/main.tsx:6,22`, `src/lib/motionFeatures.ts:5` | **Cukup `P2`.** Impor statis `domAnimation` menambah `~31.6 kB` gzip ke `index-*.js` (total initial `index + vendor` = `116.69 kB` gzip, masih di bawah ambang `+45 kB` gzip). | Evaluasi async `features={() => import('@/lib/motionFeatures').then((m) => m.domAnimation)}` sebelum Fase B untuk memangkas critical path FCP 4G. |
| **`P2-05`** | Observasi Tester #5 | `src/index.css:2-3` | **Cukup `P2` kosmetik.** Komentar masih menyebut `Fresh Clinical Tech` dan `Plus Jakarta Sans`, padahal font runtime sudah 100% `Nunito`/`Inter`. | Rapikan baris komentar header `src/index.css`. |
| **`P2-06`** | Baru (Inspektur) | `src/styles/cluv/components/primitives.css:1-658` (`:608-658`) | **`P2` hygiene bundle & modularity.** `primitives.css` berukuran `658L` (melampaui batas `300L` bila diberlakukan pula ke CSS; tidak dicakup `tests/phaseAPrimitivesAndMotion.test.ts:518`). Bagian 8 (`.cluv-showcase-*`, 51 baris) adalah helper dev-only namun ikut ter-bundle ke `index-*.css` produksi. | Pindahkan `.cluv-showcase-*` ke `src/styles/cluv/docs.css` (dev-only) dan pertimbangkan pecah/perluas guard bila CSS ikut dibatasi `<= 300L`. |
| **`P2-07`** | Baru (Inspektur) | `src/pages/DesignSystemPage.tsx` / `src/styles/cluv/docs.css` | **`P2` dev-only mobile layout.** Pada `390×844 --mobile`, topbar simulator memaksa `innerWidth: 585px` dan sidebar tidak collapse sehingga panel demo di belakang `BottomSheet` menyempit (screenshot [`09`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/09-mobile-datatable-cards.png) & [`10`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/10-mobile-bottomsheet.png)). Tidak berdampak ke halaman produksi (`/chatbot` & `/scan-history` keduanya `390px`, `overflowX: 0`). | Perbaiki responsivitas topbar/sidebar `docs.css` saat sempat. |
| **`P2-08`** | Baru (Inspektur) | `src/styles/cluv/components/primitives.css:225-232` | **`P2` UX hint mobile.** `.cluv-tabs-list` memakai `overflow-x: auto; scrollbar-width: none` tanpa fade scroll-hint di tepi kanan sehingga tab ke-3 (`DataTab\|`) terlihat terpotong di lebar sempit (screenshot [`09`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/09-mobile-datatable-cards.png)). | Tambahkan scroll-fade mask halus atau padding kompak pada viewport sempit saat tab > 2 item. |
| **`P2-09`** | Baru (Inspektur) | `src/styles/cluv/components/modals.css:54` | **`P2` mikro visual.** `.cluv-modal-header` memakai `align-items: center`, membuat tombol `×` sedikit turun terhadap baris judul saat `description` membungkus 2 baris (screenshot [`02`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/02-desktop-modal.png)). | Ubah ke `align-items: flex-start; gap: 12px;` agar konsisten dengan `.cluv-sheet-header`. |
| **`P2-10`** | Baru (Inspektur) | `src/components/ui/Toast.tsx:62` & `src/components/ui/BottomSheet.tsx:205` | **`P2` a11y & gesture polish.** `Toast` memakai `role="alert"` untuk semua varian di dalam container `aria-live="polite"`; idealnya `role="status"` untuk `success`/`info`. Di `BottomSheet.tsx:205`, tap `< 10px` pada `.cluv-sheet-header` mentoggle `isExpanded` (aman untuk tombol `×` karena `stopPropagation`, namun dapat mengganggu bila kelak `title` memuat kontrol interaktif). | Gunakan `role={variant === 'error' \|\| variant === 'warning' ? 'alert' : 'status'}` di `Toast.tsx`; batasi tap-toggle expand ke drag handle saja atau cek target bukan elemen interaktif. |

---

## 4. Verifikasi Kebersihan Sesi Audit
- **Berkas yang dibuat/diubah `role-inspektur`:**
  - Ditambahkan: `docs/reports/2026-12-20-inspektur-phase-a-audit.md`
  - Diperbarui: `docs/handoff/2026-12-20-asisten-to-inspektur-phase-a-primitives-motion.md` (`Status: done`, `Diselesaikan di:`)
- **`0` perubahan** pada `src/`, `supabase/`, `tests/`, `package.json`, `index.html`, atau `.agents/`.
- **`0` `git commit` / `git push` / `npm install`** dijalankan; **`supabase/.env.local` tidak disentuh**.
- **Tab Headless Browser:** seluruh tab ditutup (`tabs: []`).

---

## 5. Re-Audit Cepat Batch A.1 (`2026-12-20`)

- **Ruang Lingkup Read-Only:** `ConfirmDialog.tsx`, `Field.tsx`, `overlayBackStack.ts`, `primitives.css`, `docs.css`, `modals.css`, `Toast.tsx`, `PrimitivesShowcaseSection.tsx`, `src/index.css` + uji live headless browser Orca (`Desktop 1280×800` & `Mobile 390×844`) pada `/design-system?page=primitives-v2`.
- **Static Checks Batch A.1:** `0_ANY`, `0_LITERAL_COLORS`, `0_TRANSITION_ALL`; seluruh file TS/TSX yang diperiksa `<= 275L` (`ConfirmDialog.tsx`: `169L`, `Field.tsx`: `78L`, `overlayBackStack.ts`: `140L`, `Toast.tsx`: `105L`, `PrimitivesShowcaseSection.tsx`: `275L`). `docs.css` (`545L`) terkonfirmasi hanya diimpor dari `src/pages/DesignSystemPage.tsx:34` (dev-only).
- **Runtime Console, Network & Cleanup:** `CONSOLE_ERR_WARN: []`, `NET_4XX_5XX: []`, `tab close` → `{"tabs": []}`.

| Item | Lokasi (`file:baris`) | Bukti Re-Audit Live / Statis | Status |
| :--- | :--- | :--- | :--- |
| **`P1-01` `ConfirmDialog.confirmTextMatch`** | `src/components/ui/ConfirmDialog.tsx:28-30,54-69,117-134`, `src/components/design-system/PrimitivesShowcaseSection.tsx:246` | Live DOM `confirmTextMatch="HAPUS"`: kosong (`val: ""`, `disabled: true`), `"SALAH"` (`disabled: true`), `"hapus"` case-sensitive (`disabled: true`), `"HAPUS"` (**`disabled: false`**), tutup Escape + buka ulang → reset (`val: ""`, `disabled: true`). Screenshot: [`confirm-match.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/confirm-match.png) | **CLOSED** |
| **`P2-01` Listener cleanup** | `src/utils/overlayBackStack.ts:43-47` | `teardownIfIdle()` kini dipanggil sebelum `return` pada cabang `pendingProgrammaticBacks > 0` | **CLOSED** |
| **`P2-03` `Field` `aria-describedby`** | `src/components/ui/Field.tsx:27-45` | `cloneElement` otomatis memasang `aria-describedby` & `aria-invalid`; live DOM Desktop & Mobile `#sc-search`: `{"hintId":"sc-search-hint","searchAriaDescribedBy":"sc-search-hint"}` | **CLOSED** |
| **`P2-05` Komentar usang** | `src/index.css:3` | Diperbarui menjadi `Nunito & Inter via Cluv Surface Cascade & Fresh Blue/Teal Palette` | **CLOSED** |
| **`P2-06` Isolasi `.cluv-showcase-*`** | `src/styles/cluv/components/primitives.css` (`605L`) → `src/styles/cluv/docs.css:496-541` | `0` aturan `.cluv-showcase-*` tersisa di `primitives.css`; seluruhnya kini di `docs.css` (hanya diimpor `DesignSystemPage.tsx:34`). *(Catatan non-blocking: `primitives.css` `605L` masih >300L bila batas baris kelak diberlakukan juga ke CSS.)* | **CLOSED** *(minor note CSS length)* |
| **`P2-09` Align tombol `×` Modal** | `src/styles/cluv/components/modals.css:54-61` | Live DOM: `alignItems: "flex-start"`, `gap: "12px"`, `closeTop: 276.75` vs `titleTop: 284.75`, `closeRect: 44×44`. Screenshot: [`modal-header-align.png`](file:///home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-a-shots/modal-header-align.png) | **CLOSED** |
| **`P2-10` `Toast` live role** | `src/components/ui/Toast.tsx:55,65` | `liveRole = error \| warning ? 'alert' : 'status'`; live DOM Toast `success`: `{"exists":true,"role":"status","variantClass":"cluv-toast is-success"}`. *(Catatan `BottomSheet.tsx:205` tap-toggle header tetap `P2` non-blocking.)* | **CLOSED** *(minor note gesture)* |

**Verdict Final:** **`APPROVED`** (`0 P0 · 0 P1 · 5 P2 non-blocking/trade-off`). Tidak ada blocker tersisa untuk masuk ke **Fase B**.
