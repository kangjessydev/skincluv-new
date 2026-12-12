# Handoff: role-asisten → role-backend (Fase 2 Batch 2B — Hardening & Modularisasi `invoke-ai`)

- **Dari:** role-asisten
- **Untuk:** role-backend
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-backend-phase2b-invoke-ai-hardening-and-modularization.md`](../reports/2026-12-12-backend-phase2b-invoke-ai-hardening-and-modularization.md) & [`docs/contract/api-specs.md`](../contract/api-specs.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah Batch 2A (`445418b`) menutup temuan di `config.toml`, `_shared/*`, `tripay-*`, dan `admin-set-api-key`, seluruh temuan kritis & menengah pada God-File `supabase/functions/invoke-ai/index.ts` (2.169 baris) perlu diperkeras sekaligus dipecah menjadi modul-modul terfokus `≤ 300` baris sesuai konsensus Strategi Hibrida dan audit Fase 2 (`13c1fcc`).

## Bukti & Target Temuan
Lihat [`docs/reports/2026-12-12-backend-security-phase2-edge-audit.md`](../reports/2026-12-12-backend-security-phase2-edge-audit.md):
- **`[SEC-E01]` (P0):** Tutup celah replay `idempotency_key` / `client_operation_id` di level DB (`Migration 094`: unique partial index + tolak replay dengan `23505 DUPLICATE_OPERATION_REF`) dan `invoke-ai` (`409 AI_OPERATION_DUPLICATE`), serta pastikan `rollback_deduction` hanya me-refund `reference_id` transaksi `'ai_usage'` yang benar-benar ada.
- **`[SEC-E02]` (P0):** Verifikasi kepemilikan `chat_sessions (id, user_id)` pada `generateSessionSummary`, validasi UUID `session_id`, hitung jumlah pesan sisi server, dan hentikan unscoped `upsert` yang bisa membajak baris `chat_session_summaries` lintas user.
- **`[BE-E03]` (P0):** `rollbackDeduction()` wajib memeriksa `{ error }` PostgREST dan melempar error ke caller agar `credit_status` jujur bernilai `'PENDING'` saat gagal.
- **`[SEC-E04]` (P1):** Validasi request ketat (`ALLOWED_FEATURE_SLUGS`, batas panjang `messages`/`image_base64`/`ingredient_text`), hentikan spread `input_context` ke variabel prompt DB, dan gunakan ekstraktor teks aman sebelum `.slice()` agar pesan multimodal tidak crash 500.
- **`[BE-E05]` (P1):** Bungkus `enrichMissingIngredientsWithGemini` chatbot di `scheduleBackground`, sanitasi kandidat bahan dari OCR prompt injection, cocokkan nama secara case-insensitive, dan pakai `upsert(..., { onConflict: 'canonical_name', ignoreDuplicates: true })` agar baris `is_verified = true` tidak ter-overwrite.
- **`[BE-E06]` (P1):** Perbaiki resolusi API key pada `extractMemoryWithAi` & `generateSessionSummary` agar tidak pernah mengirim API key non-Google ke endpoint Gemini.
- **`[COMP-E01]` (P1):** Penyelarasan Invarian #19 (hapus diksi terlarang `diagnosis`, `medis`, `klinis`, `dermatologis` pada prompt & fallback `why_recommended`) dan Invarian #4 (gate memori wajah di `face_analysis` berdasar `hasMemoryConsent`).
- **`[BE-E09]` & `[BE-E10]` (P1):** Nolkan seluruh 10 error TypeScript di `invoke-ai`, tutup race rate-limit lewat RPC atomik `consume_rate_limit`, tutup filter `danger_combos` menjadi fail-closed saat data gagal muat, perbaiki bug string kosong `""` di `productMatcher`, dan beri `.order()` eksplisit pada query ter-limit.
- **`[ARCH-E01]`, `[SEC-E08]`, `[BE-E11]`, `[BE-E12]`, `[BE-E13]` (P1–P2):** Pecah `invoke-ai` (`2.169` baris) menjadi 16 modul fokus `≤ 300` baris, hapus deprecated wildcard `corsHeaders` dari `_shared/cors.ts`, rapikan edge case `attachments.ts` & cek error insert telemetri, serta perketat precedence `ALWAYS_SAFE_NEUTRAL`.

## Daftar Berkas Cakupan (*Allowlist*)
- `supabase/migrations/20240001000094_phase2b_ai_idempotency_and_rate_limit.sql`
- `supabase/functions/invoke-ai/*.ts` (16 modul `≤ 300` baris: `index.ts`, `types.ts`, `validation.ts`, `billing.ts`, `faceCache.ts`, `promptBuilder.ts`, `execution.ts`, `temporalParser.ts`, `chatbotContext.ts`, `clinicalRules.ts`, `productMatcher.ts`, `facePostProcess.ts`, `ingredientPostProcess.ts`, `attachments.ts`, `ingredientEnrichment.ts`, `backgroundJobs.ts`)
- `supabase/functions/_shared/cors.ts`
- `src/types/database.types.ts`
- `docs/contract/database-schema.md`, `docs/contract/api-specs.md`, `CHANGELOG.md`
- `docs/handoff/031-asisten-to-backend-phase2b-invoke-ai-hardening-and-modularization.md`
- `docs/reports/2026-12-12-backend-phase2b-invoke-ai-hardening-and-modularization.md`

## Di luar cakupan
- Tidak mengubah halaman/komponen UI frontend (`src/pages/*`, `src/components/*`).

## Kriteria selesai
- Semua berkas di `supabase/functions/invoke-ai/*.ts` dan `_shared/*.ts` berukuran `≤ 300` baris.
- `npx tsc -p supabase/functions/tsconfig.json --noEmit` lulus dengan **0 error** di seluruh folder Edge Functions.
- `npx oxlint supabase/functions/`, `npm run lint`, dan `npm run build` lulus 0 error.
- `CHANGELOG.md`, `docs/contract/`, dan laporan Batch 2B lengkap sesuai protokol.

## Disetujui user
ya
