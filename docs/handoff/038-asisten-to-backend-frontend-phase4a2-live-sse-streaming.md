# Handoff: role-asisten → role-backend & role-frontend (Fase 4A Batch 4A-2 — Live SSE Stage Progress & Token Streaming + Fix Tier `'pro'`)

- **Dari:** role-asisten
- **Untuk:** role-backend, role-frontend
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4a2-live-sse-stage-progress-and-token-streaming.md`](../reports/2026-12-12-phase4a2-live-sse-stage-progress-and-token-streaming.md)
- **Prioritas:** tinggi
- **Baseline Commit:** `06775a7` (`feat(frontend): phase 4a batch 4a-1 chatbot hardening, uu pdp/perbpom compliance & modular split`)

## Masalah / kebutuhan
Menutup temuan terakhir Fase 4A **`[CHAT-09]`** (indikator progress statis `"Sedang menganalisis..."` -> Live SSE Stage Progress & Token Streaming real-time) sekaligus perbaikan sibling **`[CHAT-04]`** pada pengecekan tier PRO (`['premium', 'pro']`) di `invoke-ai/index.ts:64`, merujuk pada cetak biru [`docs/reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md`](../reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md).

## Daftar Berkas Cakupan (*Allowlist*)
- `supabase/functions/_shared/{aiTypes.ts,geminiStream.ts,aiStreamProviders.ts}`
- `supabase/functions/invoke-ai/{types.ts,validation.ts,chatbotGuidelines.ts,chatbotContext.ts,promptBuilder.ts,attachments.ts,chatStreamExecution.ts,index.ts}`
- `docs/contract/api-specs.md`
- `src/styles/cluv/components/chat.css`
- `src/pages/app/{chatbotTypes.ts,ChatbotPage.tsx}`
- `src/hooks/useChatStream.ts`
- `src/components/chat/{ChatThinkingTimeline.tsx,ChatComposer.tsx,ChatMessageList.tsx}`
- `CHANGELOG.md`, `docs/handoff/038-asisten-to-backend-frontend-phase4a2-live-sse-streaming.md`, `docs/reports/2026-12-12-phase4a2-live-sse-stage-progress-and-token-streaming.md`

## Di luar cakupan
- Tidak mengubah pipeline JSON `face_validation`, `face_analysis`, dan `ingredient_scan` maupun klien non-streaming `useInvokeAI`.
- Tidak mengubah skema database PostgreSQL.

## Kriteria selesai
- Seluruh berkas `.ts`/`.tsx` baru maupun termodifikasi berukuran `≤ 300` baris.
- Dual-mode `invoke-ai` (SSE opt-in via `stream: true` untuk `chatbot`, pre-stream HTTP `402`/`409` tetap JSON DTO utuh, anti-abuse Stop rollback policy, Invarian 5 query web search ter-sanitasi, `ControlTagStreamFilter`).
- `npx oxlint supabase/functions/invoke-ai supabase/functions/_shared` (`0` errors), `npm run lint` (`0` errors, `0` warning baru), `npm run build` (`tsc -b && vite build` Exit `0`).
- `docs/contract/api-specs.md`, `CHANGELOG.md` (`Dihapus & Alasan`), laporan selesai & Handoff 038 `Status: done`.

## Disetujui user
ya
