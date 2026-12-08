# Brief: Fase 1B — Pembersihan Istilah Kanonikal AI Credits & Escape `CoinConfirmModal`

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-frontend-phase1b-canonical-credits-and-modal-escape.md)
- **Disetujui user:** ya (Eksekusi setelah Brief 016 selesai dalam sesi terpisah)
- **Rujukan:** [014-inspektur-to-frontend-unbounded-queries-and-a11y.md](./014-inspektur-to-frontend-unbounded-queries-and-a11y.md) & [016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md](./016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md)

## Tujuan
Membersihkan sisa istilah legacy `"koin"` di antarmuka pengguna sesuai Invarian 23 dan menambahkan dukungan penutupan keyboard `Escape` pada komponen `CoinConfirmModal`.

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [glossary.md](../glossary.md), [AGENTS.md](../../AGENTS.md) (Invarian 23), dan [Handoff 014](./014-inspektur-to-frontend-unbounded-queries-and-a11y.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Brief ini dikerjakan pada sesi baru setelah [Brief 016](./016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md) selesai agar tetap berada dalam batas <= 3 file.

## Yang diminta
1. **[`src/pages/app/DashboardPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/DashboardPage.tsx#L1163)**:
   - Ubah teks `"Mutasi saldo koin masuk & terpakai"` menjadi `"Mutasi saldo AI Credits masuk & terpakai"`.
2. **[`src/pages/app/AppFaqPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L268-L276)**:
   - Ubah teks pertanyaan di baris 268: `'Apa perbedaan antara AI Credits (Koin) dengan Kuota Universal AI?'` menjadi `'Apa perbedaan antara AI Credits dengan Kuota Universal AI?'`.
   - Ubah teks jawaban di baris 276: `"saldo koin permanen"` menjadi `"saldo AI Credits permanen"`.
   - Pertahankan kata `'koin'` hanya di array metadata pencarian `tags` (baris 269 dan 287) agar pengguna lama yang mencari kata kunci `"koin"` tetap menemukan item FAQ yang relevan.
3. **[`src/components/ui/CoinConfirmModal.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/components/ui/CoinConfirmModal.tsx#L33)**:
   - Tambahkan listener keyboard `Escape` saat `isOpen` bernilai `true` untuk memanggil `onCancel()`.

## Di luar cakupan
- Dilarang mengubah nama tabel atau kolom database legacy (`coin_balances`, `coin_transactions`, sesuai Invarian 23 di `AGENTS.md`).
- Dilarang mengubah halaman panel Admin (cakupan Brief 016) maupun Edge Functions / `AdminModelsPage.tsx` (cakupan Brief 018).
- Dilarang mengubah teks Landing Page atau kontak WhatsApp (bagian Handoff 013B di sesi terpisah).

## Kriteria selesai
- Output `grep -rni "koin" src/pages/app/` membuktikan 0 kemunculan kata `"koin"` pada teks tampilan pengguna (hanya boleh tersisa pada `tags` metadata pencarian di `AppFaqPage.tsx` atau nama rute/komentar teknis non-tampil).
- Menekan tombol `Escape` saat `CoinConfirmModal` terbuka memicu `onCancel`.
- `npm run build` (`tsc -b && vite build`) dan `npm run lint` lulus dengan 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `017` diubah ke `done`, dan status induk [Handoff 014](./014-inspektur-to-frontend-unbounded-queries-and-a11y.md) diperbarui ke `done` (jika Brief `016` sudah `done`).

## Pertanyaan terbuka
- Tidak ada.
