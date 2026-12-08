# Brief: Fase F — Penutup `Escape` & Semantik Dialog `AdminTrainingDatasetsPage` (Penutup Handoff `019`)

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase-f-admin-modals-escape-batch3.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)

## Tujuan
Menambahkan dukungan penutupan keyboard `Escape` dan atribut aksesibilitas dialog pada modal `AdminTrainingDatasetsPage.tsx`, sekaligus menutup induk `Handoff 019` setelah seluruh Fase B–E selesai.

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), `.agents/references/anti-ai-slop-ui.md`, dan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan 1 file (`AdminTrainingDatasetsPage.tsx`).

## Yang diminta
1. **[`src/pages/admin/AdminTrainingDatasetsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTrainingDatasetsPage.tsx#L404)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal detail/kurasi dataset (`setSelectedDataset(null)` saat `selectedDataset` aktif, hormati guard loading/saving bila ada) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.

## Di luar cakupan
- Dilarang mengubah query, exporter JSONL, atau skema DB `ai_training_datasets`.

## Kriteria selesai
- Modal di `AdminTrainingDatasetsPage.tsx` dapat ditutup via tombol `Escape` dan memiliki `role="dialog" aria-modal="true"`.
- `npx oxlint src/pages/admin/AdminTrainingDatasetsPage.tsx` 0 warning/error; `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `026` diubah ke `done`, dan status induk [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) diubah ke `done` (jika Brief `022`–`025` sudah `done`).
- Perubahan di-commit dan di-push ke `origin/main`.

## Pertanyaan terbuka
- Tidak ada.
