# Handoff: role-asisten → role-frontend & role-security (Fase 3 Batch 3B-1 — Cropper P0, RBAC Admin Granular, Hardening Auth Pages, Markdown & Vision Utils)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-frontend-phase3b1-cropper-rbac-auth-ui.md`](../reports/2026-12-12-frontend-phase3b1-cropper-rbac-auth-ui.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Menutup P0 tersisa (`[FE-05]`) serta klaster P1/P2 Core UI, RBAC Admin, 4 halaman Auth, Markdown links, dan Vision Utils berdasarkan [`docs/reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md`](../reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md) (baseline `8ca5f42`).

## Bukti & Target Temuan
- **`[FE-05]` (P0):** Perbaiki ref deadlock `<canvas ref={canvasRef}>` di `SkinRegionCropper.tsx` dan tambahkan `.crop-canvas.is-hidden` di `ui-components.css` serta keyboard a11y jika `onClick` ada.
- **`[FE-11]` & `[FE-20]` (P1/P2):** Batasi eksposur error mentah `ErrorBoundary.tsx` ke `import.meta.env.DEV`, migrasikan `.btn*` di `ErrorBoundary.tsx` & `CoinConfirmModal.tsx` ke `.cluv-btn`, dan arahkan link `/pricing` di `CoinConfirmModal.tsx` ke `/paket`.
- **`[FE-12]` (Toast) (P1):** Tambahkan timer `setTimeout` pada `Toast.tsx` agar auto-dismiss tetap berjalan saat `prefers-reduced-motion: reduce`.
- **`[FE-07]` & `[FE-16]` (Admin) (P1):** Terapkan RBAC granular per sub-rute di `AdminRoute.tsx` & `App.tsx`, lindungi `/design-system` & `/docs` pada build produksi, dan arahkan link kembali `AdminLayout.tsx` ke `/dashboard` tanpa inline style.
- **`[FE-08]` (P1):** Nonaktifkan form `ResetPasswordPage.tsx` bila sesi recovery invalid + bersihkan timer; normalkan countdown `ForgotPasswordPage.tsx`; cegah user enumeration & lengkapi `htmlFor`/`id`/`autoComplete` di `RegisterPage.tsx` & `LoginPage.tsx`.
- **`[FE-09]` & `[FE-10]` (P1):** Dukung link markdown `[label](url)` aman (tolak `javascript:`/`data:`) di `FormattedMarkdown.tsx`; tutup kebocoran `URL.revokeObjectURL` di `imageQualityValidator.ts` dan reset `initPromise = null` saat gagal di `faceLandmarkDetector.ts`.

## Daftar Berkas Cakupan (*Allowlist*)
- `src/components/ui/{SkinRegionCropper,ErrorBoundary,CoinConfirmModal,Toast,FormattedMarkdown}.tsx`
- `src/styles/{ui-components,scan-modals}.css`
- `src/components/admin/{AdminRoute,AdminLayout}.tsx`, `src/components/admin/admin-responsive.css`, `src/App.tsx`
- `src/pages/auth/{ResetPasswordPage,ForgotPasswordPage,RegisterPage,LoginPage}.tsx`
- `src/utils/{imageQualityValidator,faceLandmarkDetector}.ts`
- `CHANGELOG.md`
- `docs/handoff/034-asisten-to-frontend-security-phase3b1-cropper-rbac-auth-ui.md`
- `docs/reports/2026-12-12-frontend-phase3b1-cropper-rbac-auth-ui.md`

## Di luar cakupan
- Sisa Batch 3B-2 (`AppLayout.tsx` split `≤ 300` & a11y/tooltip Invarian 19, `PublicLayout.tsx` Escape, primitif UI `[FE-17]`, `index.html`/`vite.config.ts` `[FE-18]`, `faceScanBenchmarkValidator.ts`, dan pembersihan dependensi mati `[FE-13]` di `package.json`).

## Kriteria selesai
- Seluruh 4 micro-batch lolos `npm run lint` (`0` errors) dan `npm run build` (Exit `0`, bebas `vite.config.d.ts`).
- Tidak ada berkas terubah di luar Allowlist di atas.
- `CHANGELOG.md` memuat sub-bagian `Dihapus & Alasan`, laporan selesai ditulis, dan Handoff ini ditutup `Status: done`.

## Disetujui user
ya
