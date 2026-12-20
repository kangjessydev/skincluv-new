# Handoff: role-asisten → role-frontend (Chat-First Shell Redesign)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-20-frontend-chat-first-shell.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-chat-first-shell.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Merombak workspace `/chatbot` dan `/chatbot/:sessionId` menjadi **Chat-First Shell ala Claude / ChatGPT / Gemini**: menghilangkan header ganda (`AppTopbar` + `ChatHeaderBar`), menghadirkan sidebar kiri persisten berisi **`+ Chat Baru`**, **daftar riwayat percakapan (`sessions`)** yang dapat di-scroll dan dihapus, serta footer ringkas untuk alat Skincluv dan menu akun; sekaligus memperbaiki `P2-07` (overlap area klik tombol thumbs up/down di `ChatFeedbackBar` dan disclaimer mobile tersembunyi).

## Bukti
- `src/routes/ConsumerSubRouter.tsx:73-82` — `/chatbot` masih berada di dalam `<AppLayout />`.
- `src/pages/app/ChatbotPage.tsx:196` — merender `ChatHeaderBar` di bawah `AppTopbar` (header ganda).
- `src/components/chat/ChatHistoryModal.tsx:1-127` — riwayat sesi masih tersembunyi di modal.
- `src/styles/cluv/components/chat.css:1572-1605` — `.cluv-chat-feedback` memiliki `gap: 4px` sementara `::after { inset: -8px }` sehingga hitbox bertumpuk 12px.
- `src/styles/cluv/components/chat.css:1187-1189` — `.cluv-chat-disclaimer { display: none !important; }` menyembunyikan disclaimer non-terapeutik pada mobile.

## Tindakan yang disarankan
1. Pisahkan route `chatbot` & `chatbot/:sessionId` di `src/routes/ConsumerSubRouter.tsx` ke grup terproteksi di luar `<AppLayout />`; biarkan semua rute non-chat tetap di dalam `<AppLayout />`.
2. Export `STAFF_ROLES`, `hasStaffRole`, dan `chatWorkspaceTools` di `src/components/layout/appLayoutNav.ts`; pakai `hasStaffRole` di `AppLayout.tsx`; bersihkan cabang `ChatbotMobileMenu` yang tak terpakai di `AppTopbar.tsx`.
3. Hapus file usang `ChatHeaderBar.tsx`, `ChatHistoryModal.tsx`, dan `ChatbotMobileMenu.tsx`, lalu catat di `CHANGELOG.md` pada bagian `Dihapus & Alasan`.
4. Bangun komponen modular (semua `<= 300` baris, `0` `any`, `0` `#hex`/`rgba()`, `0` `style={{}}`, `0` `<div onClick>`):
   - `src/components/chat/ChatWorkspaceSidebar.tsx`
   - `src/components/chat/ChatWorkspaceTopbar.tsx`
   - `src/components/chat/ChatConfirmSheet.tsx`
   - `src/components/chat/ChatWorkspaceLayout.tsx`
5. Bersihkan `showHistoryModal` & event bridge `cluv:chatbot-*` dari `src/hooks/useChatbotSession.ts` dan perbarui `src/pages/app/ChatbotPage.tsx` memakai `<ChatWorkspaceLayout>`.
6. Buat `src/styles/cluv/app/chat-shell.css` (100% `var(--cluv-*)` tokens, import di `src/styles/cluv/index.css`), perbaiki `.cluv-chat-feedback` dan `.cluv-chat-disclaimer` mobile di `src/styles/cluv/components/chat.css`, dan tambahkan `data-feedback-rating={rating}` di `src/components/chat/ChatFeedbackBar.tsx`.
7. Simpan laporan ke `docs/reports/2026-12-20-frontend-chat-first-shell.md` dan ubah status handoff ini menjadi `done`.

## Di luar cakupan
- Jangan mengubah `supabase/functions/`, `tests/`, `.env.local`, atau `supabase/.env.local`.
- Jangan memecah `cards.css` atau menerapkan perubahan komersial Fase P2.
- Jangan menjalankan `git push` atau `git commit`.

## Kriteria selesai
- Semua file `.ts`/`.tsx` di `src/` `<= 300` baris, `0` `any`, `0` hardcoded `#hex`/`rgba()`, `0` inline layout/theming `style={{}}`, `0` clickable `<div>`.
- Invarian 4, 11, 13, 19, dan 23 tetap terjaga (termasuk disclaimer non-terapeutik tampil ringkas di mobile).
- `npm run lint` dan `npx tsc -b` lulus 0 error.
- Laporan `docs/reports/2026-12-20-frontend-chat-first-shell.md` dan `CHANGELOG.md` diperbarui.

## Disetujui user
ya
