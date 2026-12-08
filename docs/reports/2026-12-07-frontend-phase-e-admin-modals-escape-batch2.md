# Laporan: `/role-frontend` — Fase E: Penutup `Escape` & Semantik Dialog Modal Admin (Batch 2)

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [025-asisten-to-frontend-phase-e-admin-modals-escape-batch2.md](../handoff/025-asisten-to-frontend-phase-e-admin-modals-escape-batch2.md) (rujukan induk: [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md))
- **Mode:** normal

## Ringkasan
Menuntaskan cakupan Fase E (`Brief 025`) pada tepat 3 halaman admin (`AdminLogsPage`, `AdminPricingPage`, dan `AdminProductFormulasPage`) dengan menambahkan penutupan modal via keyboard `Escape` (termasuk guard `!isSavingBullets` pada `AdminPricingPage`), atribut semantik `role="dialog"`, `aria-modal="true"`, dan `aria-label` pada seluruh kotak modal, serta `aria-label="Tutup modal"` pada tombol tutup ikon-saja di `AdminPricingPage`.

## Yang dikerjakan
1. **[`src/pages/admin/AdminLogsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx)**:
   - Menambahkan listener `Escape` via `useEffect` untuk menutup `selectedLog` ([baris 181–191](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx#L181-L191)).
   - Menambahkan `role="dialog"`, `aria-modal="true"`, dan `aria-label="Detail Log Permintaan AI"` pada `.cluv-modal-content.alogs-modal-wide` ([baris 563–569](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx#L563-L569)).
2. **[`src/pages/admin/AdminPricingPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx)**:
   - Menambahkan listener `Escape` via `useEffect` untuk menutup `editingFeaturesTier` dengan guard `!isSavingBullets` ([baris 97–107](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L97-L107)).
   - Menambahkan `role="dialog"`, `aria-modal="true"`, dan `aria-label` dinamis pada `.cluv-modal-box.is-md` ([baris 603–610](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L603-L610)).
   - Menambahkan `aria-label="Tutup modal"` pada tombol tutup ikon-saja `.cluv-modal-close` ([baris 620–628](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L620-L628)).
   - Memastikan tidak ada perubahan pada logika harga, kuota, Invarian 1 (`universal_ai`), maupun Invarian 2 (`face_validation`).
3. **[`src/pages/admin/AdminProductFormulasPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx)**:
   - Menambahkan listener `Escape` via `useEffect` untuk menutup `selectedFormula` ([baris 51–61](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx#L51-L61)).
   - Menambahkan `role="dialog"`, `aria-modal="true"`, dan `aria-label="Detail Formula Skincare & Cache"` pada `.cluv-modal-content` ([baris 302–309](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx#L302-L309)).

## Hasil Verifikasi Lint, CSS, & Build
- **`npx oxlint src/pages/admin/AdminLogsPage.tsx src/pages/admin/AdminPricingPage.tsx src/pages/admin/AdminProductFormulasPage.tsx`**: **0 warning, 0 error** (`24ms`).
- **Pemeriksaan Invarian Cluv & Cakupan Modal**: `grep -ni "modal"` mengonfirmasi hanya terdapat tepat 1 dialog modal di masing-masing dari ketiga file; `git diff -- src/` mengonfirmasi 0 warna hex baru, 0 inline style baru (`style={{ maxWidth: ... }}` pada `AdminPricingPage.tsx:608` dan `AdminProductFormulasPage.tsx:307` merupakan atribut eksisting), serta 0 perubahan pada logika harga/kuota/invarian.
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005` modul, `✓ built in 2.63s`).
- **`npm run lint` (`oxlint`)**: **0 error** (`65ms`, 102 file; 20 warning pra-sesi di file lain).

## Checklist SOP (`role-frontend`)
- [x] **Context Guard & Phase-Gating**: Patuh (tepat 3 file di cakupan Brief `025`).
- [x] **Aksesibilitas Modal (`Escape` & ARIA)**: Patuh (seluruh modal di 3 file memiliki listener `Escape`, `role="dialog"`, `aria-modal="true"`, dan `aria-label`).
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada rute atau komponen baru.

## Perubahan
- File kode diubah (3 file):
  - `src/pages/admin/AdminLogsPage.tsx`: +15 / -0 baris
  - `src/pages/admin/AdminPricingPage.tsx`: +16 / -0 baris
  - `src/pages/admin/AdminProductFormulasPage.tsx`: +15 / -0 baris
- File dokumentasi diperbarui: `docs/handoff/025-asisten-to-frontend-phase-e-admin-modals-escape-batch2.md` (`Status: done`), `CHANGELOG.md`.

## Belum terverifikasi
- Uji keyboard/klik langsung pada browser live belum dijalankan di VM sandbox (`.env.local` tidak tersedia).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menambahkan `aria-label="Tutup modal"` pada tombol tutup ikon-saja di `AdminPricingPage.tsx:625` | Konsistensi aksesibilitas dengan tombol tutup modal di `AdminLogsPage.tsx:585` dan `AdminProductFormulasPage.tsx:325` | Ya (selaras Brief `025` & rencana Fase E) |

## Handoff yang dibuat
- Tidak ada handoff baru; Brief [025](../handoff/025-asisten-to-frontend-phase-e-admin-modals-escape-batch2.md) ditutup ke `done`. Induk [Handoff 019](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) tetap `open` sampai Brief `026` selesai.

## Rangkuman sesi
Fase E (`Brief 025`) selesai dan di-push ke `origin/main`. Langkah berikutnya: panggil **`/role-frontend`** untuk mengeksekusi **Fase F — [Brief 026](file:///home/antigravity/kangjessydev/skincluv-new/docs/handoff/026-asisten-to-frontend-phase-f-admin-modals-escape-batch3.md)** (`AdminTrainingDatasetsPage.tsx` sekaligus menutup `Handoff 019`).
