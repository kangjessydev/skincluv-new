# Handoff: role-asisten → role-frontend, role-backend & role-security (Fase 4A — Audit Read-Only Chatbot, Detail Modals & Desain Live SSE Progress + Token Streaming)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-backend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md`](../reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md)
- **Prioritas:** tinggi
- **Mode:** Audit-Only (Read-Only, `0` perubahan kode aplikasi)
- **Baseline Commit:** `44d2e3c` (`feat(frontend): phase 3 batch 3b-2 app layout split, cluv primitives, seo/cors & dep cleanup`)

## Masalah / kebutuhan
Melakukan audit komprehensif berbasis baca-saja (Read-Only) terhadap modul Chatbot, slot lampiran obrolan, modal detail riwayat scan, serta alur Edge Function `invoke-ai` untuk menemukan seluruh celah keamanan/privasi (UU PDP No. 27/2022 & Invarian Arsitektur), bug konkurensi/race condition, pelanggaran Cluv Micro-Framework & regulasi klaim produk (PerBPOM No. 3/2022), file gemuk `> 300` baris, serta merancang cetak biru teknis **Live SSE Stage Progress & Token Streaming** guna menggantikan indikator progress statis `"Sedang menganalisis..."`.

## Daftar Berkas Diperiksa (Read-Only)
- `src/pages/app/ChatbotPage.tsx` (`1,332` baris)
- `src/components/chat/ChatAttachmentSlot.tsx` (`411` baris)
- `src/components/scans/FaceScanDetailModal.tsx` (`263` baris)
- `src/components/scans/IngredientScanDetailModal.tsx` (`336` baris)
- `supabase/functions/invoke-ai/index.ts` (`205` baris)
- `supabase/functions/invoke-ai/execution.ts` (`296` baris)
- `supabase/functions/invoke-ai/chatbotContext.ts` (`290` baris)
- `supabase/functions/invoke-ai/promptBuilder.ts` (`201` baris)
- `supabase/functions/invoke-ai/attachments.ts` (`104` baris)
- `supabase/functions/_shared/aiProviders.ts` (`240` baris)
- `supabase/functions/_shared/geminiProvider.ts` (`232` baris)
- `supabase/functions/_shared/searchProvider.ts` (`237` baris)

## Di luar cakupan
- Tidak mengubah satu baris pun kode di `src/` atau `supabase/` selama sesi audit Read-Only ini berlangsung (terkunci via `.agents/.readonly-session`).

## Kriteria selesai
- Laporan audit lengkap tersimpan di `docs/reports/2026-12-12-phase4a-chatbot-audit-and-sse-architecture.md` dengan bukti eksak `file:baris`, klasifikasi keparahan, rancangan pemecahan file `≤ 300` baris, serta cetak biru teknis **Live SSE Stage Progress & Token Streaming**.
- Rencana eksekusi bertahap (*Phase-Gating*: Batch 4A-1 dan Batch 4A-2) siap diajukan untuk persetujuan user (`Setuju / Tidak setuju`).
- Verifikasi kepatuhan Read-Only (`ls -la .agents/.readonly-session`, `git diff --name-only`, `git status --short`) membuktikan `0` modifikasi kode aplikasi.

## Disetujui user
ya
