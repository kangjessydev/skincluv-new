# Laporan Implementasi Fase 2 Batch 2B: Hardening & Modularisasi `invoke-ai` + Migration 094

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-backend` (mengikuti kontrak Handoff `031` & audit `13c1fcc`)
- **Handoff Terkait:** [`docs/handoff/031-asisten-to-backend-phase2b-invoke-ai-hardening-and-modularization.md`](../handoff/031-asisten-to-backend-phase2b-invoke-ai-hardening-and-modularization.md)
- **Baseline Commit:** `445418b` (Fase 2 Batch 2A)
- **Profil Risiko:** `ketat` (eksekusi dalam Sub-Batch `2B.1`, `2B.2`, & `2B.3` dengan verifikasi di setiap tahap)

---

## 1. Metrik Transformasi God-File & Kepatuhan Ukuran (`≤ 300` Baris)

- **`supabase/functions/invoke-ai/index.ts`:** **`2.169` baris → `205` baris** (`-90,5%` pada entrypoint) melalui pemecahan ke **16 modul terfokus** yang masing-masing berukuran **`88–297` baris** (0 modul melebihi 300 baris):

| Berkas Modul | Baris | Tanggung Jawab Tunggal | Temuan Audit yang Ditutup |
| :--- | :---: | :--- | :--- |
| `invoke-ai/index.ts` | 205 | Router tipis & koordinasi siklus request | `[ARCH-E01]`, `[SEC-E07]`, `[SEC-E08]` |
| `invoke-ai/types.ts` | 188 | Kontrak TypeScript strict seluruh fitur & parser AI | `[BE-E09]` |
| `invoke-ai/validation.ts` | 182 | Allowlist `feature_slug`, sanitasi `input_context`, JSON/response helper | `[SEC-E04]`, `[BE-E09]` (`TS2322`) |
| `invoke-ai/billing.ts` | 297 | `consume_rate_limit`, `deductUsage` (`409` replay), `rollbackDeduction`, Vault lookup, DTO error | `[SEC-E01]`, `[BE-E03]`, `[BE-E10]`, `402 INSUFFICIENT_CREDITS` |
| `invoke-ai/faceCache.ts` | 108 | RFC 011 exact SHA-256 face scan cache (48h) | Invarian #7–9, `[BE-E12]` |
| `invoke-ai/promptBuilder.ts` | 201 | Context DB profil, gated `hasMemoryConsent`, RAG, multimodal/OCR, web search | `[SEC-E04]`, `[COMP-E01]` (Invarian #4) |
| `invoke-ai/execution.ts` | 296 | Circuit breaker `60k` char, call AI + rollback/telemetry, dispatch background | `[SEC-E04]` (`.slice()`), `[BE-E12]` |
| `invoke-ai/temporalParser.ts` | 117 | Deteksi relevansi keyword & parser periode WIB ReDoS-safe | Modularisasi bersih |
| `invoke-ai/chatbotContext.ts` | 290 | RAG terverifikasi, riwayat scan, `match_clinical_condition_rules`, handbook, Invarian #19 | `[BE-E05]` (`waitUntil`), `[COMP-E01]`, `[BE-E09]` (`TS18047`) |
| `invoke-ai/clinicalRules.ts` | 88 | Matriks interaksi & zat terlarang BPOM RI terurut | `[BE-E10]`, `[COMP-E01]` |
| `invoke-ai/productMatcher.ts` | 105 | Pencocokan katalog produk terhadap rekomendasi aktif | `[BE-E10]` (bug string kosong `""`) |
| `invoke-ai/facePostProcess.ts` | 122 | Filter alergi (`hasMemoryConsent`), guardrail barrier, fallback produk Invarian #19 | `[COMP-E01]`, `[BE-E09]` (`TS18046`) |
| `invoke-ai/ingredientPostProcess.ts` | 167 | Override `skincare_ingredients`, filter fail-closed `danger_combos`, skor WPS RFC 007 | `[BE-E10]`, `[BE-E13]`, `[BE-E09]` (`TS2339`) |
| `invoke-ai/attachments.ts` | 104 | Resolver UUID attachment otoritas server & pembersih tag | `[BE-E11]` |
| `invoke-ai/ingredientEnrichment.ts` | 208 | Lookup case-insensitive + insert `ignoreDuplicates: true` & helper BG telemetry | `[BE-E05]` |
| `invoke-ai/backgroundJobs.ts` | 211 | `extractMemoryWithAi` & `generateSessionSummary` terproteksi kepemilikan sesi | `[SEC-E02]`, `[BE-E06]`, `[BE-E11]` |
| `migrations/...094_phase2b_ai_idempotency_and_rate_limit.sql` | 186 | Unique index, anti-replay `deduct_coins` (`23505`), guard `rollback_deduction`, `consume_rate_limit` | `[SEC-E01]`, `[BE-E10]` |
| `_shared/cors.ts` (pembersihan akhir) | 84 | Menghapus `corsHeaders` wildcard deprecated | `[SEC-E08]` (100% tuntas) |

*(Seluruh 7 berkas di `_shared/` juga berukuran `50–240` baris, sehingga 100% berkas Edge Functions kini `≤ 300` baris.)*

---

## 2. Verifikasi & Penutupan Temuan Audit Fase 2

Dengan selesainya Batch 2B, **seluruh 23 temuan audit Fase 2 (6 P0, 13 P1, 4 P2) pada [`13c1fcc`](../reports/2026-12-12-backend-security-phase2-edge-audit.md) telah ditindaklanjuti** di kode repositori:
- **`npx tsc -p supabase/functions/tsconfig.json --noEmit`:** **Exit `0` (`0` error TypeScript** di seluruh Edge Functions, turun dari `10` error).
- **`npx oxlint supabase/functions/`:** **`0 warnings, 0 errors`** (28 berkas).
- **`grep -rn "corsHeaders" supabase/functions/`:** `0` penggunaan wildcard statis tersisa.
- **`Migration 094` Static Check (Python):** 3/3 fungsi `SECURITY DEFINER` menyematkan `SET search_path = ''`, tanda `$$` seimbang, serta seluruh hak akses `PUBLIC`/`anon`/`authenticated` dicabut dan hanya diberikan ke `service_role`.
- **`npm run lint` & `npm run build` & `git diff --name-only`:** Dijalankan tepat sesudah penulisan laporan & kontrak ini di penutupan sesi.

---

## 3. Batasan Kejujuran (Unverified Runtime Scope)

- **Belum Terverifikasi di Runtime:** Biner `deno`, `supabase` CLI, dan `.env*` tidak tersedia di worktree ini. Karena itu:
  - Migration `093` & `094` **belum di-push** ke remote DEV DB (`gapctakvmorjafqxaqjk`).
  - Uji runtime `deno check`, replay konkurensi nyata pada `deduct_coins`/`consume_rate_limit`, kepemilikan sesi pada `generateSessionSummary`, serta pemanggilan live Gemini/Anthropic/Groq/Tavily/Tripay **belum terverifikasi** secara langsung sampai lingkungan DEV terhubung dan diverifikasi independen (`role-tester` / `role-inspektur`).
