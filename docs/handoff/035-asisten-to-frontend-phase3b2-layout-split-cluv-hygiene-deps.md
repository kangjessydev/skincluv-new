# Handoff: role-asisten → role-frontend & role-security (Fase 3 Batch 3B-2 — Penutup Fase 3: Split `AppLayout`, A11y, Primitif Cluv, SEO/CORS & Cleanup Dependensi)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-frontend-phase3b2-layout-split-cluv-hygiene-deps.md`](../reports/2026-12-12-frontend-phase3b2-layout-split-cluv-hygiene-deps.md)
- **Prioritas:** sedang

## Masalah / kebutuhan
Menuntaskan seluruh sisa temuan Fase 3 (20/20) berdasarkan [`docs/reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md`](../reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md) (baseline `e54a15c`).

## Bukti & Target Temuan
- **`[FE-15]`, `[FE-12]`, `[FE-16]`, `[FE-20]` (`AppLayout` & `PublicLayout`):** Pecah `AppLayout.tsx` (`591` baris) ke `appLayoutNav.ts` + `AppTopbar.tsx` + `AppLayout.tsx` (semua `≤ 300` baris); tambah keyboard `Enter`/`Space` pada `div role="button"` & listener `Escape` pada dropdown `AppTopbar` dan mobile drawer `PublicLayout`; selaraskan tooltip Invarian 19 (`data kulit`) serta tautan `/pricing` ke `/paket`.
- **`[FE-17]` (Primitif UI Cluv):** Hapus hex `#ffffff` & static inline styles di `EmptyState.tsx`, `BottomSheet.tsx`, `LoadingScreen.tsx`, `PageLoader.tsx`, `SkeletonLoader.tsx`, dan `Card.tsx`; pindahkan aturan gaya ke `ui-components.css` & `modals.css`.
- **`[FE-16]` & `[FE-18]` (Wording, SEO & CORS Dev):** Ubah `"toleransi klinis"` ke `"toleransi benchmark"` di `faceScanBenchmarkValidator.ts`; lengkapi meta `og:image`/`twitter:image` absolut di `index.html`; hapus wildcard CORS dev server `'Access-Control-Allow-Origin': '*'` di `vite.config.ts`.
- **`[FE-13]` (Dependensi Mati & Audit):** Lepas `<QueryClientProvider>` di `src/main.tsx`, uninstall `@picocss/pico`, `@tabler/core`, `workbox-window`, `@tanstack/react-query`, pindahkan `vite-plugin-pwa` ke `devDependencies`, dan jalankan `npm audit fix` non-breaking.

## Daftar Berkas Cakupan (*Allowlist*)
- `src/components/layout/{AppLayout,AppTopbar,PublicLayout}.tsx`, `src/components/layout/appLayoutNav.ts`
- `src/components/ui/{EmptyState,BottomSheet,LoadingScreen,PageLoader,SkeletonLoader,Card}.tsx`
- `src/styles/ui-components.css`, `src/styles/cluv/components/modals.css`
- `src/lib/faceScanBenchmarkValidator.ts`, `index.html`, `vite.config.ts`
- `src/main.tsx`, `package.json`, `package-lock.json`
- `CHANGELOG.md`, `docs/handoff/035-asisten-to-frontend-phase3b2-layout-split-cluv-hygiene-deps.md`, `docs/reports/2026-12-12-frontend-phase3b2-layout-split-cluv-hygiene-deps.md`

## Di luar cakupan
- Tidak memulai audit halaman App (`ChatbotPage.tsx`, dll.) sebelum Batch 3B-2 terverifikasi & di-commit dan sesi Fase 4A dibuka.

## Kriteria selesai
- Seluruh berkas hasil split `AppLayout` (`AppLayout.tsx`, `AppTopbar.tsx`, `appLayoutNav.ts`) berukuran `≤ 300` baris.
- `npm run lint` (`0` errors, `0` warning baru), `npm run build` (Exit `0`, bebas `vite.config.d.ts`).
- `CHANGELOG.md` memuat `Dihapus & Alasan`, laporan & Handoff 035 ditutup `Status: done`.

## Disetujui user
ya
