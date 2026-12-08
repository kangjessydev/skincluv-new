# Brief: Fase B — Pembersihan Istilah `"koin"` Publik & Penutup `Escape` Drawer `ChatbotPage`

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase-b-public-koin-and-chatbot-escape.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)

## Tujuan
Membersihkan 2 kemunculan istilah legacy `"koin"` di halaman publik (`DownloadPage.tsx` dan `TermsPage.tsx`) sesuai Invarian 23 serta menambahkan penutupan keyboard `Escape` dan atribut dialog aksesibel pada 2 drawer di `ChatbotPage.tsx`.

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [glossary.md](../glossary.md), [AGENTS.md](../../AGENTS.md) (Invarian 23), dan [Handoff 019](./019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan tepat 3 file (`DownloadPage.tsx`, `TermsPage.tsx`, `ChatbotPage.tsx`).

## Yang diminta
1. **[`src/pages/public/DownloadPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/DownloadPage.tsx#L21)**:
   - Ubah `'Apakah semua data profil dan koin saya tetap tersinkronisasi?'` menjadi `'Apakah semua data profil dan AI Credits saya tetap tersinkronisasi?'`.
2. **[`src/pages/public/TermsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/TermsPage.tsx#L240)**:
   - Ubah `manipulasi kuota dan saldo koin secara tidak sah.` menjadi `manipulasi kuota dan saldo AI Credits secara tidak sah.`.
3. **[`src/pages/app/ChatbotPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L829)**:
   - Tambahkan listener keyboard `Escape` via `useEffect` untuk menutup `showMemoryModal` (`setShowMemoryModal(false)`) dan `showHistoryModal` (`setShowHistoryModal(false)`).
   - Tambahkan atribut aksesibilitas `role="dialog" aria-modal="true"` pada kedua kontainer `.cluv-chat-drawer` ([baris 830](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L830) dan [baris 975](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L975)).

## Di luar cakupan
- Dilarang menyentuh `LandingPage.tsx` dan `ContactPage.tsx` (bagian [Handoff 013 Bagian B](./013-inspektur-to-frontend-dummy-cleanup-and-landing.md)).
- Dilarang mengubah halaman Admin (`Brief 023`–`026`) maupun file backend/DB.
- Dilarang membuat warning lint baru pada file yang disentuh.

## Kriteria selesai
- `grep -rni "koin" src/pages/public/` mengembalikan **0 hasil**.
- Kedua drawer di `ChatbotPage.tsx` dapat ditutup dengan menekan tombol `Escape` serta memiliki `role="dialog" aria-modal="true"`.
- `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `022` diubah ke `done`, dan perubahan di-commit serta di-push ke `origin/main`.

## Pertanyaan terbuka
- Tidak ada.
