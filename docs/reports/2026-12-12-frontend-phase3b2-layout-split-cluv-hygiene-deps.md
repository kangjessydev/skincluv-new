# Laporan Penyelesaian Fase 3 Batch 3B-2 (Penutup Fase 3): Modularisasi `AppLayout`, A11y, Primitif Cluv, SEO/CORS & Cleanup Dependensi

- **Tanggal:** 2026-12-12
- **Peran:** `role-frontend` + `role-security` (orkestrasi `/role-asisten`)
- **Handoff Terkait:** [`docs/handoff/035-asisten-to-frontend-phase3b2-layout-split-cluv-hygiene-deps.md`](../handoff/035-asisten-to-frontend-phase3b2-layout-split-cluv-hygiene-deps.md)
- **Baseline Commit:** `e54a15c` (Fase 3 Batch 3B-1 committed)
- **Status:** Selesai & terverifikasi statis di working tree sebelum commit (**20/20 temuan Fase 3 tuntas**).

---

## 1. Ringkasan Perbaikan Penutup Fase 3

| Kode Audit | Berkas Terdampak | Ringkasan Perubahan |
| :--- | :--- | :--- |
| **`[FE-15]` & `[FE-12]` & `[FE-16]` & `[FE-20]`** | [`AppLayout.tsx`](../../src/components/layout/AppLayout.tsx), [`AppTopbar.tsx`](../../src/components/layout/AppTopbar.tsx), [`appLayoutNav.ts`](../../src/components/layout/appLayoutNav.ts), [`PublicLayout.tsx`](../../src/components/layout/PublicLayout.tsx) | Memecah `AppLayout.tsx` (`591` baris) menjadi 3 modul fokus `≤ 300` baris (`AppLayout` `184`, `AppTopbar` `299`, `appLayoutNav` `78`); menambah handler keyboard `Enter`/`Space` pada kapsul Credits mobile & item dropdown notifikasi serta listener `Escape` pada seluruh dropdown `AppTopbar` dan mobile drawer `PublicLayout`; mengubah tooltip Invarian 19 menjadi *"data kulit"*; dan mengalihkan navigasi topbar `/pricing` ke `/paket`. |
| **`[FE-17]` & `[FE-16]`** | [`EmptyState.tsx`](../../src/components/ui/EmptyState.tsx), [`BottomSheet.tsx`](../../src/components/ui/BottomSheet.tsx), [`LoadingScreen.tsx`](../../src/components/ui/LoadingScreen.tsx), [`PageLoader.tsx`](../../src/components/ui/PageLoader.tsx), [`SkeletonLoader.tsx`](../../src/components/ui/SkeletonLoader.tsx), [`Card.tsx`](../../src/components/ui/Card.tsx), [`ui-components.css`](../../src/styles/ui-components.css), [`modals.css`](../../src/styles/cluv/components/modals.css), [`faceScanBenchmarkValidator.ts`](../../src/lib/faceScanBenchmarkValidator.ts) | Menghapus `#ffffff` hardcoded & seluruh inline styles statis pada 6 primitif UI dan memindahkannya ke CSS tokens/utility Cluv resmi (`cluv-empty-state*`, `.skincluv-card.is-*`, `.cluv-sheet-header`, utility `cluv-flex-*`), serta menyelaraskan wording `"toleransi klinis"` menjadi `"toleransi benchmark"`. |
| **`[FE-18]`** | [`index.html`](../../index.html), [`vite.config.ts`](../../vite.config.ts) | Memperbarui `og:image` & `twitter:image` ke URL HTTPS absolut `https://skincluv.com/images/hero-skincare-friend.jpg` dengan `summary_large_image`, serta menghapus header CORS dev wildcard `'Access-Control-Allow-Origin': '*'` dari `vite.config.ts`. |
| **`[FE-13]`** | [`src/main.tsx`](../../src/main.tsx), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json) | Menghapus wrapper mati `QueryClientProvider`, mencopot 4 paket tak terpakai (`@picocss/pico`, `@tabler/core`, `workbox-window`, `@tanstack/react-query`), memindahkan `vite-plugin-pwa` ke `devDependencies`, dan menjalankan `npm audit fix` non-breaking. |

---

## 2. Metrik Pemecahan `AppLayout` (`≤ 300` Baris) & Audit Dependensi

| Item Pengukuran | Sebelum | Sesudah | Keterangan |
| :--- | :---: | :---: | :--- |
| `src/components/layout/AppLayout.tsx` | `591` baris | **`184`** baris | Shell sidebar + outlet + bottom bar (`-407` baris). |
| `src/components/layout/AppTopbar.tsx` | _(gabung di AppLayout)_ | **`299`** baris | Sticky topbar + dropdown + a11y `Enter`/`Space`/`Escape` (`≤ 300`). |
| `src/components/layout/appLayoutNav.ts` | _(gabung di AppLayout)_ | **`78`** baris | Konfigurasi item navigasi, title konteks & `isSubpagePath`. |
| **`npm audit --omit=dev` (Produksi)** | **`13` vulnerabilities** (`1` low, `7` mod, `4` high, `1` crit) | **`0` vulnerabilities** | Bersih mutlak di seluruh dependensi produksi (`react`, `react-router-dom`, `supabase`, `zustand`, `lucide`, `mediapipe`, `capacitor`). |
| **`npm audit` (Termasuk `devDependencies`)** | `17` vulnerabilities *(pasca-uninstall pra-fix)* | **`4` moderate** | Tersisa di rantai build-time `vite-plugin-pwa -> workbox-build -> glob/minimatch` (perbaikan upstream meminta `--force` downgrade `vite-plugin-pwa@1.1.0`, sengaja ditahan). |

---

## 3. Penutupan Audit Fase 3 (20/20 Temuan) & Batasan Kejujuran

- Seluruh 20 temuan audit [`2026-12-12-frontend-security-phase3-infra-auth-audit.md`](./2026-12-12-frontend-security-phase3-infra-auth-audit.md) kini tertutup lewat 3 batch terukur: **Batch 3A** (`8ca5f42`), **Batch 3B-1** (`e54a15c`), dan **Batch 3B-2** (working tree siap commit).
- **Verifikasi Statis Pasca-Suntingan:** `oxlint` (`0` errors, `20` pre-existing warnings pada `125` berkas), `tsc -b && vite build` (Exit `0`, `✓ built in 1.48s`, PWA `93` entri), dan `NO_DECLARATION_ARTIFACT_OK`.
- **Belum Terverifikasi:** Interaksi runtime browser nyata atas `EmptyState`, navigasi keyboard/Escape di `AppTopbar`/`PublicLayout`, preview OG crawler, serta integrasi API/Auth Supabase live karena belum tersedia `.env*` maupun suite uji browser di worktree ini.
