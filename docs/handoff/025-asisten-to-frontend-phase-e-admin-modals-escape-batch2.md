# Brief: Fase E — Penutup `Escape` & Semantik Dialog Modal Admin (Batch 2)

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase-e-admin-modals-escape-batch2.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)

## Tujuan
Menambahkan dukungan penutupan keyboard `Escape` dan atribut aksesibilitas dialog (`role="dialog" aria-modal="true"`) pada 3 halaman panel Admin batch kedua (`AdminLogsPage`, `AdminPricingPage`, `AdminProductFormulasPage`).

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), `.agents/references/anti-ai-slop-ui.md`, [AGENTS.md](../../AGENTS.md) (Invarian 1 & 2), dan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan tepat 3 file (`AdminLogsPage.tsx`, `AdminPricingPage.tsx`, `AdminProductFormulasPage.tsx`).

## Yang diminta
1. **[`src/pages/admin/AdminLogsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx#L548)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal detail log (`setSelectedLog(null)` saat `selectedLog` aktif) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.
2. **[`src/pages/admin/AdminPricingPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L588)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal editor bullet tier (`!isSavingBullets && setEditingFeaturesTier(null)`) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.
3. **[`src/pages/admin/AdminProductFormulasPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx#L287)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal detail formula (`setSelectedFormula(null)` saat `selectedFormula` aktif) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.

## Di luar cakupan
- Dilarang mengubah logika harga, kuota, Invarian 1 (`universal_ai`), atau Invarian 2 (`face_validation`).
- Dilarang menyentuh `AdminTrainingDatasetsPage.tsx` (cakupan Brief `026`).

## Kriteria selesai
- Seluruh modal di ketiga halaman dapat ditutup via tombol keyboard `Escape` serta memiliki `role="dialog" aria-modal="true"`.
- `npx oxlint` pada ketiga file 0 warning/error; `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `025` diubah ke `done`, dan perubahan di-commit serta di-push ke `origin/main`.

## Pertanyaan terbuka
- Tidak ada.
