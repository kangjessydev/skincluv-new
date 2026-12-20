# Handoff: role-asisten → role-tester (Chat-First Shell & Dual-Intent Artifact Verification)

- **Dari:** role-asisten   **Untuk:** role-tester
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [2026-12-20-tester-chat-first-shell.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-tester-chat-first-shell.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah `role-frontend` dan `role-backend` menyelesaikan perubahan, diperlukan verifikasi independen terhadap Chat-First Shell (`/chatbot` & `/chatbot/:sessionId`), non-regresi rute non-chat (`AppLayout`), perbaikan hitbox `ChatFeedbackBar` & disclaimer mobile, serta parsing dual-intent `parseRoutinePlanArtifact`.

## Bukti
- `tests/skinsistantFirstAndCleanRoom.test.ts` saat ini masih menguji `ChatbotMobileMenu` dan event bridge `cluv:chatbot-*` yang akan digantikan oleh `ChatWorkspaceSidebar` + `ChatWorkspaceTopbar` + `ChatWorkspaceLayout` + `ChatConfirmSheet`.

## Tindakan yang disarankan
1. Perbarui `tests/skinsistantFirstAndCleanRoom.test.ts` untuk memverifikasi kontrak Chat-First Shell baru (routing di luar `AppLayout`, file `<= 300L`, `0` `#hex`/`rgba()`/`style={{}}`/`<div onClick>`/`any`, Invarian 19, `Escape` close & focus return, link navigasi sekunder, `chat-shell.css` murni token, `.cluv-chat-feedback` bebas overlap hitbox, dan `.cluv-chat-disclaimer` tetap tampil di mobile).
2. Tambahkan unit test `parseRoutinePlanArtifact` (raw JSON, fenced ```` ```json ````, fallback `pagi`/`malam`, koeksistensi dengan `buildConflictMatrixArtifact` / `resolveProductComparisonArtifact`, serta sanitasi istilah terlarang Invarian 19).
3. Jalankan `npm test`, `npm run lint`, `npm run build && npm run build:app && npm run build:admin`, catat output akurat di `docs/reports/2026-12-20-tester-chat-first-shell.md`, lalu tutup handoff ini (`Status: done`).

## Di luar cakupan
- Hanya boleh menyunting file di `tests/` dan `docs/reports/` (plus menutup status handoff ini). Dilarang mengubah kode produksi.

## Kriteria selesai
- Semua suite Vitest lulus, `npm run lint` 0 warning/error, ketiga build (`build`, `build:app`, `build:admin`) lulus.
- Laporan tersimpan dan handoff ditutup `Status: done`.

## Disetujui user
ya
