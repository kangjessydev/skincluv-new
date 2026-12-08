# Brief: Fase D — Penutup `Escape` & Semantik Dialog Modal Admin (Batch 1)

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase-d-admin-modals-escape-batch1.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)

## Tujuan
Menambahkan dukungan penutupan keyboard `Escape` dan atribut aksesibilitas dialog (`role="dialog" aria-modal="true"`) pada 3 halaman panel Admin batch pertama (`AdminAuditLogsPage`, `AdminHandbookPage`, `AdminKnowledgeBasePage`).

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), `.agents/references/anti-ai-slop-ui.md`, dan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan tepat 3 file (`AdminAuditLogsPage.tsx`, `AdminHandbookPage.tsx`, `AdminKnowledgeBasePage.tsx`).

## Yang diminta
1. **[`src/pages/admin/AdminAuditLogsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminAuditLogsPage.tsx#L487)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal detail log (`setSelectedLog(null)` saat `selectedLog` aktif) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.
2. **[`src/pages/admin/AdminHandbookPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminHandbookPage.tsx#L665)**:
   - Tambahkan listener keyboard `Escape` dengan urutan prioritas `entryToDelete` (`setEntryToDelete(null)`) lalu `isEditing` (`setIsEditing(false)`), menghormati state loading/saving/deleting bila ada, serta tambahkan `role="dialog" aria-modal="true"` pada kedua kotak modal ([baris 665](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminHandbookPage.tsx#L665) & [baris 848](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminHandbookPage.tsx#L848)).
3. **[`src/pages/admin/AdminKnowledgeBasePage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminKnowledgeBasePage.tsx#L440)**:
   - Tambahkan listener keyboard `Escape` untuk menutup modal editor (`setIsEditing(false)` saat `isEditing` aktif, menghormati state saving bila ada) dan tambahkan `role="dialog" aria-modal="true"` pada kotak modal.

## Di luar cakupan
- Dilarang mengubah query database, skema, atau RPC.
- Dilarang mengubah struktur konten/logika bisnis di luar aksesibilitas modal.
- Dilarang menyentuh 4 halaman admin pada Brief `025` dan `026`.

## Kriteria selesai
- Seluruh modal di ketiga halaman dapat ditutup via tombol keyboard `Escape` serta memiliki `role="dialog" aria-modal="true"`.
- `npx oxlint` pada ketiga file 0 warning/error; `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `024` diubah ke `done`, dan perubahan di-commit serta di-push ke `origin/main`.

## Pertanyaan terbuka
- Tidak ada.
