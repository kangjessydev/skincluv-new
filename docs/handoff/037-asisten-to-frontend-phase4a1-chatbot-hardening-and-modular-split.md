# Handoff: role-asisten → role-frontend (Fase 4A Batch 4A-1 — Chatbot Hardening, UU PDP/Invarian 12-13, Cluv Styling & Modular Split `≤ 300` Baris)

- **Dari:** role-asisten
- **Untuk:** role-frontend
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-frontend-phase4a1-chatbot-hardening-and-modular-split.md`](../reports/2026-12-12-frontend-phase4a1-chatbot-hardening-and-modular-split.md)
- **Prioritas:** tinggi
- **Baseline Commit:** `0406539` (`docs(audit): phase 4a read-only chatbot audit and live sse architecture blueprint`)

## Masalah / kebutuhan
Menindaklanjuti 9 dari 10 temuan audit Read-Only Fase 4A ([`docs/reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md`](../reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md)), yaitu:
- `[CHAT-01]` Race condition pesan pertama saat navigasi sesi baru & perpindahan sesi cepat di `ChatbotPage.tsx`.
- `[CHAT-02]` Penghapusan UU PDP tidak lengkap (`handleClearAllMemories`, reset/delete sesi tanpa `chat_session_summaries`), `window.confirm()`, `{ error }` diabaikan, & `sources` hilang saat reload.
- `[CHAT-03]` Cache `faceScanCache` / `ingredientScanCache` di `ChatAttachmentSlot.tsx` tidak diinvalidasi saat logout / hapus scan (Invarian 12).
- `[CHAT-04]` Cek PRO `slug === 'premium'` di `ChatbotPage.tsx:647` diganti helper kanonikal `isActivePremium(subscription)`.
- `[CHAT-05]` Klaim terlarang `"Formula Terverifikasi Aman..."` di `IngredientScanDetailModal.tsx:141` (Invarian 13 / PerBPOM 3/2022), unused import `Badge`, fallback hex `#64748b`, dan inline style.
- `[CHAT-06]` Class Tailwind non-eksisten di `ChatbotPage.tsx`, pelanggaran Cluv Doctrine #4 (`cluv-p-4` pada `.cluv-card`) di kedua detail modal, inline style statis, & tombol attach aktif tanpa handler.
- `[CHAT-07]` Validasi URL eksternal `https:` pada `sources`, stale closure `'cluv:chatbot-new'`, cleanup `setTimeout`, serta a11y item riwayat & `type="button"`.
- `[CHAT-08]` Pemecahan god-files (`ChatbotPage.tsx` `1,332` baris, `ChatAttachmentSlot.tsx` `411` baris, `IngredientScanDetailModal.tsx` `336` baris) menjadi modul `≤ 300` baris.
- `[CHAT-10]` Tautan `/pricing` -> `/paket`, cast `as any` `chat_session_summaries`, & `eslint-disable-line`.

## Daftar Berkas Cakupan (*Allowlist*)
- `src/lib/{chatAttachmentCache.ts,chatbotPersistence.ts}` (baru)
- `src/store/authStore.ts`
- `src/pages/app/PrivacyCenterPage.tsx`
- `src/components/chat/{ChatAttachmentSlot,InChatFaceCard,InChatIngredientCard,ChatHeaderBar,ChatComposer,ChatMemoryModal,ChatHistoryModal,ChatMessageList}.tsx`
- `src/components/scans/{FaceScanDetailModal,IngredientScanDetailModal,IngredientBreakdownPanel}.tsx`
- `src/pages/app/{ChatbotPage.tsx,chatbotTypes.ts}`
- `src/hooks/{useChatbotSession,useChatbotConsent}.ts`
- `src/styles/cluv/components/{modals.css,chat.css}`
- `CHANGELOG.md`, `docs/handoff/037-asisten-to-frontend-phase4a1-chatbot-hardening-and-modular-split.md`, `docs/reports/2026-12-12-frontend-phase4a1-chatbot-hardening-and-modular-split.md`

## Di luar cakupan
- `[CHAT-09]` Live SSE Stage Progress & Token Streaming (backend `invoke-ai` + `_shared` + frontend `useChatStream`) dikerjakan di Batch 4A-2 terpisah setelah Batch 4A-1 lolos verifikasi.

## Kriteria selesai
- Seluruh berkas `.ts`/`.tsx` hasil modifikasi dan pemecahan berukuran `≤ 300` baris.
- `npm run lint` (`0` errors, `0` warning baru) dan `npm run build` (`tsc -b && vite build` Exit `0`, tanpa `vite.config.d.ts`).
- `CHANGELOG.md` terupdate (termasuk `Dihapus & Alasan`), laporan lengkap & `Status: done` pada Handoff 037.

## Disetujui user
ya
